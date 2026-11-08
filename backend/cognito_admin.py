"""
cognito_admin.py — Administración de cuentas del User Pool de AWS Cognito (boto3).

Lo usa el mantenedor de Usuarios del portal de administración. El backend es el
único que habla con AWS como administrador: las credenciales IAM viven en
backend/.env (AWS_ACCESS_KEY_ID / AWS_SECRET_ACCESS_KEY) y nunca llegan al navegador.

Configuración del User Pool (verificada):
  - El nombre de usuario ES el email (UsernameAttributes = email).
  - Atributos obligatorios: email, name, family_name.
  - Cognito genera la contraseña temporal y la envía por correo (válida 7 días).

Los errores de AWS se traducen a HTTPException con mensajes en español, para
que el portal los muestre tal cual.
"""
import logging
from functools import lru_cache

import boto3
from botocore.exceptions import BotoCoreError, ClientError, NoCredentialsError
from fastapi import HTTPException, status

from security import COGNITO_REGION, COGNITO_USER_POOL_ID

logger = logging.getLogger(__name__)

# Errores de credenciales/permisos IAM: problema de configuración del servidor.
_ERRORES_CREDENCIALES = {
    "AccessDeniedException",
    "NotAuthorizedException",
    "UnrecognizedClientException",
    "InvalidClientTokenId",
    "InvalidSignatureException",
    "ExpiredTokenException",
}


class CognitoAdmin:
    """Operaciones administrativas sobre las cuentas del User Pool."""

    def __init__(self, client=None) -> None:
        self._client = client or boto3.client("cognito-idp", region_name=COGNITO_REGION)

    # ── Operaciones ───────────────────────────────────────────────────────────

    def crear_usuario(self, email: str, nombres: str, apellidos: str) -> None:
        """Crea la cuenta; Cognito envía al correo una contraseña temporal."""
        self._llamar(
            "admin_create_user",
            Username=email,
            UserAttributes=[
                {"Name": "email", "Value": email},
                {"Name": "email_verified", "Value": "true"},
                {"Name": "name", "Value": nombres},
                {"Name": "family_name", "Value": apellidos},
            ],
            DesiredDeliveryMediums=["EMAIL"],
        )

    def actualizar_nombre(self, email: str, nombres: str, apellidos: str) -> None:
        self._llamar(
            "admin_update_user_attributes",
            tolerar_inexistente=True,
            Username=email,
            UserAttributes=[
                {"Name": "name", "Value": nombres},
                {"Name": "family_name", "Value": apellidos},
            ],
        )

    def habilitar(self, email: str) -> None:
        self._llamar("admin_enable_user", tolerar_inexistente=True, Username=email)

    def deshabilitar(self, email: str) -> None:
        self._llamar("admin_disable_user", tolerar_inexistente=True, Username=email)

    def eliminar(self, email: str) -> None:
        """Sólo para revertir una creación que no se pudo guardar en la BD."""
        self._llamar("admin_delete_user", tolerar_inexistente=True, Username=email)

    # ── Llamada común con traducción de errores ──────────────────────────────

    def _llamar(self, operacion: str, tolerar_inexistente: bool = False, **parametros) -> None:
        email = parametros.get("Username", "")
        try:
            getattr(self._client, operacion)(UserPoolId=COGNITO_USER_POOL_ID, **parametros)
        except ClientError as error:
            codigo = error.response.get("Error", {}).get("Code", "")
            mensaje_aws = error.response.get("Error", {}).get("Message", "")

            # Cuentas que existen en la BD pero no en Cognito (ej. creadas por seed):
            # la BD sigue siendo la fuente de autorización, así que se continúa.
            if codigo == "UserNotFoundException" and tolerar_inexistente:
                logger.warning("[Cognito] %s: la cuenta %s no existe en el User Pool.", operacion, email)
                return
            if codigo == "UsernameExistsException":
                raise HTTPException(status.HTTP_409_CONFLICT, f"Ya existe una cuenta en Cognito con el correo {email}.")
            if codigo == "UserNotFoundException":
                raise HTTPException(status.HTTP_404_NOT_FOUND, f"La cuenta {email} no existe en Cognito.")
            if codigo == "InvalidParameterException":
                raise HTTPException(status.HTTP_422_UNPROCESSABLE_ENTITY, f"Cognito rechazó los datos: {mensaje_aws}")
            if codigo in ("LimitExceededException", "TooManyRequestsException"):
                raise HTTPException(
                    status.HTTP_429_TOO_MANY_REQUESTS,
                    "Se alcanzó el límite de solicitudes o de correos de AWS Cognito. Intente más tarde.",
                )
            if codigo == "CodeDeliveryFailureException":
                raise HTTPException(
                    status.HTTP_502_BAD_GATEWAY,
                    f"No fue posible enviar el correo con la contraseña temporal a {email}.",
                )
            if codigo in _ERRORES_CREDENCIALES:
                logger.error("[Cognito] Credenciales/permisos IAM inválidos en %s: %s", operacion, mensaje_aws)
                raise HTTPException(
                    status.HTTP_503_SERVICE_UNAVAILABLE,
                    "Las credenciales de AWS del servidor no son válidas o no tienen permisos sobre Cognito.",
                )
            logger.error("[Cognito] Error en %s (%s): %s", operacion, codigo, mensaje_aws)
            raise HTTPException(status.HTTP_502_BAD_GATEWAY, "Error al comunicarse con AWS Cognito.")
        except NoCredentialsError:
            raise HTTPException(
                status.HTTP_503_SERVICE_UNAVAILABLE,
                "El servidor no tiene configuradas las credenciales de AWS (backend/.env).",
            )
        except BotoCoreError as error:
            logger.error("[Cognito] Error de conexión en %s: %s", operacion, error)
            raise HTTPException(status.HTTP_502_BAD_GATEWAY, "No fue posible conectar con AWS Cognito.")


@lru_cache
def get_cognito_admin() -> CognitoAdmin:
    """Dependencia FastAPI (un cliente por proceso). En pruebas se reemplaza con dependency_overrides."""
    return CognitoAdmin()

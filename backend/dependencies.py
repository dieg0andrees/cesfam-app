"""
dependencies.py — Dependencias de FastAPI para autenticación y RBAC híbrido.

RBAC híbrido:
  - Autenticación (identidad): AWS Cognito → ID Token JWT validado en security.py.
  - Autorización (permisos):   base de datos local → usuario_sistema.id_rol.
Un token válido de Cognito NO basta: el email debe existir y estar activo en BD.
"""
from fastapi import Depends, HTTPException, status
from fastapi.security import OAuth2PasswordBearer
from sqlalchemy import func
from sqlalchemy.orm import Session, joinedload

from database import get_db
from models.usuario import UsuarioSistema
from security import CognitoTokenError, JWKSUnavailableError, verify_cognito_token

# El login real ocurre en Cognito (frontend); tokenUrl sólo documenta el esquema en Swagger.
oauth2_scheme = OAuth2PasswordBearer(tokenUrl="login")

_CREDENTIALS_EXCEPTION = HTTPException(
    status_code=status.HTTP_401_UNAUTHORIZED,
    detail="No se pudieron validar las credenciales.",
    headers={"WWW-Authenticate": "Bearer"},
)


def get_current_user(
    token: str = Depends(oauth2_scheme),
    db: Session = Depends(get_db),
) -> UsuarioSistema:
    """
    Valida el ID Token de Cognito y retorna el UsuarioSistema activo asociado,
    con su rol y vínculos clínicos (profesional / paciente) ya cargados.

    Raises:
        HTTPException 401: token inválido/expirado o usuario inexistente/inactivo.
        HTTPException 503: no fue posible obtener las llaves públicas de Cognito.
    """
    try:
        claims = verify_cognito_token(token)
    except CognitoTokenError:
        raise _CREDENTIALS_EXCEPTION
    except JWKSUnavailableError:
        raise HTTPException(
            status_code=status.HTTP_503_SERVICE_UNAVAILABLE,
            detail="Servicio de autenticación no disponible. Intente nuevamente.",
        )

    email = claims.get("email")
    if not email or not isinstance(email, str):
        raise _CREDENTIALS_EXCEPTION

    usuario = (
        db.query(UsuarioSistema)
        .options(
            joinedload(UsuarioSistema.rol),
            joinedload(UsuarioSistema.profesional),
            joinedload(UsuarioSistema.paciente),
        )
        .filter(
            func.lower(UsuarioSistema.email) == email.strip().lower(),
            UsuarioSistema.activo.is_(True),
        )
        .first()
    )
    if usuario is None:
        raise _CREDENTIALS_EXCEPTION

    return usuario

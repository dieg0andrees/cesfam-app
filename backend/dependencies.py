"""
dependencies.py — Dependencias de FastAPI para autenticación y RBAC híbrido.

RBAC híbrido:
  - Autenticación (identidad): AWS Cognito → ID Token JWT validado en security.py.
  - Autorización (permisos):   base de datos local → usuario_sistema.id_rol.
Un token válido de Cognito NO basta: el email debe existir y estar activo en BD.

Dependencias públicas:
  - get_current_user            → 401 si no hay sesión válida.
  - require_roles([...])        → 403 si el rol del usuario no está permitido.
  - ROLES_CLINICOS / ROLES_PERSONAL / ROLES_ADMIN → listas de roles estándar del CESFAM.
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


# ─── RBAC: fábrica de dependencias por rol ─────────────────────────────────────

# Nombres de rol tal como existen en la tabla rol_usuario.
ROL_SECRETARIA    = "Secretaria"
ROL_MATRONA       = "Matrona"
ROL_ADMINISTRADOR = "Administrador"

ROLES_CLINICOS = [ROL_MATRONA]                   # Fichas clínicas, diagnósticos, recetas
ROLES_PERSONAL = [ROL_SECRETARIA, ROL_MATRONA]   # Búsqueda de pacientes, agenda, catálogos
ROLES_ADMIN    = [ROL_ADMINISTRADOR]             # Portal de administración y mantenedores


class require_roles:  # noqa: N801 — se usa como función: Depends(require_roles([...]))
    """
    Dependencia invocable que restringe un endpoint a una lista de roles.

    Uso:
        @router.post("/", dependencies=[Depends(require_roles(["Matrona"]))])
        def endpoint(...): ...

        # o, si el endpoint necesita el usuario:
        def endpoint(current_user: UsuarioSistema = Depends(require_roles(["Matrona"]))): ...

    - Sin token / token inválido / usuario inactivo → 401 (vía get_current_user).
    - Usuario autenticado sin un rol permitido     → 403 "Privilegios insuficientes".

    La comparación ignora mayúsculas y espacios extremos ("matrona" == "Matrona").
    get_current_user se cachea por request, así que apilar varias require_roles
    (router + endpoint) no repite la validación del token ni la consulta a BD.
    """

    def __init__(self, roles_permitidos: list[str]) -> None:
        if not roles_permitidos:
            raise ValueError("require_roles necesita al menos un rol permitido.")
        self.roles_permitidos = list(roles_permitidos)
        self._normalizados = {rol.strip().casefold() for rol in roles_permitidos}

    def __call__(self, current_user: UsuarioSistema = Depends(get_current_user)) -> UsuarioSistema:
        nombre_rol = current_user.rol.nombre if current_user.rol else ""
        if nombre_rol.strip().casefold() not in self._normalizados:
            raise HTTPException(
                status_code=status.HTTP_403_FORBIDDEN,
                detail="Privilegios insuficientes",
            )
        return current_user

    def __repr__(self) -> str:
        return f"require_roles({self.roles_permitidos!r})"

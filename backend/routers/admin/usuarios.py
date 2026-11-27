"""
routers/admin/usuarios.py — Mantenedor de Usuarios (R12).

Cada cuenta vive en dos lugares que deben quedar sincronizados:
  - AWS Cognito: identidad y contraseña (la genera Cognito y la envía por correo).
  - usuario_sistema: rol, activo y nombre (fuente de autorización del backend).

Orden de las operaciones y reversión si algo falla:
  - Crear:        Cognito → BD. Si la BD falla, se elimina la cuenta recién creada en Cognito.
  - Modificar:    BD (sin confirmar) → Cognito (nombre) → confirmar BD.
  - Hab./Deshab.: BD (sin confirmar) → Cognito → confirmar BD. Si la BD falla, se revierte Cognito.
  - Eliminar:     BD (sin confirmar) → eliminar en Cognito → confirmar BD. Borrado físico:
                  se desvincula el profesional/paciente (se conservan) y se borran sus plantillas.
Cambiar el rol sólo toca la BD: los grupos de Cognito no se usan para autorizar.
"""
import logging

from fastapi import APIRouter, Depends, HTTPException, Query, Response, status
from sqlalchemy import or_
from sqlalchemy.orm import Session, joinedload

from acceso_paciente import habilitar_acceso_portal_paciente
from cognito_admin import CognitoAdmin, get_cognito_admin
from database import get_db
from dependencies import ROL_ADMINISTRADOR, ROL_MATRONA, ROL_PACIENTE, get_current_user
from models.admin_catalogos import PlantillaAnamnesis
from models.catalogos import RolUsuario
from models.paciente import Paciente
from models.profesional import Profesional
from models.usuario import UsuarioSistema
from routers.admin.comun import validar_unico
from schemas.admin import (
    CambioEstadoRequest,
    HabilitarPacienteAdminRequest,
    OpcionesUsuarioResponse,
    PacienteSinCuentaResponse,
    UsuarioAdminCreate,
    UsuarioAdminResponse,
    UsuarioAdminUpdate,
)

logger = logging.getLogger(__name__)

router = APIRouter(prefix="/usuarios", tags=["Administración · Usuarios"])


# ─── Helpers ───────────────────────────────────────────────────────────────────

def _consulta_usuarios(db: Session):
    return db.query(UsuarioSistema).options(
        joinedload(UsuarioSistema.rol),
        joinedload(UsuarioSistema.profesional),
        joinedload(UsuarioSistema.paciente),
    )


def _usuario_o_404(db: Session, id_usuario: int) -> UsuarioSistema:
    usuario = _consulta_usuarios(db).filter(UsuarioSistema.id_usuario == id_usuario).first()
    if usuario is None:
        raise HTTPException(status.HTTP_404_NOT_FOUND, f"Usuario con ID {id_usuario} no encontrado.")
    return usuario


def _rol_o_422(db: Session, id_rol: int, id_rol_actual: int | None = None) -> RolUsuario:
    """El rol debe existir y estar activo (salvo que sea el que la cuenta ya tiene)."""
    rol = db.get(RolUsuario, id_rol)
    if rol is None:
        raise HTTPException(status.HTTP_422_UNPROCESSABLE_ENTITY, "El rol seleccionado no existe.")
    if not rol.activo and id_rol != id_rol_actual:
        raise HTTPException(status.HTTP_422_UNPROCESSABLE_ENTITY, f'El rol "{rol.nombre}" está deshabilitado.')
    return rol


def _profesional_disponible(db: Session, id_profesional: int, id_usuario_actual: int | None = None) -> Profesional:
    """El profesional debe existir y no estar vinculado a otra cuenta."""
    profesional = db.get(Profesional, id_profesional)
    if profesional is None:
        raise HTTPException(status.HTTP_422_UNPROCESSABLE_ENTITY, "El profesional seleccionado no existe.")
    if profesional.id_usuario is not None and profesional.id_usuario != id_usuario_actual:
        raise HTTPException(status.HTTP_409_CONFLICT, "El profesional seleccionado ya tiene una cuenta de usuario.")
    return profesional


def _es_rol_admin(rol: RolUsuario) -> bool:
    return rol.nombre.strip().casefold() == ROL_ADMINISTRADOR.casefold()


def _es_rol_matrona(rol: RolUsuario) -> bool:
    return rol.nombre.strip().casefold() == ROL_MATRONA.casefold()


def _es_rol_paciente(rol: RolUsuario) -> bool:
    return rol.nombre.strip().casefold() == ROL_PACIENTE.casefold()


def _aplicar_regla_profesional(rol: RolUsuario, data: UsuarioAdminUpdate) -> None:
    """
    Sólo la Matrona se vincula a una ficha de profesional (obligatoria). El resto de
    los roles (Secretaria, Administrador, ...) no tiene profesional: se ignora si llega.
    """
    if not _es_rol_matrona(rol):
        data.id_profesional = None
    elif data.id_profesional is None:
        raise HTTPException(
            status.HTTP_422_UNPROCESSABLE_ENTITY,
            "Una cuenta con rol Matrona debe tener un profesional vinculado.",
        )


def _copiar_nombre_profesional(data: UsuarioAdminUpdate, profesional: Profesional | None) -> None:
    """El nombre de una cuenta vinculada se toma siempre de la ficha del profesional."""
    if profesional is not None:
        data.nombres, data.apellidos = profesional.nombres, profesional.apellidos


def eliminar_cuenta(db: Session, usuario: UsuarioSistema, cognito: CognitoAdmin) -> None:
    """
    Borra físicamente una cuenta (BD + Cognito) SIN confirmar la transacción:
    quien llama hace db.commit(). También lo usa el mantenedor de Profesionales.

      - El profesional / paciente vinculado se conserva, sólo se desvincula.
      - Sus plantillas de anamnesis personales se eliminan.
      - En Cognito se elimina la cuenta (si no existe allí, se continúa).
    Si Cognito falla, se lanza HTTPException y la BD no se confirma.
    """
    db.query(Profesional).filter(Profesional.id_usuario == usuario.id_usuario).update({"id_usuario": None})
    db.query(Paciente).filter(Paciente.id_usuario == usuario.id_usuario).update({"id_usuario": None})
    db.query(PlantillaAnamnesis).filter(PlantillaAnamnesis.id_usuario == usuario.id_usuario).delete()
    email = usuario.email
    db.delete(usuario)
    db.flush()
    cognito.eliminar(email)


# ─── Endpoints ─────────────────────────────────────────────────────────────────

@router.get("", response_model=list[UsuarioAdminResponse], summary="Listar usuarios (incluye inactivos)")
def listar_usuarios(db: Session = Depends(get_db)):
    return _consulta_usuarios(db).order_by(UsuarioSistema.id_usuario).all()


@router.get("/opciones", response_model=OpcionesUsuarioResponse, summary="Roles y profesionales sin cuenta (formulario)")
def opciones_usuario(db: Session = Depends(get_db)):
    roles_activos = db.query(RolUsuario).filter(RolUsuario.activo.is_(True)).order_by(RolUsuario.nombre).all()
    return {
        "roles": roles_activos,
        "profesionales_disponibles": (
            db.query(Profesional)
            .filter(Profesional.id_usuario.is_(None), Profesional.activo.is_(True))
            .order_by(Profesional.apellidos, Profesional.nombres)
            .all()
        ),
    }


@router.get(
    "/pacientes-sin-cuenta",
    response_model=list[PacienteSinCuentaResponse],
    summary="Buscar pacientes sin cuenta de acceso al portal",
)
def listar_pacientes_sin_cuenta(
    q: str = Query(default="", description="Filtro por RUT, nombres, apellidos o correo"),
    db: Session = Depends(get_db),
):
    query = db.query(Paciente).filter(Paciente.id_usuario.is_(None))
    clean_q = q.strip()
    if clean_q:
        rut_clean = clean_q.replace(".", "").replace("-", "")
        patron = f"%{clean_q}%"
        rut_patron = f"%{rut_clean}%"
        query = query.filter(
            or_(
                Paciente.rut.ilike(patron),
                Paciente.rut.ilike(rut_patron),
                Paciente.nombres.ilike(patron),
                Paciente.apellidos.ilike(patron),
                (Paciente.nombres + " " + Paciente.apellidos).ilike(patron),
                Paciente.email.ilike(patron),
            )
        )
    return query.order_by(Paciente.apellidos.asc(), Paciente.nombres.asc()).limit(30).all()


@router.post(
    "/paciente",
    response_model=UsuarioAdminResponse,
    status_code=status.HTTP_201_CREATED,
    summary="Habilitar cuenta de acceso al portal para un paciente (Cognito + BD)",
)
def habilitar_usuario_paciente(
    data: HabilitarPacienteAdminRequest,
    db: Session = Depends(get_db),
    cognito: CognitoAdmin = Depends(get_cognito_admin),
):
    usuario = habilitar_acceso_portal_paciente(
        db=db,
        id_paciente=data.id_paciente,
        email=data.email,
        cognito=cognito,
    )
    return _usuario_o_404(db, usuario.id_usuario)


@router.post(
    "",
    response_model=UsuarioAdminResponse,
    status_code=status.HTTP_201_CREATED,
    summary="Registrar usuario (crea la cuenta en Cognito y envía la contraseña temporal por correo)",
)
def crear_usuario(
    data: UsuarioAdminCreate,
    db: Session = Depends(get_db),
    cognito: CognitoAdmin = Depends(get_cognito_admin),
):
    # 1. Validaciones locales antes de tocar AWS
    validar_unico(db, UsuarioSistema.email, data.email, f"Ya existe un usuario con el correo {data.email}.")
    rol = _rol_o_422(db, data.id_rol)
    if _es_rol_paciente(rol):
        raise HTTPException(
            status.HTTP_422_UNPROCESSABLE_ENTITY,
            'Para habilitar cuentas con rol Paciente, utilice la opción "Habilitar paciente" o la Ficha del Paciente.',
        )
    _aplicar_regla_profesional(rol, data)
    profesional = _profesional_disponible(db, data.id_profesional) if data.id_profesional else None
    _copiar_nombre_profesional(data, profesional)

    # 2. Cognito (si falla, no se guardó nada todavía)
    cognito.crear_usuario(data.email, data.nombres, data.apellidos)

    # 3. BD; si falla, se revierte la cuenta de Cognito
    try:
        usuario = UsuarioSistema(
            email=data.email,
            nombres=data.nombres,
            apellidos=data.apellidos,
            id_rol=data.id_rol,
            activo=True,
        )
        db.add(usuario)
        db.flush()  # asigna id_usuario
        if profesional is not None:
            profesional.id_usuario = usuario.id_usuario
        db.commit()
    except Exception:
        db.rollback()
        logger.exception("[Usuarios] No se pudo guardar %s; se revierte la cuenta de Cognito.", data.email)
        try:
            cognito.eliminar(data.email)
        except HTTPException:
            logger.error("[Usuarios] No se pudo revertir la cuenta %s en Cognito: eliminarla manualmente.", data.email)
        raise HTTPException(
            status.HTTP_500_INTERNAL_SERVER_ERROR,
            "No fue posible guardar el usuario. La cuenta creada en Cognito fue revertida.",
        )

    return _usuario_o_404(db, usuario.id_usuario)


@router.put("/{id_usuario}", response_model=UsuarioAdminResponse, summary="Modificar usuario (nombre, rol y profesional)")
def actualizar_usuario(
    id_usuario: int,
    data: UsuarioAdminUpdate,
    db: Session = Depends(get_db),
    cognito: CognitoAdmin = Depends(get_cognito_admin),
    current_user: UsuarioSistema = Depends(get_current_user),
):
    usuario = _usuario_o_404(db, id_usuario)
    rol = _rol_o_422(db, data.id_rol, id_rol_actual=usuario.id_rol)

    if usuario.id_usuario == current_user.id_usuario and not _es_rol_admin(rol):
        raise HTTPException(status.HTTP_409_CONFLICT, "No puede quitarse su propio rol de Administrador.")

    if usuario.paciente is not None and not _es_rol_paciente(rol):
        raise HTTPException(
            status.HTTP_409_CONFLICT,
            "Las cuentas vinculadas a un paciente deben mantener el rol Paciente.",
        )
    if usuario.paciente is None and _es_rol_paciente(rol):
        raise HTTPException(
            status.HTTP_422_UNPROCESSABLE_ENTITY,
            "No puede cambiar una cuenta de personal al rol Paciente sin una ficha de paciente vinculada.",
        )

    _aplicar_regla_profesional(rol, data)

    # Cambio de profesional vinculado (primero se libera el anterior por la restricción UNIQUE)
    id_actual = usuario.profesional.id_profesional if usuario.profesional else None
    profesional = usuario.profesional
    if data.id_profesional != id_actual:
        if usuario.profesional is not None:
            usuario.profesional.id_usuario = None
            db.flush()
        profesional = None
        if data.id_profesional is not None:
            profesional = _profesional_disponible(db, data.id_profesional, usuario.id_usuario)
            profesional.id_usuario = usuario.id_usuario
    _copiar_nombre_profesional(data, profesional)

    cambio_nombre = (usuario.nombres, usuario.apellidos) != (data.nombres, data.apellidos)
    usuario.nombres, usuario.apellidos, usuario.id_rol = data.nombres, data.apellidos, data.id_rol

    try:
        db.flush()
        if cambio_nombre:
            cognito.actualizar_nombre(usuario.email, data.nombres, data.apellidos)
        db.commit()
    except Exception:
        db.rollback()
        raise

    db.expire_all()
    return _usuario_o_404(db, id_usuario)


@router.patch(
    "/{id_usuario}/estado",
    response_model=UsuarioAdminResponse,
    summary="Habilitar o deshabilitar usuario (BD y Cognito)",
)
def cambiar_estado_usuario(
    id_usuario: int,
    data: CambioEstadoRequest,
    db: Session = Depends(get_db),
    cognito: CognitoAdmin = Depends(get_cognito_admin),
    current_user: UsuarioSistema = Depends(get_current_user),
):
    usuario = _usuario_o_404(db, id_usuario)
    if usuario.id_usuario == current_user.id_usuario and not data.activo:
        raise HTTPException(status.HTTP_409_CONFLICT, "No puede deshabilitar su propia cuenta.")

    usuario.activo = data.activo
    db.flush()
    if data.activo:
        cognito.habilitar(usuario.email)
    else:
        cognito.deshabilitar(usuario.email)

    try:
        db.commit()
    except Exception:
        db.rollback()
        # Se deja Cognito como estaba antes para no desincronizar ambos lados.
        try:
            (cognito.deshabilitar if data.activo else cognito.habilitar)(usuario.email)
        except HTTPException:
            logger.error("[Usuarios] No se pudo revertir el estado de %s en Cognito.", usuario.email)
        raise

    db.expire_all()
    return _usuario_o_404(db, id_usuario)


@router.delete(
    "/{id_usuario}",
    status_code=status.HTTP_204_NO_CONTENT,
    summary="Eliminar usuario en forma definitiva (BD y Cognito; el profesional vinculado se conserva)",
)
def eliminar_usuario(
    id_usuario: int,
    db: Session = Depends(get_db),
    cognito: CognitoAdmin = Depends(get_cognito_admin),
    current_user: UsuarioSistema = Depends(get_current_user),
):
    usuario = _usuario_o_404(db, id_usuario)
    if usuario.id_usuario == current_user.id_usuario:
        raise HTTPException(status.HTTP_409_CONFLICT, "No puede eliminar su propia cuenta.")

    try:
        eliminar_cuenta(db, usuario, cognito)
        db.commit()
    except Exception:
        db.rollback()
        raise
    return Response(status_code=status.HTTP_204_NO_CONTENT)

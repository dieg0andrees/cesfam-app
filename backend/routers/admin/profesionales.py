"""
routers/admin/profesionales.py — Mantenedor de Profesionales de matronería (R9).

El RUT se guarda como "12.345.678-5" y los duplicados se detectan sin importar
el formato ("12345678-5" == "12.345.678-5"). Un profesional deshabilitado deja
de aparecer en el agendamiento (GET /profesionales/), pero conserva su historial.

Eliminación física (DELETE): sólo si NO tiene citas registradas, para no perder
fichas clínicas (si tiene, se debe deshabilitar). Si tiene una cuenta de usuario
vinculada, también se elimina esa cuenta (BD y Cognito).
"""
from fastapi import APIRouter, Depends, HTTPException, Response, status
from sqlalchemy.orm import Session

from cognito_admin import CognitoAdmin, get_cognito_admin
from database import get_db
from dependencies import get_current_user
from models.cita import Cita
from models.especialidad import Especialidad
from models.profesional import Profesional
from models.usuario import UsuarioSistema
from routers.admin.comun import guardar, obtener_o_404
from routers.admin.usuarios import eliminar_cuenta
from rut import limpiar_rut
from schemas.admin import (
    CambioEstadoRequest,
    ProfesionalAdminCreate,
    ProfesionalAdminResponse,
    ProfesionalAdminUpdate,
)

router = APIRouter(prefix="/profesionales", tags=["Administración · Profesionales"])

ENTIDAD = "Profesional"


def _mensaje_duplicado(rut: str) -> str:
    return f"Ya existe un profesional registrado con el RUT {rut}."


def _validar_rut_unico(db: Session, rut: str) -> None:
    """Compara RUT sin puntos ni guion, porque registros antiguos pueden tener otro formato."""
    limpio = limpiar_rut(rut)
    if any(limpiar_rut(existente) == limpio for (existente,) in db.query(Profesional.rut).all()):
        raise HTTPException(status.HTTP_409_CONFLICT, _mensaje_duplicado(rut))


def _validar_especialidad(db: Session, especialidad_id: int, id_actual: int | None = None) -> None:
    """La especialidad debe existir y estar activa (salvo que sea la que el profesional ya tiene)."""
    especialidad = db.get(Especialidad, especialidad_id)
    if especialidad is None or (not especialidad.activo and especialidad_id != id_actual):
        raise HTTPException(
            status.HTTP_422_UNPROCESSABLE_ENTITY,
            "La especialidad seleccionada no existe o está deshabilitada.",
        )


@router.get("", response_model=list[ProfesionalAdminResponse], summary="Listar profesionales (incluye inactivos)")
def listar_profesionales(db: Session = Depends(get_db)):
    return db.query(Profesional).order_by(Profesional.apellidos, Profesional.nombres).all()


@router.post(
    "",
    response_model=ProfesionalAdminResponse,
    status_code=status.HTTP_201_CREATED,
    summary="Registrar profesional",
)
def crear_profesional(data: ProfesionalAdminCreate, db: Session = Depends(get_db)):
    _validar_rut_unico(db, data.rut)
    _validar_especialidad(db, data.especialidad_id)
    return guardar(db, Profesional(**data.model_dump()), _mensaje_duplicado(data.rut))


@router.put("/{id_profesional}", response_model=ProfesionalAdminResponse, summary="Modificar profesional")
def actualizar_profesional(id_profesional: int, data: ProfesionalAdminUpdate, db: Session = Depends(get_db)):
    profesional = obtener_o_404(db, Profesional, id_profesional, ENTIDAD)
    _validar_especialidad(db, data.especialidad_id, id_actual=profesional.especialidad_id)
    for campo, valor in data.model_dump().items():
        setattr(profesional, campo, valor)
    return guardar(db, profesional, _mensaje_duplicado(profesional.rut))


@router.patch(
    "/{id_profesional}/estado",
    response_model=ProfesionalAdminResponse,
    summary="Habilitar o deshabilitar profesional (baja lógica)",
)
def cambiar_estado_profesional(id_profesional: int, data: CambioEstadoRequest, db: Session = Depends(get_db)):
    profesional = obtener_o_404(db, Profesional, id_profesional, ENTIDAD)
    profesional.activo = data.activo
    return guardar(db, profesional, _mensaje_duplicado(profesional.rut))


@router.delete(
    "/{id_profesional}",
    status_code=status.HTTP_204_NO_CONTENT,
    summary="Eliminar profesional en forma definitiva (sólo sin citas; elimina también su cuenta)",
)
def eliminar_profesional(
    id_profesional: int,
    db: Session = Depends(get_db),
    cognito: CognitoAdmin = Depends(get_cognito_admin),
    current_user: UsuarioSistema = Depends(get_current_user),
):
    profesional = obtener_o_404(db, Profesional, id_profesional, ENTIDAD)

    total_citas = db.query(Cita).filter(Cita.profesional_id == id_profesional).count()
    if total_citas:
        raise HTTPException(
            status.HTTP_409_CONFLICT,
            f"No se puede eliminar a {profesional.nombres} {profesional.apellidos}: tiene {total_citas} "
            "cita(s) registrada(s) y se perdería su historial clínico. Deshabilítelo en su lugar.",
        )

    if profesional.id_usuario == current_user.id_usuario:
        raise HTTPException(status.HTTP_409_CONFLICT, "No puede eliminar el profesional vinculado a su propia cuenta.")

    try:
        cuenta = db.get(UsuarioSistema, profesional.id_usuario) if profesional.id_usuario else None
        db.delete(profesional)
        db.flush()
        if cuenta is not None:
            eliminar_cuenta(db, cuenta, cognito)
        db.commit()
    except Exception:
        db.rollback()
        raise
    return Response(status_code=status.HTTP_204_NO_CONTENT)

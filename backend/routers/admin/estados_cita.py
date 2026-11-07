"""
routers/admin/estados_cita.py — Mantenedor de Estados de cita (R13).

Los IDs 1-6 son los estados oficiales que usa el flujo de atención
(ver routers/citas.py). Se pueden renombrar o cambiar de color sin afectar
el flujo, porque éste trabaja con los IDs y no con los nombres.
"""
from fastapi import APIRouter, Depends, status
from sqlalchemy.orm import Session

from database import get_db
from models.catalogos import EstadoCita
from routers.admin.comun import guardar, obtener_o_404, validar_unico
from schemas.admin import (
    CambioEstadoRequest,
    EstadoCitaAdminCreate,
    EstadoCitaAdminResponse,
    EstadoCitaAdminUpdate,
)

router = APIRouter(prefix="/estados-cita", tags=["Administración · Estados de cita"])

ENTIDAD = "Estado de cita"


def _mensaje_duplicado(nombre: str) -> str:
    return f'Ya existe un estado de cita con el nombre "{nombre}".'


@router.get("", response_model=list[EstadoCitaAdminResponse], summary="Listar estados de cita (incluye inactivos)")
def listar_estados_cita(db: Session = Depends(get_db)):
    return db.query(EstadoCita).order_by(EstadoCita.id_estado_cita).all()


@router.post(
    "",
    response_model=EstadoCitaAdminResponse,
    status_code=status.HTTP_201_CREATED,
    summary="Registrar estado de cita",
)
def crear_estado_cita(data: EstadoCitaAdminCreate, db: Session = Depends(get_db)):
    validar_unico(db, EstadoCita.nombre, data.nombre, _mensaje_duplicado(data.nombre))
    return guardar(db, EstadoCita(**data.model_dump()), _mensaje_duplicado(data.nombre))


@router.put("/{id_estado_cita}", response_model=EstadoCitaAdminResponse, summary="Modificar estado de cita")
def actualizar_estado_cita(id_estado_cita: int, data: EstadoCitaAdminUpdate, db: Session = Depends(get_db)):
    estado = obtener_o_404(db, EstadoCita, id_estado_cita, ENTIDAD)
    validar_unico(
        db, EstadoCita.nombre, data.nombre, _mensaje_duplicado(data.nombre),
        columna_id=EstadoCita.id_estado_cita, id_actual=id_estado_cita,
    )
    for campo, valor in data.model_dump().items():
        setattr(estado, campo, valor)
    return guardar(db, estado, _mensaje_duplicado(data.nombre))


@router.patch(
    "/{id_estado_cita}/estado",
    response_model=EstadoCitaAdminResponse,
    summary="Habilitar o deshabilitar estado de cita (baja lógica)",
)
def cambiar_estado_estado_cita(id_estado_cita: int, data: CambioEstadoRequest, db: Session = Depends(get_db)):
    estado = obtener_o_404(db, EstadoCita, id_estado_cita, ENTIDAD)
    estado.activo = data.activo
    return guardar(db, estado, _mensaje_duplicado(estado.nombre))

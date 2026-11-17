"""
routers/derivaciones.py — Destinos y derivaciones de la consulta clínica.

  GET  /derivaciones/destinos/          → destinos ACTIVOS (mantenedor del portal admin)
  POST /derivaciones/                   → registra las derivaciones de una atención
  GET  /derivaciones/atencion/{id}      → derivaciones de una atención

Mismo patrón que routers/examenes.py (catálogo + registro estructurado).
"""
from fastapi import APIRouter, Depends, HTTPException, status
from sqlalchemy.orm import Session, joinedload

from database import get_db
from dependencies import ROLES_CLINICOS, require_roles
from models.atencion_clinica import AtencionClinica
from models.derivacion import Derivacion, DestinoDerivacion
from schemas.derivacion import (
    DerivacionesAtencionCreate,
    DerivacionResponse,
    DestinoDerivacionClinicoResponse,
)

# RBAC: derivar pacientes → sólo rol clínico (igual que recetas y exámenes).
router = APIRouter(
    prefix="/derivaciones",
    tags=["Derivaciones"],
    dependencies=[Depends(require_roles(ROLES_CLINICOS))],
)


def _derivaciones_de(db: Session, id_atencion: int) -> list[Derivacion]:
    return (
        db.query(Derivacion)
        .options(joinedload(Derivacion.destino))
        .filter(Derivacion.id_atencion == id_atencion)
        .order_by(Derivacion.id_derivacion)
        .all()
    )


@router.get("/destinos/", response_model=list[DestinoDerivacionClinicoResponse], summary="Destinos de derivación activos")
def listar_destinos(db: Session = Depends(get_db)):
    return (
        db.query(DestinoDerivacion)
        .filter(DestinoDerivacion.activo.is_(True))
        .order_by(DestinoDerivacion.tipo, DestinoDerivacion.nombre)
        .all()
    )


@router.post(
    "/",
    response_model=list[DerivacionResponse],
    status_code=status.HTTP_201_CREATED,
    summary="Registrar las derivaciones de una atención",
)
def crear_derivaciones(data: DerivacionesAtencionCreate, db: Session = Depends(get_db)):
    if db.get(AtencionClinica, data.id_atencion) is None:
        raise HTTPException(status.HTTP_404_NOT_FOUND, f"Atención clínica con ID {data.id_atencion} no encontrada.")

    if db.query(Derivacion.id_derivacion).filter(Derivacion.id_atencion == data.id_atencion).first():
        raise HTTPException(
            status.HTTP_400_BAD_REQUEST,
            f"La atención {data.id_atencion} ya tiene derivaciones registradas.",
        )

    for d in data.derivaciones:
        destino = db.get(DestinoDerivacion, d.id_destino)
        if destino is None or not destino.activo:
            raise HTTPException(
                status.HTTP_404_NOT_FOUND,
                f"Destino de derivación con ID {d.id_destino} no encontrado o deshabilitado.",
            )

    db.add_all(
        Derivacion(id_atencion=data.id_atencion, id_destino=d.id_destino, prioridad=d.prioridad, motivo=d.motivo)
        for d in data.derivaciones
    )
    db.commit()
    return _derivaciones_de(db, data.id_atencion)


@router.get(
    "/atencion/{id_atencion}",
    response_model=list[DerivacionResponse],
    summary="Derivaciones de una atención",
)
def obtener_derivaciones_por_atencion(id_atencion: int, db: Session = Depends(get_db)):
    return _derivaciones_de(db, id_atencion)

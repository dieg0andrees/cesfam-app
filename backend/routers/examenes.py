"""
routers/examenes.py — Catálogo de exámenes y órdenes de exámenes de la consulta clínica.

  GET  /examenes/tipos/                    → tipos de examen ACTIVOS (mantenedor del portal admin)
  POST /examenes/ordenes/                  → registra la orden de exámenes de una atención (1:1)
  GET  /examenes/ordenes/atencion/{id}     → orden de exámenes de una atención

Mismo patrón que routers/recetas.py (catálogo de fármacos + receta estructurada).
"""
from fastapi import APIRouter, Depends, HTTPException, status
from sqlalchemy.orm import Session, joinedload

from database import get_db
from dependencies import ROLES_CLINICOS, require_roles
from models.admin_catalogos import TipoExamen
from models.atencion_clinica import AtencionClinica
from models.orden_examen import OrdenExamen, OrdenExamenDetalle
from schemas.examen import OrdenExamenCreate, OrdenExamenResponse, TipoExamenClinicoResponse

# RBAC: solicitud de exámenes → sólo rol clínico (igual que recetas).
router = APIRouter(
    prefix="/examenes",
    tags=["Exámenes"],
    dependencies=[Depends(require_roles(ROLES_CLINICOS))],
)


def _consulta_orden(db: Session):
    return db.query(OrdenExamen).options(
        joinedload(OrdenExamen.detalles).joinedload(OrdenExamenDetalle.tipo_examen)
    )


@router.get("/tipos/", response_model=list[TipoExamenClinicoResponse], summary="Catálogo de tipos de examen activos")
def listar_tipos_examen(db: Session = Depends(get_db)):
    return (
        db.query(TipoExamen)
        .filter(TipoExamen.activo.is_(True))
        .order_by(TipoExamen.categoria, TipoExamen.nombre)
        .all()
    )


@router.post(
    "/ordenes/",
    response_model=OrdenExamenResponse,
    status_code=status.HTTP_201_CREATED,
    summary="Registrar orden de exámenes de una atención",
)
def crear_orden_examen(data: OrdenExamenCreate, db: Session = Depends(get_db)):
    if db.get(AtencionClinica, data.id_atencion) is None:
        raise HTTPException(status.HTTP_404_NOT_FOUND, f"Atención clínica con ID {data.id_atencion} no encontrada.")

    if db.query(OrdenExamen.id_orden).filter(OrdenExamen.id_atencion == data.id_atencion).first():
        raise HTTPException(
            status.HTTP_400_BAD_REQUEST,
            f"Ya existe una orden de exámenes para la atención {data.id_atencion}.",
        )

    for detalle in data.detalles:
        tipo = db.get(TipoExamen, detalle.id_tipo_examen)
        if tipo is None or not tipo.activo:
            raise HTTPException(
                status.HTTP_404_NOT_FOUND,
                f"Tipo de examen con ID {detalle.id_tipo_examen} no encontrado o deshabilitado.",
            )

    orden = OrdenExamen(id_atencion=data.id_atencion, observaciones=data.observaciones)
    orden.detalles = [
        OrdenExamenDetalle(id_tipo_examen=d.id_tipo_examen, indicaciones=d.indicaciones)
        for d in data.detalles
    ]
    db.add(orden)
    db.commit()
    return _consulta_orden(db).filter(OrdenExamen.id_orden == orden.id_orden).one()


@router.get(
    "/ordenes/atencion/{id_atencion}",
    response_model=OrdenExamenResponse,
    summary="Obtener la orden de exámenes de una atención",
)
def obtener_orden_por_atencion(id_atencion: int, db: Session = Depends(get_db)):
    orden = _consulta_orden(db).filter(OrdenExamen.id_atencion == id_atencion).first()
    if orden is None:
        raise HTTPException(
            status.HTTP_404_NOT_FOUND,
            f"No se encontró orden de exámenes para la atención {id_atencion}.",
        )
    return orden

"""
routers/recetas.py — Endpoints del flujo de Receta Médica y Catálogo de Fármacos.

Endpoints:
  GET  /farmacos/           → Listado de fármacos (para autocompletar en el frontend)
  POST /farmacos/           → Crear un fármaco en el catálogo
  POST /recetas/            → Crear una receta (con sus líneas de detalle en un solo POST)
  GET  /recetas/{id_receta} → Obtener receta con todos sus detalles y fármacos
  GET  /recetas/atencion/{id_atencion} → Obtener la receta asociada a una atención
"""
from fastapi import APIRouter, Depends, HTTPException, status
from sqlalchemy.orm import Session
from database import get_db
from dependencies import ROLES_CLINICOS, require_roles
from models.receta import Farmaco, Receta, RecetaDetalle
from models.atencion_clinica import AtencionClinica
from schemas.receta import (
    FarmacoCreate, FarmacoResponse,
    RecetaCreate, RecetaResponse,
)

# RBAC: prescripción y catálogo farmacológico → sólo rol clínico.
router = APIRouter(
    prefix="/recetas",
    tags=["Recetas y Fármacos"],
    dependencies=[Depends(require_roles(ROLES_CLINICOS))],
)


# ─── Fármacos ─────────────────────────────────────────────────────────────────

@router.get("/farmacos/", response_model=list[FarmacoResponse], summary="Catálogo de fármacos")
def listar_farmacos(
    buscar: str | None = None,
    solo_activos: bool = True,
    db: Session = Depends(get_db),
):
    """
    Devuelve el catálogo de fármacos. Soporta búsqueda por nombre o
    principio activo para autocompletar en el formulario de receta.
    """
    q = db.query(Farmaco)
    if solo_activos:
        q = q.filter(Farmaco.activo == True)
    if buscar:
        term = f"%{buscar.lower()}%"
        q = q.filter(
            Farmaco.nombre.ilike(term) | Farmaco.principio_activo.ilike(term)
        )
    return q.order_by(Farmaco.nombre).all()


@router.post(
    "/farmacos/",
    response_model=FarmacoResponse,
    status_code=status.HTTP_201_CREATED,
    summary="Registrar fármaco en catálogo",
)
def crear_farmaco(data: FarmacoCreate, db: Session = Depends(get_db)):
    nuevo = Farmaco(**data.model_dump())
    db.add(nuevo)
    db.commit()
    db.refresh(nuevo)
    return nuevo


# ─── Recetas ──────────────────────────────────────────────────────────────────

@router.post(
    "/",
    response_model=RecetaResponse,
    status_code=status.HTTP_201_CREATED,
    summary="Crear receta médica",
)
def crear_receta(data: RecetaCreate, db: Session = Depends(get_db)):
    """
    Crea una receta asociada a una atención clínica.
    Incluye los detalles (fármacos) en un solo request.
    Garantiza la relación 1:1 con AtencionClinica.
    """
    # 1. Verificar que existe la atención clínica
    atencion = db.query(AtencionClinica).filter(
        AtencionClinica.id_atencion == data.id_atencion
    ).first()
    if not atencion:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail=f"Atención clínica con ID {data.id_atencion} no encontrada.",
        )

    # 2. Verificar que no existe ya una receta para esta atención (relación 1:1)
    receta_existente = db.query(Receta).filter(
        Receta.id_atencion == data.id_atencion
    ).first()
    if receta_existente:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail=f"Ya existe una receta para la atención {data.id_atencion}.",
        )

    # 3. Verificar que todos los fármacos del detalle existen
    for detalle in data.detalles:
        farmaco = db.query(Farmaco).filter(Farmaco.id_farmaco == detalle.id_farmaco).first()
        if not farmaco:
            raise HTTPException(
                status_code=status.HTTP_404_NOT_FOUND,
                detail=f"Fármaco con ID {detalle.id_farmaco} no encontrado en el catálogo.",
            )

    # 4. Crear la receta
    nueva_receta = Receta(
        id_atencion=data.id_atencion,
        observaciones=data.observaciones,
    )
    db.add(nueva_receta)
    db.flush()  # flush para obtener id_receta sin commit aún

    # 5. Crear los detalles
    for detalle_data in data.detalles:
        detalle = RecetaDetalle(
            id_receta=nueva_receta.id_receta,
            id_farmaco=detalle_data.id_farmaco,
            dosis=detalle_data.dosis,
            frecuencia=detalle_data.frecuencia,
            duracion=detalle_data.duracion,
            instrucciones=detalle_data.instrucciones,
        )
        db.add(detalle)

    db.commit()
    db.refresh(nueva_receta)
    return nueva_receta


@router.get(
    "/{id_receta}",
    response_model=RecetaResponse,
    summary="Obtener receta por ID",
)
def obtener_receta(id_receta: int, db: Session = Depends(get_db)):
    receta = db.query(Receta).filter(Receta.id_receta == id_receta).first()
    if not receta:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail=f"Receta con ID {id_receta} no encontrada.",
        )
    return receta


@router.get(
    "/atencion/{id_atencion}",
    response_model=RecetaResponse,
    summary="Obtener receta por ID de atención",
)
def obtener_receta_por_atencion(id_atencion: int, db: Session = Depends(get_db)):
    """
    Devuelve la receta asociada a una atención clínica específica.
    Útil para el módulo de consulta clínica que carga la ficha completa.
    """
    receta = db.query(Receta).filter(Receta.id_atencion == id_atencion).first()
    if not receta:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail=f"No se encontró receta para la atención {id_atencion}.",
        )
    return receta

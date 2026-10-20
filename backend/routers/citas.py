"""
routers/citas.py — Router de Citas (FastAPI).

FIX aplicados:
  POST /citas/
    - id_estado_cita se asigna explícitamente desde cita.id_estado_cita
      (que ya viene con default=1 desde CitaCreate).

  GET /citas/
    - Se reemplaza el inner-join implícito de joinedload por outerjoin explícito
      con contains_eager(), asegurando que citas con id_estado_cita NULL no
      desaparezcan de la respuesta.
    - El filtro de fecha ahora es completamente opcional:
        · Sin parámetros            → solo citas de HOY
        · ?fecha=2026-01-15         → citas de esa fecha
        · ?todos=true               → TODA la tabla (para depuración)
"""
from datetime import date
from typing import Optional

from fastapi import APIRouter, Depends, HTTPException, Query
from sqlalchemy.orm import Session, joinedload, contains_eager
from sqlalchemy import outerjoin

import models.cita        as models
import models.catalogos   as cat_models
import models.paciente    as paciente_models
import schemas.cita       as schemas
from database import get_db

router = APIRouter(
    prefix="/citas",
    tags=["Citas"],
)


# ── Helper: query base con todos los LEFT OUTER JOINs ────────────────────────

def _query_con_relaciones(db: Session):
    """
    Devuelve una query de Cita con outerjoin a todas las tablas relacionadas.
    Usar outerjoin (LEFT OUTER) en lugar del INNER JOIN implícito de joinedload
    garantiza que las citas aparezcan AUNQUE alguna FK sea NULL.
    """
    return (
        db.query(models.Cita)
        .outerjoin(models.Cita.estado_cita)           # LEFT OUTER JOIN estado_cita
        .outerjoin(models.Cita.paciente)              # LEFT OUTER JOIN paciente
        .outerjoin(paciente_models.Paciente.sector)    # LEFT OUTER JOIN sector
        .outerjoin(paciente_models.Paciente.prevision) # LEFT OUTER JOIN prevision
        .outerjoin(models.Cita.profesional)            # LEFT OUTER JOIN profesional
        .options(
            contains_eager(models.Cita.estado_cita),
            contains_eager(models.Cita.paciente).contains_eager(
                paciente_models.Paciente.sector
            ),
            contains_eager(models.Cita.paciente).contains_eager(
                paciente_models.Paciente.prevision
            ),
            contains_eager(models.Cita.profesional),
        )
    )



# ── POST /citas/ ─────────────────────────────────────────────────────────────

@router.post("/", response_model=schemas.CitaResponse)
def crear_cita(cita: schemas.CitaCreate, db: Session = Depends(get_db)):
    """
    Crea una nueva cita.
    FIX: id_estado_cita viene de CitaCreate con default=1, por lo que
    el objeto siempre se guarda con estado "Agendada".
    """
    nueva_cita = models.Cita(
        fecha_cita=cita.fecha_cita,
        hora_cita=cita.hora_cita,
        paciente_id=cita.paciente_id,
        profesional_id=cita.profesional_id,
        id_estado_cita=cita.id_estado_cita,  # FIX: siempre es 1 si el frontend no lo envía
    )
    db.add(nueva_cita)
    db.commit()
    db.refresh(nueva_cita)

    # Recargamos con relaciones usando el mismo helper de outerjoin
    return (
        _query_con_relaciones(db)
        .filter(models.Cita.id_cita == nueva_cita.id_cita)
        .first()
    )


# ── GET /citas/ ──────────────────────────────────────────────────────────────

@router.get("/", response_model=list[schemas.CitaResponse])
def obtener_citas(
    fecha: Optional[date] = Query(
        default=None,
        description="Filtrar por fecha (YYYY-MM-DD). Sin este parámetro devuelve las citas de HOY.",
    ),
    todos: bool = Query(
        default=False,
        description="Si es true, devuelve TODA la tabla sin filtrar por fecha. Útil para depuración.",
    ),
    db: Session = Depends(get_db),
):
    """
    Devuelve las citas con todos los datos relacionados via LEFT OUTER JOIN.

    Modos de uso:
      GET /citas/              → citas de hoy
      GET /citas/?fecha=2026-10-12  → citas de esa fecha
      GET /citas/?todos=true   → toda la tabla (modo debug)

    FIX: se usa outerjoin + contains_eager en lugar del inner-join implícito
    de joinedload, evitando que citas sin estado desaparezcan del resultado.
    """
    query = _query_con_relaciones(db)

    if not todos:
        fecha_consulta = fecha or date.today()
        query = query.filter(models.Cita.fecha_cita == fecha_consulta)

    citas = query.order_by(models.Cita.hora_cita).all()
    return citas


# ── GET /citas/{id_cita} ─────────────────────────────────────────────────────

@router.get("/{id_cita}", response_model=schemas.CitaResponse)
def obtener_cita(id_cita: int, db: Session = Depends(get_db)):
    """
    Retorna los datos de una cita médica específica por su ID,
    incluyendo paciente, profesional y estado.
    """
    cita = (
        _query_con_relaciones(db)
        .filter(models.Cita.id_cita == id_cita)
        .first()
    )
    if not cita:
        raise HTTPException(
            status_code=404,
            detail=f"Cita con ID {id_cita} no encontrada.",
        )
    return cita


# ── PATCH /citas/{id_cita}/estado ────────────────────────────────────────────

@router.patch("/{id_cita}/estado", response_model=schemas.CitaResponse)

def actualizar_estado_cita(
    id_cita: int,
    body: schemas.ActualizarEstadoCita,
    db: Session = Depends(get_db),
):
    """
    Actualiza el EstadoCita de una cita existente.

    Body esperado:
        { "nuevo_estado_id": 2 }

    IDs del catálogo estado_cita:
        1 → Agendada      (estado inicial al crear la cita)
        2 → En sala       (Secretaria confirma llegada del paciente)
        3 → Ausente       (Secretaria marca inasistencia)
        4 → Atendida      (Matrona finaliza la consulta)
        5 → Cancelada     (reservado — sin uso activo aún)
        6 → En consulta   (Matrona inicia la consulta)
    """
    # 1. Buscar la cita
    cita = db.query(models.Cita).filter(models.Cita.id_cita == id_cita).first()
    if not cita:
        raise HTTPException(status_code=404, detail=f"Cita {id_cita} no encontrada.")

    # 2. Validar que el estado destino existe en el catálogo
    estado = (
        db.query(cat_models.EstadoCita)
        .filter(cat_models.EstadoCita.id_estado_cita == body.nuevo_estado_id)
        .first()
    )
    if not estado:
        raise HTTPException(
            status_code=422,
            detail=f"EstadoCita con id {body.nuevo_estado_id} no existe en el catálogo.",
        )

    # 3. Actualizar y persistir
    cita.id_estado_cita = body.nuevo_estado_id
    db.commit()
    db.refresh(cita)

    # 4. Retornar cita completa con relaciones via outerjoin
    return (
        _query_con_relaciones(db)
        .filter(models.Cita.id_cita == id_cita)
        .first()
    )
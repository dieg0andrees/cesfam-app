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
from datetime import date, datetime
import re
from typing import Optional
from zoneinfo import ZoneInfo, ZoneInfoNotFoundError

from fastapi import APIRouter, Depends, HTTPException, Query
from sqlalchemy.exc import IntegrityError
from sqlalchemy.orm import Session, joinedload, contains_eager
from sqlalchemy import outerjoin

import models.cita        as models
import models.catalogos   as cat_models
import models.paciente    as paciente_models
import schemas.cita       as schemas
from models.admin_catalogos import BoxAtencion
from database import get_db
from dependencies import ROLES_PERSONAL, exigir_cita_propia, get_current_user, profesional_restringido, require_roles
from models.usuario import UsuarioSistema
from routers.admin.parametros import obtener_o_crear_parametros

# RBAC: agenda compartida (Secretaria agenda/recepciona, Matrona atiende).
router = APIRouter(
    prefix="/citas",
    tags=["Citas"],
    dependencies=[Depends(require_roles(ROLES_PERSONAL))],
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
            joinedload(models.Cita.box),               # box es opcional (LEFT OUTER JOIN)
        )
    )


# Estados que liberan el bloque horario (matrona, paciente y box):
# una cita anulada o a la que no asistió la paciente deja libre la hora.
ESTADOS_QUE_LIBERAN_HORA = (5, 6)  # 5 No asiste · 6 Anulada


_RE_HORA = re.compile(r"^([01]\d|2[0-3]):([0-5]\d)(?::[0-5]\d)?$")


def _a_minutos(hhmm: str) -> int | None:
    """Convierte 'HH:MM' (o 'HH:MM:SS') a minutos desde medianoche, o None si no es válida."""
    coincidencia = _RE_HORA.match((hhmm or "").strip())
    if not coincidencia:
        return None
    return int(coincidencia.group(1)) * 60 + int(coincidencia.group(2))


def _normalizar_hora(hhmm: str) -> str:
    """Valida 'HH:MM' (o 'HH:MM:SS') y la normaliza a 'HH:MM'."""
    coincidencia = _RE_HORA.match((hhmm or "").strip())
    if not coincidencia:
        raise HTTPException(status_code=422, detail="La hora de la cita debe tener el formato HH:MM.")
    return f"{coincidencia.group(1)}:{coincidencia.group(2)}"


def _ahora_cesfam() -> datetime:
    """Devuelve fecha/hora actual en zona horaria de Chile (respaldo: reloj local del servidor)."""
    try:
        return datetime.now(ZoneInfo("America/Santiago"))
    except ZoneInfoNotFoundError:
        return datetime.now()


def _validar_no_en_pasado(fecha_cita: date, hora_cita: str) -> None:
    """Impide agendar citas en fechas pasadas o en bloques horarios anteriores a la hora actual."""
    ahora = _ahora_cesfam()
    hoy = ahora.date()
    if fecha_cita < hoy:
        raise HTTPException(
            status_code=422,
            detail="No se pueden agendar citas en fechas anteriores a hoy.",
        )
    if fecha_cita == hoy:
        minutos_cita = _a_minutos(hora_cita)
        minutos_actual = ahora.hour * 60 + ahora.minute
        if minutos_cita is not None and minutos_cita < minutos_actual:
            raise HTTPException(
                status_code=422,
                detail=(
                    f"No se puede agendar a las {hora_cita} porque es anterior "
                    f"a la hora actual ({ahora:%H:%M})."
                ),
            )


def _validar_horario(db: Session, hora_cita: str) -> str:
    """Normaliza la hora y verifica que esté dentro del horario de atención del CESFAM."""
    hora = _normalizar_hora(hora_cita)
    minutos_cita = _a_minutos(hora)

    parametros = obtener_o_crear_parametros(db)
    inicio = _a_minutos(parametros.hora_inicio)
    termino = _a_minutos(parametros.hora_termino)
    if inicio is not None and termino is not None and not (inicio <= minutos_cita < termino):
        raise HTTPException(
            status_code=422,
            detail=(
                f"La hora de la cita ({hora}) está fuera del horario de atención "
                f"del CESFAM ({parametros.hora_inicio} a {parametros.hora_termino})."
            ),
        )
    return hora


def _validar_profesional_disponible(db: Session, cita: schemas.CitaCreate, hora_cita: str) -> None:
    """La matrona no puede tener otra cita activa en la misma fecha y hora."""
    ocupada = (
        db.query(models.Cita.id_cita)
        .filter(
            models.Cita.profesional_id == cita.profesional_id,
            models.Cita.fecha_cita == cita.fecha_cita,
            models.Cita.hora_cita == hora_cita,
            models.Cita.id_estado_cita.notin_(ESTADOS_QUE_LIBERAN_HORA),
        )
        .first()
    )
    if ocupada:
        raise HTTPException(
            status_code=409,
            detail=(
                f"La matrona ya tiene una cita agendada el {cita.fecha_cita:%d-%m-%Y} "
                f"a las {hora_cita}. Elija otro bloque horario disponible."
            ),
        )


def _validar_paciente_disponible(db: Session, cita: schemas.CitaCreate, hora_cita: str) -> None:
    """La paciente no puede tener dos citas activas a la misma fecha y hora."""
    ocupada = (
        db.query(models.Cita.id_cita)
        .filter(
            models.Cita.paciente_id == cita.paciente_id,
            models.Cita.fecha_cita == cita.fecha_cita,
            models.Cita.hora_cita == hora_cita,
            models.Cita.id_estado_cita.notin_(ESTADOS_QUE_LIBERAN_HORA),
        )
        .first()
    )
    if ocupada:
        raise HTTPException(
            status_code=409,
            detail=(
                f"La paciente ya tiene una cita agendada el {cita.fecha_cita:%d-%m-%Y} "
                f"a las {hora_cita}."
            ),
        )


def _validar_box(db: Session, cita: schemas.CitaCreate, hora_cita: str) -> None:
    """El box debe existir, estar activo y libre en esa fecha y hora."""
    box = db.get(BoxAtencion, cita.id_box)
    if box is None or not box.activo:
        raise HTTPException(status_code=422, detail="El box seleccionado no existe o está deshabilitado.")

    ocupado = (
        db.query(models.Cita.id_cita)
        .filter(
            models.Cita.id_box == cita.id_box,
            models.Cita.fecha_cita == cita.fecha_cita,
            models.Cita.hora_cita == hora_cita,
            models.Cita.id_estado_cita.notin_(ESTADOS_QUE_LIBERAN_HORA),
        )
        .first()
    )
    if ocupado:
        raise HTTPException(
            status_code=409,
            detail=f"El {box.nombre} ({box.codigo}) ya tiene una cita el {cita.fecha_cita:%d-%m-%Y} "
                   f"a las {hora_cita}. Elija otro box u otra hora.",
        )



# ── POST /citas/ ─────────────────────────────────────────────────────────────

@router.post("/", response_model=schemas.CitaResponse)
def crear_cita(cita: schemas.CitaCreate, db: Session = Depends(get_db)):
    """
    Crea una nueva cita.
    Valida horario de atención, que fecha/hora no estén en el pasado y
    disponibilidad de matrona, paciente y box.
    El índice único parcial en BD garantiza además que dos secretarias no puedan
    agendar el mismo bloque para la misma matrona al mismo tiempo.
    """
    hora_cita = _validar_horario(db, cita.hora_cita)
    _validar_no_en_pasado(cita.fecha_cita, hora_cita)
    _validar_profesional_disponible(db, cita, hora_cita)
    _validar_paciente_disponible(db, cita, hora_cita)
    if cita.id_box is not None:
        _validar_box(db, cita, hora_cita)

    nueva_cita = models.Cita(
        fecha_cita=cita.fecha_cita,
        hora_cita=hora_cita,
        paciente_id=cita.paciente_id,
        profesional_id=cita.profesional_id,
        id_estado_cita=cita.id_estado_cita,  # FIX: siempre es 1 si el frontend no lo envía
        id_box=cita.id_box,
    )
    db.add(nueva_cita)
    try:
        db.commit()
    except IntegrityError:
        db.rollback()
        raise HTTPException(
            status_code=409,
            detail=(
                f"La matrona ya tiene una cita agendada el {cita.fecha_cita:%d-%m-%Y} "
                f"a las {hora_cita}. Otro usuario acaba de tomar esta hora; elija otro bloque disponible."
            ),
        )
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
    current_user: UsuarioSistema = Depends(get_current_user),
):
    """
    Devuelve las citas con todos los datos relacionados via LEFT OUTER JOIN.
    La matrona recibe sólo las suyas; la secretaria, las de todos los profesionales.

    Modos de uso:
      GET /citas/              → citas de hoy
      GET /citas/?fecha=2026-10-12  → citas de esa fecha
      GET /citas/?todos=true   → toda la tabla (modo debug)

    FIX: se usa outerjoin + contains_eager en lugar del inner-join implícito
    de joinedload, evitando que citas sin estado desaparezcan del resultado.
    """
    query = _query_con_relaciones(db)

    if not todos:
        # Garantizar que fecha_consulta sea una instancia nativa de datetime.date,
        # coincidiendo exactamente con Column(Date) del modelo Cita y lo esperado por SQLAlchemy.
        if fecha is None:
            fecha_consulta: date = date.today()
        elif isinstance(fecha, datetime):
            fecha_consulta = fecha.date()
        elif isinstance(fecha, date):
            fecha_consulta = fecha
        elif isinstance(fecha, str):
            try:
                fecha_consulta = date.fromisoformat(fecha.strip())
            except ValueError:
                raise HTTPException(
                    status_code=400,
                    detail="Formato de fecha inválido. Utilice el formato YYYY-MM-DD.",
                )
        else:
            fecha_consulta = date.today()

        query = query.filter(models.Cita.fecha_cita == fecha_consulta)

    restringido = profesional_restringido(current_user)
    if restringido is not None:
        query = query.filter(models.Cita.profesional_id == restringido)

    citas = query.order_by(models.Cita.hora_cita).all()
    return citas


# ── GET /citas/disponibilidad ────────────────────────────────────────────────

@router.get("/disponibilidad", response_model=schemas.DisponibilidadDiaResponse)
def obtener_disponibilidad(
    fecha: date = Query(..., description="Fecha a consultar (YYYY-MM-DD)"),
    profesional_id: int = Query(..., description="ID del profesional (matrona)"),
    db: Session = Depends(get_db),
):
    """
    Devuelve las horas ya ocupadas para la matrona en la fecha indicada y los
    boxes ocupados por bloque horario (entre todas las matronas), junto al
    horario de atención vigente del CESFAM.
    """
    filas = (
        db.query(models.Cita.hora_cita, models.Cita.profesional_id, models.Cita.id_box)
        .filter(
            models.Cita.fecha_cita == fecha,
            models.Cita.id_estado_cita.notin_(ESTADOS_QUE_LIBERAN_HORA),
        )
        .all()
    )

    horas_ocupadas_set: set[str] = set()
    boxes_por_hora: dict[str, set[int]] = {}
    for hora, prof_id, id_box in filas:
        hora_norm = (hora or "").strip()[:5]
        if not hora_norm:
            continue
        if prof_id == profesional_id:
            horas_ocupadas_set.add(hora_norm)
        if id_box is not None:
            boxes_por_hora.setdefault(hora_norm, set()).add(id_box)

    parametros = obtener_o_crear_parametros(db)
    return schemas.DisponibilidadDiaResponse(
        fecha=fecha,
        profesional_id=profesional_id,
        horas_ocupadas=sorted(horas_ocupadas_set),
        boxes_ocupados={h: sorted(ids) for h, ids in boxes_por_hora.items()},
        hora_inicio=parametros.hora_inicio,
        hora_termino=parametros.hora_termino,
        duracion_cita_minutos=parametros.duracion_cita_minutos,
    )


# ── GET /citas/{id_cita} ─────────────────────────────────────────────────────

@router.get("/{id_cita}", response_model=schemas.CitaResponse)
def obtener_cita(
    id_cita: int,
    db: Session = Depends(get_db),
    current_user: UsuarioSistema = Depends(get_current_user),
):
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
    exigir_cita_propia(cita, current_user)
    return cita


# ── PATCH / PUT /citas/{id_cita}/estado ────────────────────────────────────────

@router.patch("/{id_cita}/estado", response_model=schemas.CitaResponse)
@router.put("/{id_cita}/estado", response_model=schemas.CitaResponse)
@router.patch("/{id_cita}", response_model=schemas.CitaResponse)
@router.put("/{id_cita}", response_model=schemas.CitaResponse)
def actualizar_estado_cita(
    id_cita: int,
    body: schemas.ActualizarEstadoCita,
    db: Session = Depends(get_db),
    current_user: UsuarioSistema = Depends(get_current_user),
):
    """
    Actualiza el id_estado_cita de una cita médica existente.
    Acepta PATCH/PUT en /citas/{id}/estado y /citas/{id}.

    Body esperado (numérico estandarizado):
        { "nuevo_estado_id": 2 }
        o { "id_estado_cita": 2 }

    IDs oficiales del catálogo estado_cita en la BD real:
        1 → Agendada      (estado inicial al programar la cita)
        2 → Recepcionada  (Secretaria confirma llegada en sala de espera)
        3 → En consulta   (Matrona llama al paciente e inicia box)
        4 → Atendida      (Matrona finaliza la consulta médica)
        5 → No asiste     (Secretaria o sistema registra inasistencia/ausencia)
        6 → Anulada       (Cita cancelada/anulada)
    """
    # 1. Buscar la cita médica
    cita = db.query(models.Cita).filter(models.Cita.id_cita == id_cita).first()
    if not cita:
        raise HTTPException(status_code=404, detail=f"Cita {id_cita} no encontrada.")
    exigir_cita_propia(cita, current_user)  # una matrona no cambia citas de otra

    # 2. Validar que el nuevo estado existe en la tabla de catálogo de la BD
    estado_id = int(body.nuevo_estado_id)
    estado = (
        db.query(cat_models.EstadoCita)
        .filter(cat_models.EstadoCita.id_estado_cita == estado_id)
        .first()
    )
    if not estado:
        raise HTTPException(
            status_code=422,
            detail=f"EstadoCita con id {estado_id} no existe en el catálogo de base de datos.",
        )

    # 3. Actualizar y persistir con commit y refresh garantizados
    try:
        cita.id_estado_cita = estado_id
        db.commit()
        db.refresh(cita)
    except IntegrityError:
        db.rollback()
        raise HTTPException(
            status_code=409,
            detail=(
                f"No se puede reactivar la cita porque la matrona ya tiene otra cita activa "
                f"el {cita.fecha_cita:%d-%m-%Y} a las {cita.hora_cita}."
            ),
        )
    except Exception as exc:
        db.rollback()
        raise HTTPException(
            status_code=500,
            detail=f"Error al persistir el estado de la cita en la base de datos: {str(exc)}",
        )

    # 4. Retornar la cita completa con sus relaciones cargadas via outerjoin
    cita_actualizada = (
        _query_con_relaciones(db)
        .filter(models.Cita.id_cita == id_cita)
        .first()
    )
    return cita_actualizada
"""
schemas/cita.py — Schemas Pydantic de Cita.

FIX:
  - CitaCreate sobreescribe id_estado_cita con default=1 ("Agendada").
    El frontend puede omitirlo y el estado quedará correctamente asignado.
  - CitaResponse incluye estado_cita y sector del paciente anidados.
  - ActualizarEstadoCita es el body del PATCH /citas/{id}/estado.
"""
from datetime import date
from pydantic import BaseModel, ConfigDict
from schemas.paciente    import PacienteResponse
from schemas.profesional import ProfesionalResponse


# ── Schema auxiliar inline para EstadoCita ────────────────────────────────────

class EstadoCitaInline(BaseModel):
    id_estado_cita: int
    nombre:         str
    model_config = ConfigDict(from_attributes=True)


# ── Schemas de Cita ───────────────────────────────────────────────────────────

class CitaBase(BaseModel):
    """Campos compartidos entre Create y Response."""
    fecha_cita:     date
    hora_cita:      str
    paciente_id:    int
    profesional_id: int
    id_estado_cita: int | None = None


class CitaCreate(CitaBase):
    """
    Schema para crear una nueva cita.

    FIX: id_estado_cita tiene default=1 ("Agendada") a nivel de Pydantic.
    Si el frontend no lo envía, la cita se creará siempre como Agendada.
    """
    id_estado_cita: int = 1  # ← default explícito, sobreescribe el None de CitaBase


class CitaResponse(CitaBase):
    """
    Schema de respuesta enriquecido con relaciones anidadas.
    Permite al frontend construir la tabla sin peticiones adicionales.
    """
    id_cita:     int
    paciente:    PacienteResponse    | None = None
    profesional: ProfesionalResponse | None = None
    estado_cita: EstadoCitaInline    | None = None

    model_config = ConfigDict(from_attributes=True)


# ── Schema para PATCH /citas/{id_cita}/estado ─────────────────────────────────

class ActualizarEstadoCita(BaseModel):
    """Body esperado por el endpoint PATCH para cambiar el estado de una cita."""
    nuevo_estado_id: int
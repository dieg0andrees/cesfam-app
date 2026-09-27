"""
schemas/cita.py — Schemas Pydantic de Cita actualizados.

Cambios:
  - Agrega id_estado_cita (FK al catálogo EstadoCita)
  - Migra de class Config a model_config = ConfigDict(...)
  - Mantiene retrocompatibilidad (id_estado_cita es opcional)
"""
from datetime import date
from pydantic import BaseModel, ConfigDict
from schemas.paciente   import PacienteResponse
from schemas.profesional import ProfesionalResponse


class CitaBase(BaseModel):
    fecha_cita:     date
    hora_cita:      str
    paciente_id:    int
    profesional_id: int
    id_estado_cita: int | None = None  # Nuevo: FK al catálogo EstadoCita


class CitaCreate(CitaBase):
    """Schema para crear una nueva cita."""
    pass


class CitaResponse(CitaBase):
    """Schema de respuesta: incluye ID y relaciones anidadas."""
    id_cita:     int
    paciente:    PacienteResponse  | None = None
    profesional: ProfesionalResponse | None = None

    model_config = ConfigDict(from_attributes=True)
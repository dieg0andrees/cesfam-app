"""
schemas/profesional.py — Schemas Pydantic de Profesional y Especialidad.

Cambios:
  - Migra de class Config a model_config = ConfigDict(...)
  - Mantiene todos los campos y relaciones originales
"""
from pydantic import BaseModel, ConfigDict


# ── Especialidad ──────────────────────────────────────────────────────────────

class EspecialidadBase(BaseModel):
    nombre: str


class EspecialidadCreate(EspecialidadBase):
    pass


class EspecialidadResponse(EspecialidadBase):
    id_especialidad: int

    model_config = ConfigDict(from_attributes=True)


# ── Profesional ───────────────────────────────────────────────────────────────

class ProfesionalBase(BaseModel):
    rut:            str
    nombres:        str
    apellidos:      str
    especialidad_id: int | None = None  # Nullable para compatibilidad


class ProfesionalCreate(ProfesionalBase):
    pass


class ProfesionalResponse(ProfesionalBase):
    id_profesional: int
    especialidad:   EspecialidadResponse | None = None

    model_config = ConfigDict(from_attributes=True)

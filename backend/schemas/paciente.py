"""
schemas/paciente.py — Schemas Pydantic de Paciente actualizados.

Cambios:
  - Agrega campos FK: id_sector, id_prevision, id_estado_civil, id_comuna
  - Agrega campos: direccion
  - Migra de class Config a model_config = ConfigDict(...)
  - Mantiene retrocompatibilidad (todos los campos FK son opcionales)
"""
from datetime import date, datetime
from pydantic import BaseModel, ConfigDict


class PacienteBase(BaseModel):
    rut:              str
    nombres:          str
    apellidos:        str
    fecha_nacimiento: date
    telefono:         str | None = None
    email:            str | None = None
    direccion:        str | None = None

    # FK a catálogos (opcionales para mantener compatibilidad con registros existentes)
    id_sector:       int | None = None
    id_prevision:    int | None = None
    id_estado_civil: int | None = None
    id_comuna:       int | None = None


class PacienteCreate(PacienteBase):
    """Schema para crear un nuevo paciente."""
    pass


class PacienteResponse(PacienteBase):
    """Schema de respuesta: incluye ID generado y timestamp de ingreso."""
    id_paciente:            int
    fecha_ingreso_programa: datetime | None = None

    model_config = ConfigDict(from_attributes=True)

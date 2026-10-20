"""
schemas/atencion.py — Schemas Pydantic de AtencionClinica actualizados.

Cambios:
  - Agrega campo sincronizado_nube (bool) en la respuesta
  - Mantiene todos los campos clínicos originales
"""
from datetime import datetime
from pydantic import BaseModel, ConfigDict


class AtencionBase(BaseModel):
    id_cita:               int
    motivo_consulta:       str | None = None
    anamnesis_actual:      str | None = None
    diagnostico_principal: str
    derivaciones:          str | None = None
    ordenes_examen:        str | None = None
    receta_medica:         str | None = None  # Campo legacy (texto libre)

    model_config = ConfigDict(from_attributes=True, extra="ignore")


class AtencionCreate(AtencionBase):
    """Schema para crear una nueva atención clínica."""
    pass


class AtencionResponse(AtencionBase):
    """Schema de respuesta: incluye ID, timestamps y estado de sincronización."""
    id_atencion:       int
    sincronizado_nube: bool          = False
    fecha_registro:    datetime | None = None

    model_config = ConfigDict(from_attributes=True, extra="ignore")


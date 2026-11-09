"""
schemas/examen.py — Schemas Pydantic de tipos de examen (lectura clínica) y órdenes de exámenes.
"""
from datetime import datetime

from pydantic import BaseModel, ConfigDict, Field, field_validator


class TipoExamenClinicoResponse(BaseModel):
    """Tipo de examen activo, tal como lo ve la matrona al solicitar exámenes."""
    id_tipo_examen: int
    nombre:         str
    categoria:      str
    descripcion:    str | None = None
    model_config = ConfigDict(from_attributes=True)


class OrdenExamenDetalleCreate(BaseModel):
    id_tipo_examen: int
    indicaciones:   str | None = Field(default=None, max_length=255)


class OrdenExamenCreate(BaseModel):
    id_atencion:   int
    observaciones: str | None = None
    detalles:      list[OrdenExamenDetalleCreate] = Field(min_length=1)

    @field_validator("detalles")
    @classmethod
    def _sin_repetidos(cls, detalles: list[OrdenExamenDetalleCreate]) -> list[OrdenExamenDetalleCreate]:
        ids = [d.id_tipo_examen for d in detalles]
        if len(ids) != len(set(ids)):
            raise ValueError("Un examen no puede repetirse en la misma orden.")
        return detalles


class OrdenExamenDetalleResponse(BaseModel):
    id_detalle:     int
    id_tipo_examen: int
    indicaciones:   str | None = None
    tipo_examen:    TipoExamenClinicoResponse | None = None
    model_config = ConfigDict(from_attributes=True)


class OrdenExamenResponse(BaseModel):
    id_orden:      int
    id_atencion:   int
    fecha_emision: datetime | None = None
    observaciones: str | None = None
    detalles:      list[OrdenExamenDetalleResponse] = []
    model_config = ConfigDict(from_attributes=True)

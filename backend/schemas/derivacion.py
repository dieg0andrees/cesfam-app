"""
schemas/derivacion.py — Schemas Pydantic de destinos de derivación (lectura clínica) y derivaciones.
"""
from datetime import datetime
from typing import Annotated, Literal

from pydantic import BaseModel, ConfigDict, Field, StringConstraints, field_validator


class DestinoDerivacionClinicoResponse(BaseModel):
    """Destino activo, tal como lo ve la matrona al derivar."""
    id_destino: int
    nombre:     str
    tipo:       str
    model_config = ConfigDict(from_attributes=True)


class DerivacionCreate(BaseModel):
    id_destino: int
    prioridad:  Literal["normal", "urgente"] = "normal"
    # Obligatorio: por qué se deriva a la paciente (lo lee quien la recibe).
    motivo:     Annotated[str, StringConstraints(strip_whitespace=True, min_length=1, max_length=255)]


class DerivacionesAtencionCreate(BaseModel):
    """Todas las derivaciones de una atención, en una sola petición."""
    id_atencion:  int
    derivaciones: list[DerivacionCreate] = Field(min_length=1)

    @field_validator("derivaciones")
    @classmethod
    def _sin_destinos_repetidos(cls, derivaciones: list[DerivacionCreate]) -> list[DerivacionCreate]:
        ids = [d.id_destino for d in derivaciones]
        if len(ids) != len(set(ids)):
            raise ValueError("Un destino no puede repetirse en la misma atención.")
        return derivaciones


class DerivacionResponse(BaseModel):
    id_derivacion:  int
    id_atencion:    int
    id_destino:     int
    prioridad:      str
    motivo:         str
    fecha_registro: datetime | None = None
    destino:        DestinoDerivacionClinicoResponse | None = None
    model_config = ConfigDict(from_attributes=True)

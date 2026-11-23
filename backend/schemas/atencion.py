"""
schemas/atencion.py — Schemas Pydantic de AtencionClinica actualizados.

Cambios:
  - Agrega campo sincronizado_nube (bool) en la respuesta
  - Mantiene todos los campos clínicos originales
"""
from datetime import datetime
from typing import Annotated

from pydantic import BaseModel, ConfigDict, Field, StringConstraints, field_validator

from schemas.derivacion import DerivacionCreate
from schemas.fechas import FechaHoraUTC
from schemas.examen import OrdenExamenDetalleCreate
from schemas.receta import RecetaDetalleCreate


class AtencionBase(BaseModel):
    id_cita:               int
    motivo_consulta:       str | None = None
    anamnesis_actual:      str | None = None
    diagnostico_principal: str
    derivaciones:          str | None = None
    ordenes_examen:        str | None = None
    receta_medica:         str | None = None  # Campo legacy (texto libre): sólo fármacos
    indicaciones:          str | None = None  # Indicaciones de tratamiento y seguimiento

    model_config = ConfigDict(from_attributes=True, extra="ignore")


class AtencionCreate(AtencionBase):
    """Schema para crear una nueva atención clínica."""
    pass


class AtencionResponse(AtencionBase):
    """Schema de respuesta: incluye ID, timestamps y estado de sincronización."""
    id_atencion:       int
    sincronizado_nube: bool          = False
    fecha_registro:    FechaHoraUTC | None = None  # UTC: ver schemas/fechas.py
    uuid_cliente:      str | None      = None

    model_config = ConfigDict(from_attributes=True, extra="ignore")


# ── Atención completa (PWA offline-first) ─────────────────────────────────────
# Todo lo que la matrona registra al finalizar, en UNA petición y UNA transacción:
# sin conexión no se puede encadenar "crear atención → usar su id para la receta".

class RecetaCompleta(BaseModel):
    observaciones: str | None = None
    detalles:      list[RecetaDetalleCreate] = Field(min_length=1)


class OrdenExamenCompleta(BaseModel):
    observaciones: str | None = None
    detalles:      list[OrdenExamenDetalleCreate] = Field(min_length=1)

    @field_validator("detalles")
    @classmethod
    def _sin_repetidos(cls, detalles: list[OrdenExamenDetalleCreate]) -> list[OrdenExamenDetalleCreate]:
        ids = [d.id_tipo_examen for d in detalles]
        if len(ids) != len(set(ids)):
            raise ValueError("Un examen no puede repetirse en la misma orden.")
        return detalles


class AtencionCompletaCreate(AtencionBase):
    # Generado en el dispositivo; si se reenvía (reintento tras un corte) no se duplica.
    uuid_cliente:         Annotated[str, StringConstraints(pattern=r"^[0-9a-fA-F-]{36}$")]
    receta:               RecetaCompleta | None = None
    orden_examen:         OrdenExamenCompleta | None = None
    derivaciones_detalle: list[DerivacionCreate] = []
    marcar_atendida:      bool = True

    model_config = ConfigDict(extra="ignore")

    @field_validator("derivaciones_detalle")
    @classmethod
    def _sin_destinos_repetidos(cls, derivaciones: list[DerivacionCreate]) -> list[DerivacionCreate]:
        ids = [d.id_destino for d in derivaciones]
        if len(ids) != len(set(ids)):
            raise ValueError("Un destino no puede repetirse en la misma atención.")
        return derivaciones


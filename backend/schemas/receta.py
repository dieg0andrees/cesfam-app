"""
schemas/receta.py — Schemas Pydantic para el flujo de Receta Médica.

Incluye: Farmaco, Receta, RecetaDetalle.
"""
from datetime import datetime
from pydantic import BaseModel, ConfigDict


# ── Farmaco ───────────────────────────────────────────────────────────────────

class FarmacoBase(BaseModel):
    nombre:             str
    principio_activo:   str | None = None
    concentracion:      str | None = None
    forma_farmaceutica: str | None = None
    activo:             bool = True

class FarmacoCreate(FarmacoBase):
    pass

class FarmacoResponse(FarmacoBase):
    id_farmaco: int
    # Campos del mantenedor de Fármacos (portal admin), para mostrarlos al recetar.
    presentacion: str | None = None
    via:          str | None = None
    model_config = ConfigDict(from_attributes=True)


# ── RecetaDetalle ─────────────────────────────────────────────────────────────

class RecetaDetalleBase(BaseModel):
    id_farmaco:    int
    dosis:         str
    frecuencia:    str
    duracion:      str
    instrucciones: str | None = None

class RecetaDetalleCreate(RecetaDetalleBase):
    pass

class RecetaDetalleResponse(RecetaDetalleBase):
    id_detalle: int
    farmaco:    FarmacoResponse | None = None
    model_config = ConfigDict(from_attributes=True)


# ── Receta ────────────────────────────────────────────────────────────────────

class RecetaBase(BaseModel):
    id_atencion:   int
    observaciones: str | None = None

class RecetaCreate(RecetaBase):
    """
    Para crear una receta se envían los detalles en el mismo request.
    Esto permite crear la receta y sus líneas en una sola operación.
    """
    detalles: list[RecetaDetalleCreate] = []

class RecetaResponse(RecetaBase):
    id_receta:     int
    fecha_emision: datetime | None = None
    detalles:      list[RecetaDetalleResponse] = []
    model_config = ConfigDict(from_attributes=True)

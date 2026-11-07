"""
schemas/admin.py — Schemas Pydantic de los mantenedores del portal de administración.

Validan lo mismo que el formulario del frontend (src/utils/validators.js):
obligatorios, largos máximos y formatos. Los textos se guardan sin espacios
en los extremos y las descripciones vacías se guardan como NULL.
"""
from typing import Annotated, Optional

from pydantic import BaseModel, ConfigDict, StringConstraints, field_validator

# ── Tipos reutilizables ───────────────────────────────────────────────────────

Nombre50 = Annotated[str, StringConstraints(strip_whitespace=True, min_length=1, max_length=50)]
Texto255 = Annotated[str, StringConstraints(strip_whitespace=True, max_length=255)]
ColorHex = Annotated[str, StringConstraints(strip_whitespace=True, pattern=r"^#[0-9a-fA-F]{6}$")]


class CambioEstadoRequest(BaseModel):
    """Cuerpo de PATCH /{id}/estado: habilitar (true) o deshabilitar (false)."""
    activo: bool


# ── Estados de cita ───────────────────────────────────────────────────────────

class EstadoCitaAdminBase(BaseModel):
    nombre:      Nombre50
    descripcion: Optional[Texto255] = None
    color:       ColorHex

    @field_validator("descripcion")
    @classmethod
    def _vacio_a_none(cls, valor: Optional[str]) -> Optional[str]:
        return valor or None


class EstadoCitaAdminCreate(EstadoCitaAdminBase):
    activo: bool = True


class EstadoCitaAdminUpdate(EstadoCitaAdminBase):
    """El estado activo/inactivo se cambia sólo con PATCH /{id}/estado."""


class EstadoCitaAdminResponse(BaseModel):
    id_estado_cita: int
    nombre:         str
    descripcion:    Optional[str] = None
    color:          Optional[str] = None
    activo:         bool
    model_config = ConfigDict(from_attributes=True)

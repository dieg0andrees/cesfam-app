"""
schemas/plantilla.py — Schemas Pydantic de las plantillas personales de anamnesis.
"""
from typing import Annotated

from pydantic import BaseModel, ConfigDict, StringConstraints, field_validator


class PlantillaAnamnesisGuardar(BaseModel):
    """Crear o modificar una plantilla (mismos campos)."""
    nombre:    Annotated[str, StringConstraints(strip_whitespace=True, min_length=1, max_length=50)]
    # Sin strip_whitespace interno: se conservan los saltos de línea del texto.
    contenido: Annotated[str, StringConstraints(min_length=1, max_length=5000)]

    @field_validator("contenido")
    @classmethod
    def _sin_espacios_extremos(cls, valor: str) -> str:
        valor = valor.strip()
        if not valor:
            raise ValueError("El contenido de la plantilla es obligatorio.")
        return valor


class PlantillaAnamnesisResponse(BaseModel):
    id_plantilla: int
    nombre:       str
    contenido:    str
    model_config = ConfigDict(from_attributes=True)

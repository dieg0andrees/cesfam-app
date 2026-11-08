"""
schemas/admin.py — Schemas Pydantic de los mantenedores del portal de administración.

Validan lo mismo que el formulario del frontend (src/utils/validators.js):
obligatorios, largos máximos y formatos. Los textos se guardan sin espacios
en los extremos y las descripciones vacías se guardan como NULL.
"""
from datetime import datetime
from typing import Annotated, Optional

from pydantic import BaseModel, ConfigDict, StringConstraints, field_validator

from schemas.catalogos import RolUsuarioResponse
from schemas.usuario import ProfesionalVinculado

# ── Tipos reutilizables ───────────────────────────────────────────────────────

Nombre50 = Annotated[str, StringConstraints(strip_whitespace=True, min_length=1, max_length=50)]
NombrePersona = Annotated[str, StringConstraints(strip_whitespace=True, min_length=1, max_length=100)]
Email = Annotated[
    str,
    StringConstraints(strip_whitespace=True, to_lower=True, max_length=150, pattern=r"^[^\s@]+@[^\s@]+\.[^\s@]{2,}$"),
]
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


# ── Usuarios ──────────────────────────────────────────────────────────────────
# La contraseña NO pasa por la API: Cognito la genera y la envía por correo.

class UsuarioAdminUpdate(BaseModel):
    """El email no se modifica: es la identidad de la cuenta en Cognito."""
    nombres:        NombrePersona
    apellidos:      NombrePersona
    id_rol:         int
    id_profesional: Optional[int] = None   # ficha clínica vinculada (opcional)


class UsuarioAdminCreate(UsuarioAdminUpdate):
    email: Email


class UsuarioAdminResponse(BaseModel):
    id_usuario:  int
    email:       str
    nombres:     Optional[str] = None
    apellidos:   Optional[str] = None
    activo:      bool
    creado_en:   Optional[datetime] = None
    id_rol:      int
    rol:         RolUsuarioResponse
    profesional: Optional[ProfesionalVinculado] = None
    model_config = ConfigDict(from_attributes=True)


class OpcionesUsuarioResponse(BaseModel):
    """Datos para los selects del formulario de Usuarios."""
    roles:                     list[RolUsuarioResponse]
    profesionales_disponibles: list[ProfesionalVinculado]   # profesionales sin cuenta

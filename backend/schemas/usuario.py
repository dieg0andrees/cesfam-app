"""
schemas/usuario.py — Schemas Pydantic para la cuenta de acceso (UsuarioSistema).
"""
from datetime import datetime
from typing import Literal, Optional

from pydantic import BaseModel, ConfigDict, computed_field

from schemas.catalogos import RolUsuarioResponse


class PerfilClinicoResumen(BaseModel):
    """Resumen de la ficha clínica vinculada (Profesional o Paciente)."""
    rut:       str
    nombres:   str
    apellidos: str
    model_config = ConfigDict(from_attributes=True)


class ProfesionalVinculado(PerfilClinicoResumen):
    id_profesional:  int
    especialidad_id: Optional[int] = None


class PacienteVinculado(PerfilClinicoResumen):
    id_paciente: int


class UsuarioMeResponse(BaseModel):
    """Datos del usuario autenticado (GET /api/v1/me)."""
    id_usuario: int
    email:      str
    activo:     bool
    creado_en:  Optional[datetime] = None
    id_rol:     int
    rol:        RolUsuarioResponse

    profesional: Optional[ProfesionalVinculado] = None
    paciente:    Optional[PacienteVinculado] = None

    model_config = ConfigDict(from_attributes=True)

    @computed_field  # type: ignore[prop-decorator]
    @property
    def tipo_usuario(self) -> Literal["profesional", "paciente", "sistema"]:
        """Tipo de perfil clínico asociado a la cuenta."""
        if self.profesional is not None:
            return "profesional"
        if self.paciente is not None:
            return "paciente"
        return "sistema"

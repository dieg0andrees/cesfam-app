# schemas/__init__.py — Registro centralizado de todos los schemas Pydantic

from schemas.cita import CitaCreate, CitaResponse, CitaBase
from schemas.atencion import AtencionCreate, AtencionResponse, AtencionBase
from schemas.paciente import PacienteCreate, PacienteResponse, PacienteBase
from schemas.profesional import (
    EspecialidadCreate, EspecialidadResponse, EspecialidadBase,
    ProfesionalCreate, ProfesionalResponse, ProfesionalBase,
)
from schemas.catalogos import (
    RegionCreate, RegionResponse,
    ComunaCreate, ComunaResponse,
    SectorCreate, SectorResponse,
    PrevisionCreate, PrevisionResponse,
    EstadoCivilCreate, EstadoCivilResponse,
    EstadoCitaCreate, EstadoCitaResponse,
    RolUsuarioCreate, RolUsuarioResponse,
)
from schemas.receta import (
    FarmacoCreate, FarmacoResponse,
    RecetaCreate, RecetaResponse,
    RecetaDetalleCreate, RecetaDetalleResponse,
)
from schemas.usuario import UsuarioMeResponse

__all__ = [
    # Cita
    "CitaCreate", "CitaResponse", "CitaBase",
    # Atencion
    "AtencionCreate", "AtencionResponse", "AtencionBase",
    # Paciente
    "PacienteCreate", "PacienteResponse", "PacienteBase",
    # Profesional / Especialidad
    "EspecialidadCreate", "EspecialidadResponse", "EspecialidadBase",
    "ProfesionalCreate", "ProfesionalResponse", "ProfesionalBase",
    # Catálogos
    "RegionCreate", "RegionResponse",
    "ComunaCreate", "ComunaResponse",
    "SectorCreate", "SectorResponse",
    "PrevisionCreate", "PrevisionResponse",
    "EstadoCivilCreate", "EstadoCivilResponse",
    "EstadoCitaCreate", "EstadoCitaResponse",
    "RolUsuarioCreate", "RolUsuarioResponse",
    # Receta
    "FarmacoCreate", "FarmacoResponse",
    "RecetaCreate", "RecetaResponse",
    "RecetaDetalleCreate", "RecetaDetalleResponse",
    # Usuario
    "UsuarioMeResponse",
]

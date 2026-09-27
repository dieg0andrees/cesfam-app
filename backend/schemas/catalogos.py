"""
schemas/catalogos.py — Schemas Pydantic para las tablas de dominio.

Incluye: Sector, Prevision, EstadoCivil, EstadoCita, RolUsuario, Region, Comuna.
"""
from pydantic import BaseModel, ConfigDict


# ── Region ────────────────────────────────────────────────────────────────────

class RegionBase(BaseModel):
    nombre: str

class RegionCreate(RegionBase):
    pass

class RegionResponse(RegionBase):
    id_region: int
    model_config = ConfigDict(from_attributes=True)


# ── Comuna ────────────────────────────────────────────────────────────────────

class ComunaBase(BaseModel):
    nombre:    str
    id_region: int

class ComunaCreate(ComunaBase):
    pass

class ComunaResponse(ComunaBase):
    id_comuna: int
    model_config = ConfigDict(from_attributes=True)


# ── Sector ────────────────────────────────────────────────────────────────────

class SectorBase(BaseModel):
    nombre: str

class SectorCreate(SectorBase):
    pass

class SectorResponse(SectorBase):
    id_sector: int
    model_config = ConfigDict(from_attributes=True)


# ── Prevision ─────────────────────────────────────────────────────────────────

class PrevisionBase(BaseModel):
    nombre: str

class PrevisionCreate(PrevisionBase):
    pass

class PrevisionResponse(PrevisionBase):
    id_prevision: int
    model_config = ConfigDict(from_attributes=True)


# ── EstadoCivil ───────────────────────────────────────────────────────────────

class EstadoCivilBase(BaseModel):
    nombre: str

class EstadoCivilCreate(EstadoCivilBase):
    pass

class EstadoCivilResponse(EstadoCivilBase):
    id_estado_civil: int
    model_config = ConfigDict(from_attributes=True)


# ── EstadoCita ────────────────────────────────────────────────────────────────

class EstadoCitaBase(BaseModel):
    nombre: str

class EstadoCitaCreate(EstadoCitaBase):
    pass

class EstadoCitaResponse(EstadoCitaBase):
    id_estado_cita: int
    model_config = ConfigDict(from_attributes=True)


# ── RolUsuario ────────────────────────────────────────────────────────────────

class RolUsuarioBase(BaseModel):
    nombre: str

class RolUsuarioCreate(RolUsuarioBase):
    pass

class RolUsuarioResponse(RolUsuarioBase):
    id_rol: int
    model_config = ConfigDict(from_attributes=True)

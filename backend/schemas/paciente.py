"""
schemas/paciente.py — Schemas Pydantic de Paciente actualizados con Catálogos y Búsqueda.
"""
from datetime import date, datetime
from typing import Annotated
from pydantic import BaseModel, ConfigDict, StringConstraints

from schemas.fechas import FechaHoraUTC


# ── Schemas auxiliares inline de Catálogos (evita importación circular) ───────────

class SectorInline(BaseModel):
    id_sector: int
    nombre:    str
    model_config = ConfigDict(from_attributes=True)


class PrevisionInline(BaseModel):
    id_prevision: int
    nombre:       str
    model_config = ConfigDict(from_attributes=True)


class ComunaInline(BaseModel):
    id_comuna: int
    nombre:    str
    model_config = ConfigDict(from_attributes=True)


class EstadoCivilInline(BaseModel):
    id_estado_civil: int
    nombre:          str
    model_config = ConfigDict(from_attributes=True)


# ── Schemas de Paciente Base ───────────────────────────────────────────────────

class PacienteBase(BaseModel):
    rut:              str
    nombres:          str
    apellidos:        str
    fecha_nacimiento: date
    telefono:         str | None = None
    email:            str | None = None
    direccion:        str | None = None

    # FK a catálogos (opcionales para mantener compatibilidad con registros existentes)
    id_sector:       int | None = None
    id_prevision:    int | None = None
    id_estado_civil: int | None = None
    id_comuna:       int | None = None


class PacienteCreate(PacienteBase):
    """Schema para crear un nuevo paciente."""
    pass


class CuentaPortalPacienteInline(BaseModel):
    """Resumen de la cuenta de acceso al portal vinculada al paciente."""
    id_usuario: int
    email:      str
    activo:     bool
    model_config = ConfigDict(from_attributes=True)


class HabilitarPortalPacienteRequest(BaseModel):
    email: Annotated[
        str,
        StringConstraints(
            strip_whitespace=True,
            to_lower=True,
            max_length=150,
            pattern=r"^[^\s@]+@[^\s@]+\.[^\s@]{2,}$",
        ),
    ]


class CambiarEstadoPortalPacienteRequest(BaseModel):
    activo: bool


class PacienteResponse(PacienteBase):
    """Schema de respuesta completo: incluye ID generado, timestamp de ingreso y catálogos asociados."""
    id_paciente:            int
    id_usuario:             int | None = None
    fecha_ingreso_programa: datetime | None = None
    sector:                 SectorInline | None = None
    prevision:              PrevisionInline | None = None
    comuna:                 ComunaInline | None = None
    estado_civil:           EstadoCivilInline | None = None
    usuario:                CuentaPortalPacienteInline | None = None

    model_config = ConfigDict(from_attributes=True)


# ── Schemas de Búsqueda y Ficha Clínica ────────────────────────────────────────

class PacienteBusquedaResponse(PacienteResponse):
    """Schema para resultados de búsqueda de pacientes con datos de última atención."""
    ultima_atencion:  FechaHoraUTC | date | str | None = None  # UTC: ver schemas/fechas.py
    total_atenciones: int = 0
    estado_ficha:     str = "Activa"

    model_config = ConfigDict(from_attributes=True)


class HistorialAtencionResponse(BaseModel):
    """Schema para cada registro clínico del historial médico de un paciente."""
    id_atencion:              int
    id_cita:                  int
    fecha_atencion:           FechaHoraUTC | date | str | None = None  # UTC: ver schemas/fechas.py
    hora_cita:                str | None = None
    motivo_consulta:          str | None = None
    anamnesis_actual:         str | None = None
    diagnostico_principal:    str | None = None
    derivaciones:             str | None = None
    ordenes_examen:           str | None = None
    receta_medica:            str | None = None
    indicaciones:             str | None = None
    profesional_nombre:       str | None = None
    profesional_especialidad: str | None = None
    estado_cita:              str | None = None

    model_config = ConfigDict(from_attributes=True)

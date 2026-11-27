"""
schemas/portal_paciente.py — Schemas Pydantic del Portal del Paciente (/mi-salud).

Criterios clínicos y de privacidad:
  - Las consultas del paciente NO exponen `anamnesis_actual` (notas internas).
  - Las indicaciones clínicas se entregan separadas de `receta_medica`.
  - La actualización de perfil sólo permite datos de contacto/domicilio editables.
"""
import re
from datetime import date, datetime
from typing import Annotated, Optional

from pydantic import BaseModel, ConfigDict, StringConstraints, field_validator

from schemas.fechas import FechaHoraUTC
from schemas.paciente import (
    ComunaInline,
    EstadoCivilInline,
    PrevisionInline,
    SectorInline,
)


# ── Perfil y edición de datos personales ──────────────────────────────────────

class RegionInline(BaseModel):
    id_region: int
    nombre:    str
    model_config = ConfigDict(from_attributes=True)


class ComunaConRegionInline(BaseModel):
    id_comuna: int
    nombre:    str
    id_region: int
    region:    Optional[RegionInline] = None
    model_config = ConfigDict(from_attributes=True)


class PerfilPacienteResponse(BaseModel):
    id_paciente:            int
    rut:                    str
    nombres:                str
    apellidos:              str
    fecha_nacimiento:       date
    telefono:               Optional[str] = None
    email:                  Optional[str] = None
    direccion:              Optional[str] = None
    fecha_ingreso_programa: Optional[datetime] = None

    id_sector:       Optional[int] = None
    id_prevision:    Optional[int] = None
    id_estado_civil: Optional[int] = None
    id_comuna:       Optional[int] = None

    sector:       Optional[SectorInline] = None
    prevision:    Optional[PrevisionInline] = None
    comuna:       Optional[ComunaConRegionInline] = None
    estado_civil: Optional[EstadoCivilInline] = None

    model_config = ConfigDict(from_attributes=True)


class CatalogosPerfilPacienteResponse(BaseModel):
    comunas:         list[ComunaConRegionInline]
    estados_civiles: list[EstadoCivilInline]


class PerfilPacienteUpdate(BaseModel):
    """Sólo campos de contacto y residencia que el paciente puede actualizar."""
    telefono:        Optional[Annotated[str, StringConstraints(strip_whitespace=True, max_length=20)]] = None
    direccion:       Optional[Annotated[str, StringConstraints(strip_whitespace=True, max_length=255)]] = None
    id_comuna:       Optional[int] = None
    id_estado_civil: Optional[int] = None

    @field_validator("telefono")
    @classmethod
    def _validar_telefono(cls, valor: Optional[str]) -> Optional[str]:
        if not valor:
            return None
        limpio = re.sub(r"[\s\-()]", "", valor)
        if not re.match(r"^(\+?56)?\d{8,9}$", limpio):
            raise ValueError("Ingrese un teléfono válido (ej: +56 9 1234 5678).")
        return valor

    @field_validator("direccion")
    @classmethod
    def _vacio_a_none(cls, valor: Optional[str]) -> Optional[str]:
        return valor or None


# ── Citas del paciente ────────────────────────────────────────────────────────

class EstadoCitaPaciente(BaseModel):
    id_estado_cita: int
    nombre:         str
    color:          Optional[str] = None
    model_config = ConfigDict(from_attributes=True)


class ProfesionalResumenPaciente(BaseModel):
    id_profesional: int
    rut:            Optional[str] = None
    nombres:        str
    apellidos:      str
    especialidad:   Optional[str] = None


class BoxResumenPaciente(BaseModel):
    id_box:    int
    codigo:    str
    nombre:    str
    ubicacion: Optional[str] = None
    model_config = ConfigDict(from_attributes=True)


class CitaPacienteResponse(BaseModel):
    id_cita:        int
    fecha_cita:     date
    hora_cita:      str
    id_estado_cita: int
    estado_cita:    Optional[EstadoCitaPaciente] = None
    profesional:    Optional[ProfesionalResumenPaciente] = None
    box:            Optional[BoxResumenPaciente] = None
    tiene_atencion: bool = False
    puede_anular:   bool = False


class CitasPacienteListadoResponse(BaseModel):
    proximas:   list[CitaPacienteResponse]
    anteriores: list[CitaPacienteResponse]


# ── Consultas, Recetas, Órdenes y Derivaciones (SIN anamnesis_actual) ─────────

class RecetaDetallePaciente(BaseModel):
    id_detalle:    int
    id_farmaco:    int
    nombre:        str
    presentacion:  Optional[str] = None
    dosis:         str
    frecuencia:    str
    duracion:      str
    instrucciones: Optional[str] = None


class RecetaPaciente(BaseModel):
    id_receta:     int
    fecha_emision: Optional[FechaHoraUTC] = None
    observaciones: Optional[str] = None
    detalles:      list[RecetaDetallePaciente] = []


class OrdenExamenDetallePaciente(BaseModel):
    id_detalle:     int
    id_tipo_examen: int
    nombre:         str
    categoria:      Optional[str] = None
    indicaciones:   Optional[str] = None


class OrdenExamenPaciente(BaseModel):
    id_orden:      int
    fecha_emision: Optional[FechaHoraUTC] = None
    observaciones: Optional[str] = None
    detalles:      list[OrdenExamenDetallePaciente] = []


class DerivacionPaciente(BaseModel):
    id_derivacion:  int
    id_destino:     int
    destino_nombre: str
    destino_tipo:   Optional[str] = None
    prioridad:      str
    motivo:         str
    fecha_registro: Optional[FechaHoraUTC] = None


class ConsultaPacienteResponse(BaseModel):
    """
    Atención clínica visible para el paciente.
    Omite intencionalmente `anamnesis_actual` (notas clínicas internas).
    Mantiene `indicaciones` separadas de `receta_medica`.
    """
    id_atencion:               int
    id_cita:                   int
    fecha_cita:                Optional[date] = None
    hora_cita:                 Optional[str] = None
    fecha_atencion:            Optional[FechaHoraUTC | date | str] = None
    estado_cita:               str = "Atendida"
    profesional:               Optional[ProfesionalResumenPaciente] = None
    box:                       Optional[BoxResumenPaciente] = None

    motivo_consulta:           Optional[str] = None
    diagnostico_principal:     Optional[str] = None
    indicaciones:              Optional[str] = None

    receta_medica:             Optional[str] = None
    receta:                    Optional[RecetaPaciente] = None

    ordenes_examen:            Optional[str] = None
    orden_examen:              Optional[OrdenExamenPaciente] = None

    derivaciones_texto:        Optional[str] = None
    derivaciones:              list[DerivacionPaciente] = []


# ── Resumen para el Home del paciente ─────────────────────────────────────────

class ResumenPortalPacienteResponse(BaseModel):
    proxima_cita:               Optional[CitaPacienteResponse] = None
    citas_futuras_count:        int = 0
    consultas_realizadas_count: int = 0
    recetas_count:              int = 0
    ordenes_count:              int = 0
    derivaciones_count:         int = 0

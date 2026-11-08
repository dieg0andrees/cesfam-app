"""
schemas/admin.py — Schemas Pydantic de los mantenedores del portal de administración.

Validan lo mismo que el formulario del frontend (src/utils/validators.js):
obligatorios, largos máximos y formatos. Los textos se guardan sin espacios
en los extremos y las descripciones vacías se guardan como NULL.
"""
import re
from datetime import datetime
from typing import Annotated, Literal, Optional

from pydantic import (
    BaseModel,
    ConfigDict,
    Field,
    StringConstraints,
    computed_field,
    field_validator,
    model_validator,
)

from dependencies import ROL_ADMINISTRADOR, ROL_MATRONA, ROL_SECRETARIA
from rut import es_rut_valido, formatear_rut
from schemas.catalogos import RolUsuarioResponse
from schemas.usuario import ProfesionalVinculado

# Roles referenciados por require_roles(): renombrarlos o deshabilitarlos rompería los permisos.
ROLES_SISTEMA = {r.casefold() for r in (ROL_ADMINISTRADOR, ROL_MATRONA, ROL_SECRETARIA)}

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


# ── Especialidades ────────────────────────────────────────────────────────────

class EspecialidadAdminBase(BaseModel):
    nombre:      Nombre50
    descripcion: Optional[Texto255] = None

    @field_validator("descripcion")
    @classmethod
    def _vacio_a_none(cls, valor: Optional[str]) -> Optional[str]:
        return valor or None


class EspecialidadAdminCreate(EspecialidadAdminBase):
    activo: bool = True


class EspecialidadAdminUpdate(EspecialidadAdminBase):
    """El estado activo/inactivo se cambia sólo con PATCH /{id}/estado."""


class EspecialidadAdminResponse(BaseModel):
    id_especialidad: int
    nombre:          str
    descripcion:     Optional[str] = None
    activo:          bool
    model_config = ConfigDict(from_attributes=True)


# ── Profesionales ─────────────────────────────────────────────────────────────

class ProfesionalAdminUpdate(BaseModel):
    """El RUT no se modifica: identifica a la persona y a su cuenta de usuario."""
    nombres:         NombrePersona
    apellidos:       NombrePersona
    especialidad_id: int


class ProfesionalAdminCreate(ProfesionalAdminUpdate):
    rut:    Annotated[str, StringConstraints(strip_whitespace=True, min_length=1, max_length=12)]
    activo: bool = True

    @field_validator("rut")
    @classmethod
    def _rut_valido(cls, valor: str) -> str:
        if not es_rut_valido(valor):
            raise ValueError("RUT inválido: revise el formato y el dígito verificador.")
        return formatear_rut(valor)


class ProfesionalAdminResponse(BaseModel):
    id_profesional:  int
    rut:             str
    nombres:         str
    apellidos:       str
    especialidad_id: Optional[int] = None
    activo:          bool
    id_usuario:      Optional[int] = None   # cuenta de acceso vinculada (si tiene)
    model_config = ConfigDict(from_attributes=True)


# ── Tipos compartidos por los mantenedores restantes ─────────────────────────

Codigo15 = Annotated[
    str,
    StringConstraints(strip_whitespace=True, to_upper=True, min_length=1, max_length=15, pattern=r"^[A-Za-z0-9-]+$"),
]


class _DescripcionOpcional(BaseModel):
    """Convierte la descripción vacía en NULL."""

    @field_validator("descripcion", check_fields=False)
    @classmethod
    def _vacio_a_none(cls, valor: Optional[str]) -> Optional[str]:
        return valor or None


# ── Roles ─────────────────────────────────────────────────────────────────────

class RolAdminBase(_DescripcionOpcional):
    nombre:      Nombre50
    descripcion: Optional[Texto255] = None


class RolAdminCreate(RolAdminBase):
    activo: bool = True


class RolAdminUpdate(RolAdminBase):
    """El estado activo/inactivo se cambia sólo con PATCH /{id}/estado."""


class RolAdminResponse(BaseModel):
    id_rol:      int
    nombre:      str
    descripcion: Optional[str] = None
    activo:      bool
    model_config = ConfigDict(from_attributes=True)

    @computed_field  # type: ignore[prop-decorator]
    @property
    def es_sistema(self) -> bool:
        """Roles que usan los permisos del backend: no se renombran ni se deshabilitan."""
        return self.nombre.strip().casefold() in ROLES_SISTEMA


# ── Fármacos ──────────────────────────────────────────────────────────────────
# Las claves deben coincidir con src/services/admin/farmacosService.js.

CategoriaFarmaco = Literal[
    "suplementos_gestacionales", "analgesicos", "inmunizaciones", "metabolico",
    "endocrinologia", "antibioticos", "anticonceptivos",
]
ViaAdministracion = Literal["oral", "intramuscular", "subcutanea", "topica_vaginal", "endovenosa"]


class FarmacoAdminBase(BaseModel):
    codigo_interno: Codigo15
    codigo_minsal:  Codigo15
    nombre:         Annotated[str, StringConstraints(strip_whitespace=True, min_length=1, max_length=200)]
    categoria:      CategoriaFarmaco
    via:            ViaAdministracion
    presentacion:   Annotated[str, StringConstraints(strip_whitespace=True, min_length=1, max_length=100)]


class FarmacoAdminCreate(FarmacoAdminBase):
    activo: bool = True


class FarmacoAdminUpdate(FarmacoAdminBase):
    """El estado activo/inactivo se cambia sólo con PATCH /{id}/estado."""


class FarmacoAdminResponse(BaseModel):
    id_farmaco:     int
    codigo_interno: Optional[str] = None
    codigo_minsal:  Optional[str] = None
    nombre:         str
    categoria:      Optional[str] = None
    via:            Optional[str] = None
    presentacion:   Optional[str] = None
    activo:         bool
    model_config = ConfigDict(from_attributes=True)


# ── Tipos de examen ───────────────────────────────────────────────────────────

class TipoExamenAdminBase(_DescripcionOpcional):
    nombre:      Nombre50
    categoria:   Literal["laboratorio", "imagenologia", "otro"]
    descripcion: Optional[Texto255] = None


class TipoExamenAdminCreate(TipoExamenAdminBase):
    activo: bool = True


class TipoExamenAdminUpdate(TipoExamenAdminBase):
    """El estado activo/inactivo se cambia sólo con PATCH /{id}/estado."""


class TipoExamenAdminResponse(BaseModel):
    id_tipo_examen: int
    nombre:         str
    categoria:      str
    descripcion:    Optional[str] = None
    activo:         bool
    model_config = ConfigDict(from_attributes=True)


# ── Box de atención ───────────────────────────────────────────────────────────

class BoxAdminBase(BaseModel):
    codigo:    Codigo15
    nombre:    Nombre50
    ubicacion: Annotated[str, StringConstraints(strip_whitespace=True, min_length=1, max_length=100)]


class BoxAdminCreate(BoxAdminBase):
    activo: bool = True


class BoxAdminUpdate(BoxAdminBase):
    """El estado activo/inactivo se cambia sólo con PATCH /{id}/estado."""


class BoxAdminResponse(BaseModel):
    id_box:    int
    codigo:    str
    nombre:    str
    ubicacion: str
    activo:    bool
    model_config = ConfigDict(from_attributes=True)


# ── Plantillas de anamnesis ───────────────────────────────────────────────────

class PlantillaAdminBase(BaseModel):
    nombre:        Nombre50
    tipo_atencion: Literal[
        "control_prenatal", "control_puerperio", "control_ginecologico", "regulacion_fertilidad", "otro",
    ]
    # Sin strip_whitespace interno: se conservan los saltos de línea del texto.
    contenido:     Annotated[str, StringConstraints(min_length=1, max_length=5000)]

    @field_validator("contenido")
    @classmethod
    def _sin_espacios_extremos(cls, valor: str) -> str:
        valor = valor.strip()
        if not valor:
            raise ValueError("El contenido es obligatorio.")
        return valor


class PlantillaAdminCreate(PlantillaAdminBase):
    activo: bool = True


class PlantillaAdminUpdate(PlantillaAdminBase):
    """El estado activo/inactivo se cambia sólo con PATCH /{id}/estado."""


class PlantillaAdminResponse(BaseModel):
    id_plantilla:  int
    nombre:        str
    tipo_atencion: str
    contenido:     str
    activo:        bool
    model_config = ConfigDict(from_attributes=True)


# ── Parámetros del CESFAM (registro único) ────────────────────────────────────

HoraHHMM = Annotated[str, StringConstraints(pattern=r"^([01]\d|2[0-3]):[0-5]\d$")]


class ParametrosCesfamUpdate(BaseModel):
    nombre_cesfam:         Annotated[str, StringConstraints(strip_whitespace=True, min_length=1, max_length=100)]
    direccion:             Annotated[str, StringConstraints(strip_whitespace=True, min_length=1, max_length=255)]
    telefono:              Annotated[str, StringConstraints(strip_whitespace=True, min_length=1, max_length=20)]
    correo_contacto:       Email
    hora_inicio:           HoraHHMM
    hora_termino:          HoraHHMM
    duracion_cita_minutos: Annotated[int, Field(ge=5, le=120)]

    @field_validator("telefono")
    @classmethod
    def _telefono_chileno(cls, valor: str) -> str:
        if not re.match(r"^(\+?56)?\d{9}$", re.sub(r"[\s\-()]", "", valor)):
            raise ValueError("Ingrese un teléfono válido de 9 dígitos. Ej: +56 2 2345 6789")
        return valor

    @model_validator(mode="after")
    def _horario_coherente(self) -> "ParametrosCesfamUpdate":
        if self.hora_termino <= self.hora_inicio:
            raise ValueError("La hora de término debe ser posterior a la hora de inicio.")
        hi, mi = map(int, self.hora_inicio.split(":"))
        ht, mt = map(int, self.hora_termino.split(":"))
        if self.duracion_cita_minutos > (ht * 60 + mt) - (hi * 60 + mi):
            raise ValueError("La duración de la cita no puede superar el horario de atención.")
        return self


class ParametrosCesfamResponse(BaseModel):
    nombre_cesfam:         str
    direccion:             str
    telefono:              str
    correo_contacto:       str
    hora_inicio:           str
    hora_termino:          str
    duracion_cita_minutos: int
    model_config = ConfigDict(from_attributes=True)

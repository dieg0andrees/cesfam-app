# models/__init__.py
# Exporta todos los modelos SQLAlchemy para que Base.metadata los registre
# al ejecutar Base.metadata.create_all(bind=engine) en main.py.
#
# ORDEN DE IMPORTACIÓN IMPORTANTE:
#   1. Base (database)
#   2. Catálogos (sin dependencias)
#   3. Entidades que dependen de catálogos (Profesional, Paciente)
#   4. Entidades transaccionales (Cita, AtencionClinica)
#   5. Flujo de recetas
#   6. Usuario (depende de RolUsuario; Profesional y Paciente apuntan a él vía id_usuario)

from database import Base

# ── 1. Catálogos / Tablas de dominio ──────────────────────────────────────────
from models.catalogos import (
    Region,
    Comuna,
    Sector,
    Prevision,
    EstadoCivil,
    EstadoCita,
    RolUsuario,
)

# ── 2. Entidades base ─────────────────────────────────────────────────────────
from models.especialidad import Especialidad
from models.profesional  import Profesional
from models.paciente     import Paciente

# ── 3. Entidades transaccionales ──────────────────────────────────────────────
from models.cita           import Cita
from models.atencion_clinica import AtencionClinica

# ── 4. Flujo de Receta ────────────────────────────────────────────────────────
from models.receta import Farmaco, Receta, RecetaDetalle

# ── 5. Usuario del sistema ────────────────────────────────────────────────────
from models.usuario import UsuarioSistema

# ── 6. Mantenedores del portal de administración ──────────────────────────────
from models.admin_catalogos import TipoExamen, BoxAtencion, PlantillaAnamnesis, ParametrosCesfam

# ── 7. Órdenes de exámenes de la consulta clínica ─────────────────────────────
from models.orden_examen import OrdenExamen, OrdenExamenDetalle

# ── 8. Derivaciones de la consulta clínica ────────────────────────────────────
from models.derivacion import DestinoDerivacion, Derivacion


__all__ = [
    "Base",
    # Catálogos
    "Region", "Comuna", "Sector", "Prevision",
    "EstadoCivil", "EstadoCita", "RolUsuario",
    # Entidades base
    "Especialidad", "Profesional", "Paciente",
    # Transaccionales
    "Cita", "AtencionClinica",
    # Receta
    "Farmaco", "Receta", "RecetaDetalle",
    # Usuario
    "UsuarioSistema",
    # Mantenedores de administración
    "TipoExamen", "BoxAtencion", "PlantillaAnamnesis", "ParametrosCesfam",
    # Órdenes de exámenes
    "OrdenExamen", "OrdenExamenDetalle",
    # Derivaciones
    "DestinoDerivacion", "Derivacion",
]

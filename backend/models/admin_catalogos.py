"""
models/admin_catalogos.py — Tablas nuevas de los mantenedores del portal de administración.

create_all() las genera al iniciar la API (o al ejecutar la migración 002),
sin afectar las tablas existentes. TipoExamen y BoxAtencion usan baja lógica
(`activo`); ParametrosCesfam es un registro único de configuración, y
PlantillaAnamnesis pertenece a cada matrona (se elimina en forma definitiva).
"""
from sqlalchemy import Boolean, Column, ForeignKey, Integer, String, Text, true

from database import Base


class TipoExamen(Base):
    """Catálogo de exámenes que se pueden solicitar (R15)."""
    __tablename__ = "tipo_examen"

    id_tipo_examen = Column(Integer, primary_key=True, index=True)
    nombre         = Column(String(50), unique=True, nullable=False)
    categoria      = Column(String(20), nullable=False)   # laboratorio | imagenologia | otro
    descripcion    = Column(String(255), nullable=True)
    activo         = Column(Boolean, nullable=False, default=True, server_default=true())


class BoxAtencion(Base):
    """Boxes y salas donde se realizan las atenciones (R16)."""
    __tablename__ = "box_atencion"

    id_box    = Column(Integer, primary_key=True, index=True)
    codigo    = Column(String(15), unique=True, nullable=False)   # Ej: BOX-01
    nombre    = Column(String(50), unique=True, nullable=False)
    ubicacion = Column(String(100), nullable=False)               # Ej: Sector Azul - Piso 1
    activo    = Column(Boolean, nullable=False, default=True, server_default=true())


class PlantillaAnamnesis(Base):
    """
    Plantillas PERSONALES de anamnesis (R11): cada matrona crea, edita y elimina
    las suyas desde la consulta clínica (routers/plantillas_anamnesis.py).
    El nombre es único por matrona, no en todo el sistema. Se eliminan en forma
    definitiva: las anamnesis ya registradas guardan el texto, no la plantilla.
    """
    __tablename__ = "plantilla_anamnesis"

    id_plantilla  = Column(Integer, primary_key=True, index=True)
    id_usuario    = Column(Integer, ForeignKey("usuario_sistema.id_usuario"), nullable=True, index=True)
    nombre        = Column(String(50), nullable=False)
    tipo_atencion = Column(String(30), nullable=True)
    contenido     = Column(Text, nullable=False)


class ParametrosCesfam(Base):
    """
    Configuración general del CESFAM (R17). Registro único (id_parametros = 1):
    se crea con valores iniciales la primera vez que se consulta.
    """
    __tablename__ = "parametros_cesfam"

    id_parametros         = Column(Integer, primary_key=True)
    nombre_cesfam         = Column(String(100), nullable=False)
    direccion             = Column(String(255), nullable=False)
    telefono              = Column(String(20), nullable=False)
    correo_contacto       = Column(String(150), nullable=False)
    hora_inicio           = Column(String(5), nullable=False)    # "HH:MM"
    hora_termino          = Column(String(5), nullable=False)    # "HH:MM"
    duracion_cita_minutos = Column(Integer, nullable=False)

"""
models/catalogos.py — Tablas de dominio / catálogos del sistema.

Estas tablas almacenan valores fijos que se cargan una sola vez y
son referenciadas por las entidades principales mediante FK.
"""
from sqlalchemy import Boolean, Column, Integer, String, true
from sqlalchemy.orm import relationship
from database import Base


class Region(Base):
    """Tabla de Regiones de Chile."""
    __tablename__ = "region"

    id_region = Column(Integer, primary_key=True, index=True)
    nombre    = Column(String(100), unique=True, nullable=False)

    # Relación: una región tiene muchas comunas
    comunas = relationship("Comuna", back_populates="region")


class Comuna(Base):
    """Tabla de Comunas vinculadas a una Región."""
    __tablename__ = "comuna"

    id_comuna = Column(Integer, primary_key=True, index=True)
    nombre    = Column(String(100), nullable=False)
    id_region = Column(Integer, __import__('sqlalchemy').ForeignKey("region.id_region"), nullable=False)

    # Relaciones
    region    = relationship("Region", back_populates="comunas")
    pacientes = relationship("Paciente", back_populates="comuna")


class Sector(Base):
    """
    Sector geográfico-administrativo del CESFAM
    (ej. Sector Azul, Sector Verde).
    """
    __tablename__ = "sector"

    id_sector = Column(Integer, primary_key=True, index=True)
    nombre    = Column(String(50), unique=True, nullable=False)

    # Relaciones
    pacientes = relationship("Paciente", back_populates="sector")


class Prevision(Base):
    """Previsión de salud del paciente (FONASA, ISAPRE, PRAIS, Particular)."""
    __tablename__ = "prevision"

    id_prevision = Column(Integer, primary_key=True, index=True)
    nombre       = Column(String(50), unique=True, nullable=False)

    # Relaciones
    pacientes = relationship("Paciente", back_populates="prevision")


class EstadoCivil(Base):
    """Estado civil del paciente (Soltero/a, Casado/a, etc.)."""
    __tablename__ = "estado_civil"

    id_estado_civil = Column(Integer, primary_key=True, index=True)
    nombre          = Column(String(50), unique=True, nullable=False)

    # Relaciones
    pacientes = relationship("Paciente", back_populates="estado_civil")


class EstadoCita(Base):
    """
    Estados posibles de una cita médica.
    Ejemplos: Agendada, En sala, Ausente, Atendida, Cancelada.
    """
    __tablename__ = "estado_cita"

    id_estado_cita = Column(Integer, primary_key=True, index=True)
    nombre         = Column(String(50), unique=True, nullable=False)

    # ── Mantenedor de administración (migración 002) ──────────────────────────
    descripcion    = Column(String(255), nullable=True)
    color          = Column(String(7), nullable=True)   # Hex "#RRGGBB" del badge en el portal
    # Baja lógica: un estado inactivo no se ofrece para nuevas citas, pero se conserva.
    activo         = Column(Boolean, nullable=False, default=True, server_default=true())

    # Relaciones
    citas = relationship("Cita", back_populates="estado_cita")


class RolUsuario(Base):
    """
    Roles del sistema (Matrona, Secretaria, Administrador, etc.).
    Controla el acceso a funcionalidades.
    """
    __tablename__ = "rol_usuario"

    id_rol  = Column(Integer, primary_key=True, index=True)
    nombre  = Column(String(50), unique=True, nullable=False)

    # Mantenedor de administración (migración 002)
    descripcion = Column(String(255), nullable=True)
    activo      = Column(Boolean, nullable=False, default=True, server_default=true())

    # Relaciones
    usuarios = relationship("UsuarioSistema", back_populates="rol")

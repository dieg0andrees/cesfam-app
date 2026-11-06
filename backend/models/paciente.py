"""
models/paciente.py — Modelo Paciente actualizado.

Cambios respecto a la versión anterior:
  - Agrega FK hacia Sector, Prevision, EstadoCivil y Comuna
  - Agrega campos: direccion, fecha_ingreso_programa
  - Mantiene todos los campos y relaciones originales
"""
from sqlalchemy import Column, Integer, String, Date, ForeignKey, DateTime
from sqlalchemy.orm import relationship
from sqlalchemy.sql import func
from database import Base


class Paciente(Base):
    __tablename__ = "paciente"

    id_paciente       = Column(Integer, primary_key=True, index=True)
    rut               = Column(String(20), unique=True, index=True, nullable=False)
    nombres           = Column(String(100), nullable=False)
    apellidos         = Column(String(100), nullable=False)
    fecha_nacimiento  = Column(Date, nullable=False)
    telefono          = Column(String(20), nullable=True)
    email             = Column(String(150), nullable=True)
    direccion         = Column(String(255), nullable=True)
    fecha_ingreso_programa = Column(DateTime(timezone=True), server_default=func.now())

    # ── Llaves foráneas (catálogos) ────────────────────────────────────────────
    id_sector       = Column(Integer, ForeignKey("sector.id_sector"),           nullable=True)
    id_prevision    = Column(Integer, ForeignKey("prevision.id_prevision"),      nullable=True)
    id_estado_civil = Column(Integer, ForeignKey("estado_civil.id_estado_civil"), nullable=True)
    id_comuna       = Column(Integer, ForeignKey("comuna.id_comuna"),            nullable=True)

    # ── FK → UsuarioSistema (acceso del paciente al portal/PWA) ───────────────
    # Nullable: la mayoría de los pacientes no tendrá cuenta de acceso.
    # Unique:   una cuenta se asocia como máximo a un paciente (1:1).
    id_usuario = Column(
        Integer,
        ForeignKey("usuario_sistema.id_usuario"),
        nullable=True,
        unique=True,
        index=True,
    )

    # ── Relaciones ─────────────────────────────────────────────────────────────
    usuario      = relationship("UsuarioSistema", back_populates="paciente")

    sector       = relationship("Sector",      back_populates="pacientes")
    prevision    = relationship("Prevision",   back_populates="pacientes")
    estado_civil = relationship("EstadoCivil", back_populates="pacientes")
    comuna       = relationship("Comuna",      back_populates="pacientes")

    # Relación uno a muchos con Cita (se mantiene igual)
    citas = relationship("Cita", back_populates="paciente")

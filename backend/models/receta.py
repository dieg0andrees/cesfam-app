"""
models/receta.py — Flujo de Receta Médica.

Estructura:
  AtencionClinica (1) ──── (1) Receta
  Receta          (1) ──── (N) RecetaDetalle
  Farmaco         (1) ──── (N) RecetaDetalle
"""
from sqlalchemy import Column, Integer, String, Text, Boolean, ForeignKey, DateTime
from sqlalchemy.orm import relationship
from sqlalchemy.sql import func
from database import Base


class Farmaco(Base):
    """
    Catálogo de fármacos disponibles en el botiquín del CESFAM.
    El frontend puede consultar este catálogo para autocompletar recetas.
    """
    __tablename__ = "farmaco"

    id_farmaco   = Column(Integer, primary_key=True, index=True)
    nombre       = Column(String(200), nullable=False, index=True)
    principio_activo = Column(String(200), nullable=True)
    concentracion    = Column(String(100), nullable=True)   # Ej: "500mg", "10mg/5ml"
    forma_farmaceutica = Column(String(100), nullable=True) # Ej: Comprimido, Jarabe, Ampolla
    activo       = Column(Boolean, default=True, nullable=False)

    # ── Mantenedor de administración (migración 002) ──────────────────────────
    # Nullable en la BD por los registros previos; el portal de administración los exige.
    codigo_interno = Column(String(15), nullable=True, index=True)   # Ej: MED-001
    codigo_minsal  = Column(String(15), nullable=True, index=True)   # Ej: MIN-77012
    categoria      = Column(String(50), nullable=True)               # Clave de categoría clínica
    via            = Column(String(30), nullable=True)               # Vía de administración
    presentacion   = Column(String(100), nullable=True)              # Ej: Comprimidos recubiertos

    # Relaciones
    detalles_receta = relationship("RecetaDetalle", back_populates="farmaco")


class Receta(Base):
    """
    Receta médica emitida durante una atención clínica.
    Relación 1:1 con AtencionClinica.
    """
    __tablename__ = "receta"

    id_receta    = Column(Integer, primary_key=True, index=True)
    fecha_emision = Column(DateTime(timezone=True), server_default=func.now())
    observaciones = Column(Text, nullable=True)

    # FK 1:1 con AtencionClinica
    id_atencion  = Column(
        Integer,
        ForeignKey("atencion_clinica.id_atencion"),
        unique=True,     # unique=True garantiza la relación 1:1 en la BD
        nullable=False,
    )

    # Relaciones
    atencion = relationship("AtencionClinica", back_populates="receta")
    detalles = relationship("RecetaDetalle", back_populates="receta", cascade="all, delete-orphan")


class RecetaDetalle(Base):
    """
    Línea de detalle de la receta: qué fármaco, en qué dosis y por cuánto tiempo.
    Tabla de unión entre Receta y Farmaco (N:M resuelto con atributos propios).
    """
    __tablename__ = "receta_detalle"

    id_detalle   = Column(Integer, primary_key=True, index=True)
    dosis        = Column(String(100), nullable=False)   # Ej: "1 comprimido"
    frecuencia   = Column(String(100), nullable=False)   # Ej: "Cada 8 horas"
    duracion     = Column(String(100), nullable=False)   # Ej: "7 días"
    instrucciones = Column(Text, nullable=True)          # Indicaciones adicionales

    # FKs
    id_receta  = Column(Integer, ForeignKey("receta.id_receta"), nullable=False)
    id_farmaco = Column(Integer, ForeignKey("farmaco.id_farmaco"), nullable=False)

    # Relaciones
    receta  = relationship("Receta", back_populates="detalles")
    farmaco = relationship("Farmaco", back_populates="detalles_receta")

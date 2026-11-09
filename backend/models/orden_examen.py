"""
models/orden_examen.py — Órdenes de exámenes emitidas en una atención clínica.

Estructura (igual que el flujo de Receta):
  AtencionClinica (1) ──── (1) OrdenExamen
  OrdenExamen     (1) ──── (N) OrdenExamenDetalle
  TipoExamen      (1) ──── (N) OrdenExamenDetalle

El texto atencion_clinica.ordenes_examen se sigue guardando (lo muestran el
historial y la impresión); estas tablas permiten reportes por tipo de examen.
"""
from sqlalchemy import Column, DateTime, ForeignKey, Integer, String, Text
from sqlalchemy.orm import relationship
from sqlalchemy.sql import func

from database import Base


class OrdenExamen(Base):
    __tablename__ = "orden_examen"

    id_orden      = Column(Integer, primary_key=True, index=True)
    fecha_emision = Column(DateTime(timezone=True), server_default=func.now())
    observaciones = Column(Text, nullable=True)   # otros exámenes / indicaciones en texto libre

    # unique=True garantiza la relación 1:1 con AtencionClinica
    id_atencion = Column(Integer, ForeignKey("atencion_clinica.id_atencion"), unique=True, nullable=False)

    detalles = relationship("OrdenExamenDetalle", back_populates="orden", cascade="all, delete-orphan")


class OrdenExamenDetalle(Base):
    __tablename__ = "orden_examen_detalle"

    id_detalle     = Column(Integer, primary_key=True, index=True)
    id_orden       = Column(Integer, ForeignKey("orden_examen.id_orden"), nullable=False)
    id_tipo_examen = Column(Integer, ForeignKey("tipo_examen.id_tipo_examen"), nullable=False)
    indicaciones   = Column(String(255), nullable=True)

    orden       = relationship("OrdenExamen", back_populates="detalles")
    tipo_examen = relationship("TipoExamen")

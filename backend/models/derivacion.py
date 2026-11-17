"""
models/derivacion.py — Derivaciones (interconsultas) emitidas en una atención clínica.

Estructura:
  DestinoDerivacion (1) ──── (N) Derivacion
  AtencionClinica   (1) ──── (N) Derivacion

El texto atencion_clinica.derivaciones se sigue guardando (lo muestran el
historial y la impresión); esta tabla permite reportes por destino y prioridad.
"""
from sqlalchemy import Boolean, Column, DateTime, ForeignKey, Integer, String, true
from sqlalchemy.orm import relationship
from sqlalchemy.sql import func

from database import Base


class DestinoDerivacion(Base):
    """Catálogo de destinos de derivación (se administra en el portal admin)."""
    __tablename__ = "destino_derivacion"

    id_destino = Column(Integer, primary_key=True, index=True)
    nombre     = Column(String(50), unique=True, nullable=False)   # Ej: Alto Riesgo Obstétrico (ARO)
    tipo       = Column(String(10), nullable=False)                # interno | externo
    activo     = Column(Boolean, nullable=False, default=True, server_default=true())


class Derivacion(Base):
    """Una derivación de la paciente a un destino, con su motivo y prioridad."""
    __tablename__ = "derivacion"

    id_derivacion  = Column(Integer, primary_key=True, index=True)
    id_atencion    = Column(Integer, ForeignKey("atencion_clinica.id_atencion"), nullable=False, index=True)
    id_destino     = Column(Integer, ForeignKey("destino_derivacion.id_destino"), nullable=False)
    prioridad      = Column(String(10), nullable=False, default="normal")   # normal | urgente
    motivo         = Column(String(255), nullable=False)                    # por qué se deriva (obligatorio)
    fecha_registro = Column(DateTime(timezone=True), server_default=func.now())

    destino = relationship("DestinoDerivacion")

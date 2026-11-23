"""
models/atencion_clinica.py — Modelo AtencionClinica actualizado.

Cambios respecto a la versión anterior:
  - Agrega campo booleano `sincronizado_nube` (para soporte offline PWA)
  - Agrega relación hacia Receta (1:1)
  - Mantiene unique=True en id_cita (garantía matemática de relación 1:1 con Cita)
  - Mantiene todos los campos clínicos originales
"""
from sqlalchemy import Column, Integer, String, Text, Boolean, ForeignKey, DateTime
from sqlalchemy.orm import relationship
from sqlalchemy.sql import func
from database import Base


class AtencionClinica(Base):
    __tablename__ = "atencion_clinica"

    id_atencion = Column(Integer, primary_key=True, index=True)

    # UNIQUE=True es lo que garantiza matemáticamente la relación 1:1 con Cita
    id_cita = Column(Integer, ForeignKey("cita.id_cita"), unique=True, nullable=False)

    # ── Campos clínicos (se mantienen igual) ──────────────────────────────────
    motivo_consulta      = Column(String(255), nullable=True)
    anamnesis_actual     = Column(Text,        nullable=True)
    diagnostico_principal = Column(String(255), nullable=True)
    derivaciones         = Column(String(500), nullable=True)
    ordenes_examen       = Column(String(500), nullable=True)
    receta_medica        = Column(String(500), nullable=True)  # Campo legacy (texto libre): sólo fármacos
    indicaciones         = Column(Text,        nullable=True)  # Indicaciones de tratamiento y seguimiento

    # ── Campos nuevos ──────────────────────────────────────────────────────────
    fecha_registro    = Column(DateTime(timezone=True), server_default=func.now())

    # Para soporte offline en la PWA: indica si la ficha fue sincronizada con la nube
    sincronizado_nube = Column(Boolean, default=False, nullable=False)

    # Identificador generado en el dispositivo (PWA offline). Si la misma atención
    # llega dos veces (reintento tras un corte), el backend la reconoce y no la duplica.
    uuid_cliente = Column(String(36), nullable=True, unique=True, index=True)

    # ── Relaciones ─────────────────────────────────────────────────────────────
    # Relación inversa con Cita (se mantiene igual)
    cita = relationship("Cita", back_populates="atencion")

    # Relación 1:1 con Receta (nueva)
    receta = relationship("Receta", back_populates="atencion", uselist=False)
"""
models/cita.py — Modelo Cita actualizado.

Cambios respecto a la versión anterior:
  - Agrega FK hacia EstadoCita (estado de la cita)
  - Mantiene todas las relaciones originales (Paciente, Profesional, AtencionClinica)
"""
from sqlalchemy import Column, Integer, String, Date, ForeignKey
from sqlalchemy.orm import relationship
from database import Base


class Cita(Base):
    __tablename__ = "cita"

    id_cita        = Column(Integer, primary_key=True, index=True)
    fecha_cita     = Column(Date, nullable=False)
    hora_cita      = Column(String(5), nullable=False)  # Formato "HH:MM"

    # ── Llaves foráneas ────────────────────────────────────────────────────────
    paciente_id    = Column(Integer, ForeignKey("paciente.id_paciente"), nullable=False)
    profesional_id = Column(Integer, ForeignKey("profesional.id_profesional"), nullable=False)
    id_estado_cita = Column(
        Integer,
        ForeignKey("estado_cita.id_estado_cita"),
        nullable=True,   # nullable para compatibilidad con registros existentes
        default=None,
    )

    # ── Relaciones ─────────────────────────────────────────────────────────────
    paciente    = relationship("Paciente",    back_populates="citas")
    profesional = relationship("Profesional", back_populates="citas")
    estado_cita = relationship("EstadoCita",  back_populates="citas")

    # Relación 1:1 con AtencionClinica (se mantiene igual)
    atencion = relationship("AtencionClinica", back_populates="cita", uselist=False)
"""
models/profesional.py — Modelo Profesional actualizado.

Cambios respecto a la versión anterior:
  - Agrega relación inversa con UsuarioSistema (1:1)
  - Mantiene todas las relaciones y campos originales
"""
from sqlalchemy import Column, Integer, String, ForeignKey
from sqlalchemy.orm import relationship
from database import Base


class Profesional(Base):
    __tablename__ = "profesional"

    id_profesional = Column(Integer, primary_key=True, index=True)
    rut            = Column(String(20), unique=True, index=True, nullable=False)
    nombres        = Column(String(100), nullable=False)
    apellidos      = Column(String(100), nullable=False)
    especialidad_id = Column(Integer, ForeignKey("especialidad.id_especialidad"), nullable=True)

    # ── Relaciones (originales) ────────────────────────────────────────────────
    especialidad = relationship("Especialidad", back_populates="profesionales")
    citas        = relationship("Cita",          back_populates="profesional")

    # ── Relación nueva: cuenta de acceso al sistema (1:1) ─────────────────────
    usuario = relationship("UsuarioSistema", back_populates="profesional", uselist=False)

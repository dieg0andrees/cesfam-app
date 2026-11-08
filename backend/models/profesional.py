"""
models/profesional.py — Modelo Profesional actualizado.

Cambios respecto a la versión anterior:
  - Agrega relación inversa con UsuarioSistema (1:1)
  - Mantiene todas las relaciones y campos originales
"""
from sqlalchemy import Boolean, Column, Integer, String, ForeignKey, true
from sqlalchemy.orm import relationship
from database import Base


class Profesional(Base):
    __tablename__ = "profesional"

    id_profesional = Column(Integer, primary_key=True, index=True)
    rut            = Column(String(20), unique=True, index=True, nullable=False)
    nombres        = Column(String(100), nullable=False)
    apellidos      = Column(String(100), nullable=False)
    especialidad_id = Column(Integer, ForeignKey("especialidad.id_especialidad"), nullable=True)

    # Baja lógica (migración 002): un profesional inactivo no aparece para agendar citas.
    activo = Column(Boolean, nullable=False, default=True, server_default=true())

    # FK → UsuarioSistema (inversión de FK: el dominio clínico apunta a la identidad).
    # Nullable: un profesional puede existir sin cuenta de acceso.
    # Unique:   una cuenta se asocia como máximo a un profesional (1:1).
    id_usuario = Column(
        Integer,
        ForeignKey("usuario_sistema.id_usuario"),
        nullable=True,
        unique=True,
        index=True,
    )

    # ── Relaciones (originales) ────────────────────────────────────────────────
    especialidad = relationship("Especialidad", back_populates="profesionales")
    citas        = relationship("Cita",          back_populates="profesional")

    # ── Cuenta de acceso al sistema (1:1) ─────────────────────────────────────
    usuario = relationship("UsuarioSistema", back_populates="profesional")

"""
models/usuario.py — Modelo de usuario del sistema CESFAM.

Vincula a un Profesional con un RolUsuario y almacena
las credenciales de acceso (contraseña hasheada).
"""
from sqlalchemy import Column, Integer, String, Boolean, ForeignKey, DateTime
from sqlalchemy.orm import relationship
from sqlalchemy.sql import func
from database import Base


class UsuarioSistema(Base):
    """
    Cuenta de acceso al sistema clínico.
    Relación 1:1 con Profesional (un profesional tiene una cuenta).
    """
    __tablename__ = "usuario_sistema"

    id_usuario       = Column(Integer, primary_key=True, index=True)
    email            = Column(String(150), unique=True, nullable=False, index=True)
    hashed_password  = Column(String(255), nullable=False)
    activo           = Column(Boolean, default=True, nullable=False)
    creado_en        = Column(DateTime(timezone=True), server_default=func.now())

    # FK → Rol
    id_rol = Column(Integer, ForeignKey("rol_usuario.id_rol"), nullable=False)

    # FK → Profesional (opcional: un admin puede no ser profesional clínico)
    id_profesional = Column(Integer, ForeignKey("profesional.id_profesional"), nullable=True, unique=True)

    # Relaciones
    rol         = relationship("RolUsuario", back_populates="usuarios")
    profesional = relationship("Profesional", back_populates="usuario")

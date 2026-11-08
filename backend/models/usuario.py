"""
models/usuario.py — Modelo de usuario del sistema CESFAM.

Identidad de acceso desacoplada del dominio clínico:
  - Las credenciales viven en AWS Cognito (no se almacenan contraseñas aquí).
  - Esta tabla sólo vincula el email autenticado con un RolUsuario (RBAC).
  - Inversión de FK: son Profesional y Paciente quienes apuntan a
    usuario_sistema mediante su columna `id_usuario` (nullable + unique).
"""
from sqlalchemy import Column, Integer, String, Boolean, ForeignKey, DateTime
from sqlalchemy.orm import relationship
from sqlalchemy.sql import func
from database import Base


class UsuarioSistema(Base):
    """
    Cuenta de acceso al sistema clínico.
    Puede estar asociada (1:1) a un Profesional, a un Paciente, o a ninguno
    (ej. un administrador sin ficha clínica).
    """
    __tablename__ = "usuario_sistema"

    id_usuario       = Column(Integer, primary_key=True, index=True)
    email            = Column(String(150), unique=True, nullable=False, index=True)
    # Nombre de la persona (también se envía a Cognito como name / family_name).
    # Nullable: las cuentas creadas antes de la migración 002 no lo tienen.
    nombres          = Column(String(100), nullable=True)
    apellidos        = Column(String(100), nullable=True)
    activo           = Column(Boolean, default=True, nullable=False)
    creado_en        = Column(DateTime(timezone=True), server_default=func.now())

    # FK → Rol
    id_rol = Column(Integer, ForeignKey("rol_usuario.id_rol"), nullable=False)

    # Relaciones
    rol         = relationship("RolUsuario", back_populates="usuarios")

    # Relaciones inversas 1:1 (la FK vive en profesional.id_usuario / paciente.id_usuario)
    profesional = relationship("Profesional", back_populates="usuario", uselist=False)
    paciente    = relationship("Paciente",    back_populates="usuario", uselist=False)

"""
acceso_paciente.py — Servicio compartido para habilitar y gestionar el acceso
de pacientes al Portal Paciente (AWS Cognito + usuario_sistema + paciente.id_usuario).

Usado tanto por Secretaría (desde la Ficha Demográfica en /pacientes/{id}/acceso-portal)
como por Administración (desde /api/v1/admin/usuarios/paciente).
"""
import logging

from fastapi import HTTPException, status
from sqlalchemy import func
from sqlalchemy.orm import Session

from cognito_admin import CognitoAdmin
from dependencies import ROL_PACIENTE
from models.catalogos import RolUsuario
from models.paciente import Paciente
from models.usuario import UsuarioSistema

logger = logging.getLogger(__name__)


def _rol_paciente_activo(db: Session) -> RolUsuario:
    rol = (
        db.query(RolUsuario)
        .filter(func.lower(func.trim(RolUsuario.nombre)) == ROL_PACIENTE.casefold())
        .first()
    )
    if rol is None:
        raise HTTPException(
            status_code=status.HTTP_422_UNPROCESSABLE_ENTITY,
            detail='El rol "Paciente" no existe en la base de datos. Ejecute la migración 005_rol_paciente.py.',
        )
    if not rol.activo:
        raise HTTPException(
            status_code=status.HTTP_422_UNPROCESSABLE_ENTITY,
            detail='El rol "Paciente" se encuentra deshabilitado.',
        )
    return rol


def habilitar_acceso_portal_paciente(
    db: Session,
    id_paciente: int,
    email: str,
    cognito: CognitoAdmin,
) -> UsuarioSistema:
    """
    Crea la cuenta de acceso del paciente en Cognito y en `usuario_sistema` con
    rol `Paciente`, vincula `paciente.id_usuario` y sincroniza `paciente.email`.
    Si la BD falla tras crear en Cognito, revierte la cuenta en Cognito.
    """
    email_norm = email.strip().lower()

    paciente = db.get(Paciente, id_paciente)
    if paciente is None:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail=f"Paciente con ID {id_paciente} no encontrado.",
        )

    if paciente.id_usuario is not None:
        raise HTTPException(
            status_code=status.HTTP_409_CONFLICT,
            detail="Este paciente ya cuenta con acceso habilitado al portal.",
        )

    duplicado = (
        db.query(UsuarioSistema)
        .filter(func.lower(UsuarioSistema.email) == email_norm)
        .first()
    )
    if duplicado is not None:
        raise HTTPException(
            status_code=status.HTTP_409_CONFLICT,
            detail=f"Ya existe una cuenta registrada con el correo {email_norm}.",
        )

    rol = _rol_paciente_activo(db)

    # 1. Crear identidad en AWS Cognito (envía contraseña temporal al correo)
    cognito.crear_usuario(email_norm, paciente.nombres, paciente.apellidos)

    # 2. Persistir cuenta local y vínculo 1:1 en BD; si falla, revertir Cognito
    try:
        usuario = UsuarioSistema(
            email=email_norm,
            nombres=paciente.nombres,
            apellidos=paciente.apellidos,
            id_rol=rol.id_rol,
            activo=True,
        )
        db.add(usuario)
        db.flush()

        paciente.id_usuario = usuario.id_usuario
        paciente.email = email_norm
        db.commit()
        db.refresh(usuario)
    except Exception:
        db.rollback()
        logger.exception(
            "[PortalPaciente] No se pudo guardar la cuenta para paciente %s (%s); se revierte Cognito.",
            id_paciente,
            email_norm,
        )
        try:
            cognito.eliminar(email_norm)
        except HTTPException:
            logger.error(
                "[PortalPaciente] No se pudo revertir la cuenta %s en Cognito: eliminarla manualmente.",
                email_norm,
            )
        raise HTTPException(
            status_code=status.HTTP_500_INTERNAL_SERVER_ERROR,
            detail="No fue posible guardar la cuenta del paciente. La creación en Cognito fue revertida.",
        )

    return usuario


def cambiar_estado_acceso_portal_paciente(
    db: Session,
    id_paciente: int,
    activo: bool,
    cognito: CognitoAdmin,
) -> UsuarioSistema:
    """Habilita o deshabilita la cuenta vinculada de un paciente en BD y Cognito."""
    paciente = db.get(Paciente, id_paciente)
    if paciente is None:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail=f"Paciente con ID {id_paciente} no encontrado.",
        )

    if paciente.id_usuario is None or paciente.usuario is None:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Este paciente no tiene una cuenta de acceso al portal.",
        )

    usuario = paciente.usuario
    usuario.activo = activo
    db.flush()

    if activo:
        cognito.habilitar(usuario.email)
    else:
        cognito.deshabilitar(usuario.email)

    try:
        db.commit()
    except Exception:
        db.rollback()
        try:
            (cognito.deshabilitar if activo else cognito.habilitar)(usuario.email)
        except HTTPException:
            logger.error(
                "[PortalPaciente] No se pudo revertir el estado de %s en Cognito.",
                usuario.email,
            )
        raise

    db.refresh(usuario)
    return usuario

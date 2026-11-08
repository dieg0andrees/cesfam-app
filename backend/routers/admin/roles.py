"""
routers/admin/roles.py — Mantenedor de Roles (R23).

Los roles Administrador, Matrona y Secretaria son "roles del sistema": los
permisos del backend (require_roles) los buscan por nombre, así que no se pueden
renombrar ni deshabilitar. Sí se puede editar su descripción.

Un rol nuevo creado aquí no tiene permisos sobre la API hasta que un
desarrollador lo agregue en dependencies.py.
"""
from fastapi import HTTPException, status

from models.catalogos import RolUsuario
from routers.admin.comun import crear_router_mantenedor
from schemas.admin import ROLES_SISTEMA, RolAdminCreate, RolAdminResponse, RolAdminUpdate


def _es_sistema(rol: RolUsuario) -> bool:
    return rol.nombre.strip().casefold() in ROLES_SISTEMA


def _no_renombrar_rol_sistema(db, rol: RolUsuario, data: RolAdminUpdate) -> None:
    if _es_sistema(rol) and data.nombre.strip().casefold() != rol.nombre.strip().casefold():
        raise HTTPException(
            status.HTTP_409_CONFLICT,
            f'El rol "{rol.nombre}" es un rol del sistema y no se puede renombrar.',
        )


def _no_deshabilitar_rol_sistema(db, rol: RolUsuario, data) -> None:
    if _es_sistema(rol) and not data.activo:
        raise HTTPException(
            status.HTTP_409_CONFLICT,
            f'El rol "{rol.nombre}" es un rol del sistema y no se puede deshabilitar.',
        )


router = crear_router_mantenedor(
    prefijo="/roles",
    etiqueta="Roles",
    modelo=RolUsuario,
    columna_id=RolUsuario.id_rol,
    entidad="Rol",
    esquema_crear=RolAdminCreate,
    esquema_actualizar=RolAdminUpdate,
    esquema_respuesta=RolAdminResponse,
    unicos=[("nombre", lambda v: f'Ya existe un rol con el nombre "{v}".')],
    orden=RolUsuario.nombre,
    regla_actualizar=_no_renombrar_rol_sistema,
    regla_cambiar_estado=_no_deshabilitar_rol_sistema,
)

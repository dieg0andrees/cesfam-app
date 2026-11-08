"""
routers/admin — Endpoints del portal de administración (mantenedores).

Todas las rutas cuelgan de /api/v1/admin y exigen el rol Administrador.
Están separadas de los routers clínicos (/catalogos, /recetas, ...) para no
alterar los permisos de Matrona y Secretaria.

Convención de cada mantenedor:
  GET    /{recurso}              → listar (incluye inactivos)
  POST   /{recurso}              → registrar (201)
  PUT    /{recurso}/{id}         → modificar
  PATCH  /{recurso}/{id}/estado  → habilitar / deshabilitar  { "activo": bool }
"""
from fastapi import APIRouter, Depends

from dependencies import ROLES_ADMIN, require_roles
from routers.admin import estados_cita, usuarios

router = APIRouter(
    prefix="/api/v1/admin",
    dependencies=[Depends(require_roles(ROLES_ADMIN))],
)

router.include_router(estados_cita.router)
router.include_router(usuarios.router)

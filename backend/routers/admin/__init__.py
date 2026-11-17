"""
routers/admin — Endpoints del portal de administración (mantenedores).

Todas las rutas cuelgan de /api/v1/admin y exigen el rol Administrador.
Están separadas de los routers clínicos (/catalogos, /recetas, ...) para no
alterar los permisos de Matrona y Secretaria.

Convención de cada mantenedor (ver comun.crear_router_mantenedor):
  GET    /{recurso}              → listar (incluye inactivos)
  POST   /{recurso}              → registrar (201)
  PUT    /{recurso}/{id}         → modificar
  PATCH  /{recurso}/{id}/estado  → habilitar / deshabilitar  { "activo": bool }
Excepciones: /parametros (registro único: GET y PUT) y /usuarios (sincroniza con Cognito).
Las plantillas de anamnesis no están aquí: son personales de cada matrona
(routers/plantillas_anamnesis.py, se administran desde la consulta clínica).
"""
from fastapi import APIRouter, Depends

from dependencies import ROLES_ADMIN, require_roles
from routers.admin import (
    box,
    destinos_derivacion,
    especialidades,
    estados_cita,
    farmacos,
    parametros,
    profesionales,
    roles,
    tipos_examen,
    usuarios,
)

router = APIRouter(
    prefix="/api/v1/admin",
    dependencies=[Depends(require_roles(ROLES_ADMIN))],
)

for modulo in (
    usuarios,
    roles,
    profesionales,
    especialidades,
    estados_cita,
    farmacos,
    tipos_examen,
    box,
    destinos_derivacion,
    parametros,
):
    router.include_router(modulo.router)

"""
routers/admin/especialidades.py — Mantenedor de Especialidades médicas (R10).
"""
from models.especialidad import Especialidad
from routers.admin.comun import crear_router_mantenedor
from schemas.admin import EspecialidadAdminCreate, EspecialidadAdminResponse, EspecialidadAdminUpdate

router = crear_router_mantenedor(
    prefijo="/especialidades",
    etiqueta="Especialidades",
    modelo=Especialidad,
    columna_id=Especialidad.id_especialidad,
    entidad="Especialidad",
    femenino=True,
    esquema_crear=EspecialidadAdminCreate,
    esquema_actualizar=EspecialidadAdminUpdate,
    esquema_respuesta=EspecialidadAdminResponse,
    unicos=[("nombre", lambda v: f'Ya existe una especialidad con el nombre "{v}".')],
    orden=Especialidad.nombre,
)

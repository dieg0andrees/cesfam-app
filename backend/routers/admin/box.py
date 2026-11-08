"""
routers/admin/box.py — Mantenedor de Box de atención (R16).
"""
from models.admin_catalogos import BoxAtencion
from routers.admin.comun import crear_router_mantenedor
from schemas.admin import BoxAdminCreate, BoxAdminResponse, BoxAdminUpdate

router = crear_router_mantenedor(
    prefijo="/box",
    etiqueta="Box de atención",
    modelo=BoxAtencion,
    columna_id=BoxAtencion.id_box,
    entidad="Box",
    esquema_crear=BoxAdminCreate,
    esquema_actualizar=BoxAdminUpdate,
    esquema_respuesta=BoxAdminResponse,
    unicos=[
        ("codigo", lambda v: f'Ya existe un box con el código "{v}".'),
        ("nombre", lambda v: f'Ya existe un box con el nombre "{v}".'),
    ],
    orden=BoxAtencion.codigo,
)

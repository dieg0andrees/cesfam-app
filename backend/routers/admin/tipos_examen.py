"""
routers/admin/tipos_examen.py — Mantenedor de Tipos de examen (R15).
"""
from models.admin_catalogos import TipoExamen
from routers.admin.comun import crear_router_mantenedor
from schemas.admin import TipoExamenAdminCreate, TipoExamenAdminResponse, TipoExamenAdminUpdate

router = crear_router_mantenedor(
    prefijo="/tipos-examen",
    etiqueta="Tipos de examen",
    modelo=TipoExamen,
    columna_id=TipoExamen.id_tipo_examen,
    entidad="Tipo de examen",
    esquema_crear=TipoExamenAdminCreate,
    esquema_actualizar=TipoExamenAdminUpdate,
    esquema_respuesta=TipoExamenAdminResponse,
    unicos=[("nombre", lambda v: f'Ya existe un tipo de examen con el nombre "{v}".')],
    orden=TipoExamen.nombre,
)

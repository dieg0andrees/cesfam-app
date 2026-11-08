"""
routers/admin/estados_cita.py — Mantenedor de Estados de cita (R13).

Los IDs 1-6 son los estados oficiales que usa el flujo de atención
(ver routers/citas.py). Se pueden renombrar o cambiar de color sin afectar
el flujo, porque éste trabaja con los IDs y no con los nombres.
"""
from models.catalogos import EstadoCita
from routers.admin.comun import crear_router_mantenedor
from schemas.admin import EstadoCitaAdminCreate, EstadoCitaAdminResponse, EstadoCitaAdminUpdate

router = crear_router_mantenedor(
    prefijo="/estados-cita",
    etiqueta="Estados de cita",
    modelo=EstadoCita,
    columna_id=EstadoCita.id_estado_cita,
    entidad="Estado de cita",
    esquema_crear=EstadoCitaAdminCreate,
    esquema_actualizar=EstadoCitaAdminUpdate,
    esquema_respuesta=EstadoCitaAdminResponse,
    unicos=[("nombre", lambda v: f'Ya existe un estado de cita con el nombre "{v}".')],
    orden=EstadoCita.id_estado_cita,
)

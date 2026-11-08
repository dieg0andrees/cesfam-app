"""
routers/admin/plantillas_anamnesis.py — Mantenedor de Plantillas de anamnesis (R11).
"""
from models.admin_catalogos import PlantillaAnamnesis
from routers.admin.comun import crear_router_mantenedor
from schemas.admin import PlantillaAdminCreate, PlantillaAdminResponse, PlantillaAdminUpdate

router = crear_router_mantenedor(
    prefijo="/plantillas-anamnesis",
    etiqueta="Plantillas de anamnesis",
    modelo=PlantillaAnamnesis,
    columna_id=PlantillaAnamnesis.id_plantilla,
    entidad="Plantilla",
    femenino=True,
    esquema_crear=PlantillaAdminCreate,
    esquema_actualizar=PlantillaAdminUpdate,
    esquema_respuesta=PlantillaAdminResponse,
    unicos=[("nombre", lambda v: f'Ya existe una plantilla con el nombre "{v}".')],
    orden=PlantillaAnamnesis.nombre,
)

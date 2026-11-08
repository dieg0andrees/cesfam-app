"""
routers/admin/farmacos.py — Mantenedor de Fármacos (R14).

Usa la tabla `farmaco` existente. Las columnas antiguas (principio_activo,
concentracion, forma_farmaceutica) se conservan para no afectar las recetas;
el portal administra código interno, código MINSAL, categoría, vía y presentación.
El catálogo GET /recetas/farmacos/ sólo entrega fármacos activos.
"""
from models.receta import Farmaco
from routers.admin.comun import crear_router_mantenedor
from schemas.admin import FarmacoAdminCreate, FarmacoAdminResponse, FarmacoAdminUpdate

router = crear_router_mantenedor(
    prefijo="/farmacos",
    etiqueta="Fármacos",
    modelo=Farmaco,
    columna_id=Farmaco.id_farmaco,
    entidad="Fármaco",
    esquema_crear=FarmacoAdminCreate,
    esquema_actualizar=FarmacoAdminUpdate,
    esquema_respuesta=FarmacoAdminResponse,
    unicos=[
        ("codigo_interno", lambda v: f'Ya existe un fármaco con el código interno "{v}".'),
        ("codigo_minsal", lambda v: f'Ya existe un fármaco con el código MINSAL "{v}".'),
        ("nombre", lambda v: f'Ya existe un fármaco con el nombre "{v}".'),
    ],
    orden=Farmaco.nombre,
)

"""
routers/admin/destinos_derivacion.py — Mantenedor de Destinos de derivación.

Destinos a los que la matrona puede derivar a la paciente desde la consulta
(internos del CESFAM o externos, como el hospital). Un destino inactivo deja de
ofrecerse al derivar, pero las derivaciones ya registradas se conservan.
"""
from models.derivacion import DestinoDerivacion
from routers.admin.comun import crear_router_mantenedor
from schemas.admin import (
    DestinoDerivacionAdminCreate,
    DestinoDerivacionAdminResponse,
    DestinoDerivacionAdminUpdate,
)

router = crear_router_mantenedor(
    prefijo="/destinos-derivacion",
    etiqueta="Destinos de derivación",
    modelo=DestinoDerivacion,
    columna_id=DestinoDerivacion.id_destino,
    entidad="Destino de derivación",
    esquema_crear=DestinoDerivacionAdminCreate,
    esquema_actualizar=DestinoDerivacionAdminUpdate,
    esquema_respuesta=DestinoDerivacionAdminResponse,
    unicos=[("nombre", lambda v: f'Ya existe un destino de derivación con el nombre "{v}".')],
    orden=DestinoDerivacion.nombre,
)

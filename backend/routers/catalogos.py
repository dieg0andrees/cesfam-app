"""
routers/catalogos.py — Endpoints de catálogos / tablas de dominio.

Proporciona endpoints GET (lectura) y POST (creación) para:
  Sector, Prevision, EstadoCivil, EstadoCita, RolUsuario, Region, Comuna.

Estos datos son cargados una vez y consultados por el frontend para
poblar dropdowns y formularios.
"""
from fastapi import APIRouter, Depends, HTTPException, status
from sqlalchemy.orm import Session
from database import get_db
from dependencies import ROLES_PERSONAL, require_roles
from pydantic import BaseModel, ConfigDict
from models.admin_catalogos import BoxAtencion
from routers.admin.parametros import obtener_o_crear_parametros
from models.catalogos import (
    Sector, Prevision, EstadoCivil, EstadoCita, RolUsuario, Region, Comuna,
)
from schemas.cita import BoxInline
from schemas.catalogos import (
    SectorCreate, SectorResponse,
    PrevisionCreate, PrevisionResponse,
    EstadoCivilCreate, EstadoCivilResponse,
    EstadoCitaCreate, EstadoCitaResponse,
    RolUsuarioCreate, RolUsuarioResponse,
    RegionCreate, RegionResponse,
    ComunaCreate, ComunaResponse,
)

# RBAC: catálogos de formularios → personal autenticado del CESFAM.
router = APIRouter(
    prefix="/catalogos",
    tags=["Catálogos"],
    dependencies=[Depends(require_roles(ROLES_PERSONAL))],
)


# ─── Helper genérico ──────────────────────────────────────────────────────────

def _crear_catalogo(db: Session, model_class, schema_data):
    """Crea un registro de catálogo y retorna el objeto persistido."""
    nuevo = model_class(**schema_data.model_dump())
    db.add(nuevo)
    db.commit()
    db.refresh(nuevo)
    return nuevo


# ─── Region ───────────────────────────────────────────────────────────────────

@router.get("/regiones/", response_model=list[RegionResponse], summary="Listar regiones")
def listar_regiones(db: Session = Depends(get_db)):
    return db.query(Region).all()

@router.post("/regiones/", response_model=RegionResponse, status_code=status.HTTP_201_CREATED)
def crear_region(data: RegionCreate, db: Session = Depends(get_db)):
    return _crear_catalogo(db, Region, data)


# ─── Comuna ───────────────────────────────────────────────────────────────────

@router.get("/comunas/", response_model=list[ComunaResponse], summary="Listar comunas")
def listar_comunas(id_region: int | None = None, db: Session = Depends(get_db)):
    q = db.query(Comuna)
    if id_region:
        q = q.filter(Comuna.id_region == id_region)
    return q.all()

@router.post("/comunas/", response_model=ComunaResponse, status_code=status.HTTP_201_CREATED)
def crear_comuna(data: ComunaCreate, db: Session = Depends(get_db)):
    return _crear_catalogo(db, Comuna, data)


# ─── Sector ───────────────────────────────────────────────────────────────────

@router.get("/sectores/", response_model=list[SectorResponse], summary="Listar sectores del CESFAM")
def listar_sectores(db: Session = Depends(get_db)):
    return db.query(Sector).all()

@router.post("/sectores/", response_model=SectorResponse, status_code=status.HTTP_201_CREATED)
def crear_sector(data: SectorCreate, db: Session = Depends(get_db)):
    return _crear_catalogo(db, Sector, data)


# ─── Prevision ────────────────────────────────────────────────────────────────

@router.get("/previsiones/", response_model=list[PrevisionResponse], summary="Listar previsiones de salud")
def listar_previsiones(db: Session = Depends(get_db)):
    return db.query(Prevision).all()

@router.post("/previsiones/", response_model=PrevisionResponse, status_code=status.HTTP_201_CREATED)
def crear_prevision(data: PrevisionCreate, db: Session = Depends(get_db)):
    return _crear_catalogo(db, Prevision, data)


# ─── EstadoCivil ──────────────────────────────────────────────────────────────

@router.get("/estados-civiles/", response_model=list[EstadoCivilResponse], summary="Listar estados civiles")
def listar_estados_civiles(db: Session = Depends(get_db)):
    return db.query(EstadoCivil).all()

@router.post("/estados-civiles/", response_model=EstadoCivilResponse, status_code=status.HTTP_201_CREATED)
def crear_estado_civil(data: EstadoCivilCreate, db: Session = Depends(get_db)):
    return _crear_catalogo(db, EstadoCivil, data)


# ─── EstadoCita ───────────────────────────────────────────────────────────────

@router.get("/estados-cita/", response_model=list[EstadoCitaResponse], summary="Listar estados de cita")
def listar_estados_cita(db: Session = Depends(get_db)):
    return db.query(EstadoCita).all()

@router.post("/estados-cita/", response_model=EstadoCitaResponse, status_code=status.HTTP_201_CREATED)
def crear_estado_cita(data: EstadoCitaCreate, db: Session = Depends(get_db)):
    return _crear_catalogo(db, EstadoCita, data)


# ─── RolUsuario ───────────────────────────────────────────────────────────────

@router.get("/roles/", response_model=list[RolUsuarioResponse], summary="Listar roles del sistema")
def listar_roles(db: Session = Depends(get_db)):
    return db.query(RolUsuario).all()

@router.post("/roles/", response_model=RolUsuarioResponse, status_code=status.HTTP_201_CREATED)
def crear_rol(data: RolUsuarioCreate, db: Session = Depends(get_db)):
    return _crear_catalogo(db, RolUsuario, data)


# ─── Box de atención (sólo lectura; se administra en /api/v1/admin/box) ──────

@router.get("/box/", response_model=list[BoxInline], summary="Listar boxes de atención activos (agendamiento)")
def listar_box_activos(db: Session = Depends(get_db)):
    return (
        db.query(BoxAtencion)
        .filter(BoxAtencion.activo.is_(True))
        .order_by(BoxAtencion.codigo)
        .all()
    )


# ─── Datos del CESFAM (sólo lectura; se administran en /api/v1/admin/parametros) ─
# Usados en el encabezado de la app, los documentos impresos (receta, órdenes,
# derivaciones) y la generación de bloques horarios al agendar citas.

class DatosCesfamResponse(BaseModel):
    nombre_cesfam:         str
    direccion:             str
    telefono:              str
    correo_contacto:       str
    hora_inicio:           str
    hora_termino:          str
    duracion_cita_minutos: int
    model_config = ConfigDict(from_attributes=True)


@router.get("/cesfam/", response_model=DatosCesfamResponse, summary="Datos y horario del CESFAM")
def obtener_datos_cesfam(db: Session = Depends(get_db)):
    return obtener_o_crear_parametros(db)

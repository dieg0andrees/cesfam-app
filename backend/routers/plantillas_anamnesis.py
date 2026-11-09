"""
routers/plantillas_anamnesis.py — Plantillas PERSONALES de anamnesis (R11).

Cada matrona administra sus propias plantillas desde la consulta clínica:
  GET    /plantillas-anamnesis/       → sus plantillas
  POST   /plantillas-anamnesis/       → crear (201); 409 si ya tiene una con ese nombre
  PUT    /plantillas-anamnesis/{id}   → modificar
  DELETE /plantillas-anamnesis/{id}   → eliminar en forma definitiva (204)

Una plantilla de otra matrona responde 404 (no se revela que existe).
"""
from fastapi import APIRouter, Depends, HTTPException, Response, status
from sqlalchemy import func
from sqlalchemy.orm import Session

from database import get_db
from dependencies import ROLES_CLINICOS, require_roles
from models.admin_catalogos import PlantillaAnamnesis
from models.usuario import UsuarioSistema
from schemas.plantilla import PlantillaAnamnesisGuardar, PlantillaAnamnesisResponse

router = APIRouter(prefix="/plantillas-anamnesis", tags=["Plantillas de anamnesis"])

# El mismo require_roles protege cada endpoint y entrega el usuario autenticado.
usuario_clinico = require_roles(ROLES_CLINICOS)


def _propia_o_404(db: Session, id_plantilla: int, usuario: UsuarioSistema) -> PlantillaAnamnesis:
    plantilla = db.get(PlantillaAnamnesis, id_plantilla)
    if plantilla is None or plantilla.id_usuario != usuario.id_usuario:
        raise HTTPException(status.HTTP_404_NOT_FOUND, f"Plantilla con ID {id_plantilla} no encontrada.")
    return plantilla


def _validar_nombre_unico(db: Session, usuario: UsuarioSistema, nombre: str, id_actual: int | None = None) -> None:
    consulta = db.query(PlantillaAnamnesis.id_plantilla).filter(
        PlantillaAnamnesis.id_usuario == usuario.id_usuario,
        func.lower(func.trim(PlantillaAnamnesis.nombre)) == nombre.strip().lower(),
    )
    if id_actual is not None:
        consulta = consulta.filter(PlantillaAnamnesis.id_plantilla != id_actual)
    if consulta.first():
        raise HTTPException(status.HTTP_409_CONFLICT, f'Ya tiene una plantilla con el nombre "{nombre}".')


@router.get("/", response_model=list[PlantillaAnamnesisResponse], summary="Mis plantillas de anamnesis")
def listar_plantillas(
    db: Session = Depends(get_db),
    usuario: UsuarioSistema = Depends(usuario_clinico),
):
    return (
        db.query(PlantillaAnamnesis)
        .filter(PlantillaAnamnesis.id_usuario == usuario.id_usuario)
        .order_by(PlantillaAnamnesis.nombre)
        .all()
    )


@router.post(
    "/",
    response_model=PlantillaAnamnesisResponse,
    status_code=status.HTTP_201_CREATED,
    summary="Crear plantilla de anamnesis",
)
def crear_plantilla(
    data: PlantillaAnamnesisGuardar,
    db: Session = Depends(get_db),
    usuario: UsuarioSistema = Depends(usuario_clinico),
):
    _validar_nombre_unico(db, usuario, data.nombre)
    plantilla = PlantillaAnamnesis(id_usuario=usuario.id_usuario, **data.model_dump())
    db.add(plantilla)
    db.commit()
    db.refresh(plantilla)
    return plantilla


@router.put("/{id_plantilla}", response_model=PlantillaAnamnesisResponse, summary="Modificar plantilla de anamnesis")
def actualizar_plantilla(
    id_plantilla: int,
    data: PlantillaAnamnesisGuardar,
    db: Session = Depends(get_db),
    usuario: UsuarioSistema = Depends(usuario_clinico),
):
    plantilla = _propia_o_404(db, id_plantilla, usuario)
    _validar_nombre_unico(db, usuario, data.nombre, id_actual=id_plantilla)
    plantilla.nombre, plantilla.contenido = data.nombre, data.contenido
    db.commit()
    db.refresh(plantilla)
    return plantilla


@router.delete(
    "/{id_plantilla}",
    status_code=status.HTTP_204_NO_CONTENT,
    summary="Eliminar plantilla de anamnesis (definitivo)",
)
def eliminar_plantilla(
    id_plantilla: int,
    db: Session = Depends(get_db),
    usuario: UsuarioSistema = Depends(usuario_clinico),
):
    db.delete(_propia_o_404(db, id_plantilla, usuario))
    db.commit()
    return Response(status_code=status.HTTP_204_NO_CONTENT)

"""
routers/admin/comun.py — Utilidades compartidas por los mantenedores de administración.

Respuestas de error uniformes (las muestra el portal tal cual vienen en `detail`):
  - 404 si el registro no existe.
  - 409 si se repite un valor único (ej. el nombre), sin distinguir mayúsculas.
"""
from typing import Any, Callable

from fastapi import APIRouter, Depends, HTTPException, status
from pydantic import BaseModel
from sqlalchemy import func
from sqlalchemy.exc import IntegrityError
from sqlalchemy.orm import Session

from database import get_db
from schemas.admin import CambioEstadoRequest


def obtener_o_404(db: Session, modelo: Any, id_registro: int, entidad: str, femenino: bool = False) -> Any:
    """Retorna el registro por su clave primaria o lanza 404."""
    registro = db.get(modelo, id_registro)
    if registro is None:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail=f"{entidad} con ID {id_registro} no encontrad{'a' if femenino else 'o'}.",
        )
    return registro


def validar_unico(
    db: Session,
    columna: Any,
    valor: str,
    mensaje: str,
    columna_id: Any = None,
    id_actual: int | None = None,
) -> None:
    """
    Lanza 409 si ya existe otro registro con el mismo valor (ignorando
    mayúsculas y espacios extremos). Al editar, se excluye el propio registro.
    """
    consulta = db.query(columna).filter(func.lower(func.trim(columna)) == valor.strip().lower())
    if columna_id is not None and id_actual is not None:
        consulta = consulta.filter(columna_id != id_actual)
    if consulta.first() is not None:
        raise HTTPException(status_code=status.HTTP_409_CONFLICT, detail=mensaje)


def guardar(db: Session, registro: Any, mensaje_conflicto: str) -> Any:
    """
    Confirma la transacción y refresca el registro. Si la BD rechaza el cambio
    por una restricción UNIQUE (ej. dos peticiones simultáneas), responde 409.
    """
    try:
        db.add(registro)
        db.commit()
    except IntegrityError:
        db.rollback()
        raise HTTPException(status_code=status.HTTP_409_CONFLICT, detail=mensaje_conflicto)
    db.refresh(registro)
    return registro


# Validación extra opcional: (db, registro, datos) → lanza HTTPException si no se permite.
Regla = Callable[[Session, Any, BaseModel], None]


def crear_router_mantenedor(
    *,
    prefijo: str,
    etiqueta: str,
    modelo: Any,
    columna_id: Any,
    entidad: str,
    esquema_crear: type[BaseModel],
    esquema_actualizar: type[BaseModel],
    esquema_respuesta: type[BaseModel],
    unicos: list[tuple[str, Callable[[str], str]]],
    orden: Any,
    femenino: bool = False,
    regla_actualizar: Regla | None = None,
    regla_cambiar_estado: Regla | None = None,
) -> APIRouter:
    """
    Construye los 4 endpoints estándar de un mantenedor con baja lógica:

      GET    {prefijo}              → listar (incluye inactivos), ordenado por `orden`
      POST   {prefijo}              → registrar (201); 409 si se repite un campo de `unicos`
      PUT    {prefijo}/{id}         → modificar; 404 si no existe, 409 si se repite
      PATCH  {prefijo}/{id}/estado  → habilitar / deshabilitar  { "activo": bool }

    `unicos`: [(campo, mensaje(valor))]. La comparación ignora mayúsculas y espacios extremos.
    `regla_actualizar` / `regla_cambiar_estado`: validaciones propias del mantenedor
    (ej. no renombrar un rol del sistema).
    """
    router = APIRouter(prefix=prefijo, tags=[f"Administración · {etiqueta}"])
    articulo = "una" if femenino else "un"

    def _validar_unicos(db: Session, datos: BaseModel, id_actual: int | None = None) -> str:
        mensaje_conflicto = f"Ya existe {articulo} {entidad.lower()} con esos datos."
        for campo, mensaje in unicos:
            valor = getattr(datos, campo, None)
            if valor:
                mensaje_conflicto = mensaje(valor)
                validar_unico(
                    db, getattr(modelo, campo), valor, mensaje_conflicto,
                    columna_id=columna_id if id_actual is not None else None, id_actual=id_actual,
                )
        return mensaje_conflicto

    @router.get("", response_model=list[esquema_respuesta], summary=f"Listar ({etiqueta.lower()}, incluye inactivos)")
    def listar(db: Session = Depends(get_db)):
        return db.query(modelo).order_by(orden).all()

    @router.post("", response_model=esquema_respuesta, status_code=status.HTTP_201_CREATED, summary=f"Registrar ({entidad.lower()})")
    def crear(data: esquema_crear, db: Session = Depends(get_db)):
        mensaje_conflicto = _validar_unicos(db, data)
        return guardar(db, modelo(**data.model_dump()), mensaje_conflicto)

    @router.put("/{id_registro}", response_model=esquema_respuesta, summary=f"Modificar ({entidad.lower()})")
    def actualizar(id_registro: int, data: esquema_actualizar, db: Session = Depends(get_db)):
        registro = obtener_o_404(db, modelo, id_registro, entidad, femenino)
        mensaje_conflicto = _validar_unicos(db, data, id_actual=id_registro)
        if regla_actualizar:
            regla_actualizar(db, registro, data)
        for campo, valor in data.model_dump().items():
            setattr(registro, campo, valor)
        return guardar(db, registro, mensaje_conflicto)

    @router.patch("/{id_registro}/estado", response_model=esquema_respuesta, summary=f"Habilitar o deshabilitar ({entidad.lower()})")
    def cambiar_estado(id_registro: int, data: CambioEstadoRequest, db: Session = Depends(get_db)):
        registro = obtener_o_404(db, modelo, id_registro, entidad, femenino)
        if regla_cambiar_estado:
            regla_cambiar_estado(db, registro, data)
        registro.activo = data.activo
        return guardar(db, registro, f"No fue posible actualizar {articulo} {entidad.lower()}.")

    return router

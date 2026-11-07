"""
routers/admin/comun.py — Utilidades compartidas por los mantenedores de administración.

Respuestas de error uniformes (las muestra el portal tal cual vienen en `detail`):
  - 404 si el registro no existe.
  - 409 si se repite un valor único (ej. el nombre), sin distinguir mayúsculas.
"""
from typing import Any

from fastapi import HTTPException, status
from sqlalchemy import func
from sqlalchemy.exc import IntegrityError
from sqlalchemy.orm import Session


def obtener_o_404(db: Session, modelo: Any, id_registro: int, entidad: str) -> Any:
    """Retorna el registro por su clave primaria o lanza 404."""
    registro = db.get(modelo, id_registro)
    if registro is None:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail=f"{entidad} con ID {id_registro} no encontrado.",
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

"""
routers/admin/parametros.py — Parámetros del CESFAM (R17).

Es un registro único de configuración (id_parametros = 1), no una tabla con
listado: sólo GET y PUT. La primera consulta lo crea con valores iniciales.
"""
from fastapi import APIRouter, Depends
from sqlalchemy.orm import Session

from database import get_db
from models.admin_catalogos import ParametrosCesfam
from schemas.admin import ParametrosCesfamResponse, ParametrosCesfamUpdate

router = APIRouter(prefix="/parametros", tags=["Administración · Parámetros del CESFAM"])

ID_PARAMETROS = 1

# Valores iniciales (ficticios) hasta que el administrador los configure.
VALORES_INICIALES = {
    "nombre_cesfam": "CESFAM de Prueba",
    "direccion": "Av. Ficticia 1234, Comuna de Ejemplo",
    "telefono": "+56 2 2345 6789",
    "correo_contacto": "contacto@cesfam-prueba.cl",
    "hora_inicio": "08:00",
    "hora_termino": "17:00",
    "duracion_cita_minutos": 30,
}


def obtener_o_crear_parametros(db: Session) -> ParametrosCesfam:
    parametros = db.get(ParametrosCesfam, ID_PARAMETROS)
    if parametros is None:
        parametros = ParametrosCesfam(id_parametros=ID_PARAMETROS, **VALORES_INICIALES)
        db.add(parametros)
        db.commit()
        db.refresh(parametros)
    return parametros


@router.get("", response_model=ParametrosCesfamResponse, summary="Obtener parámetros del CESFAM")
def obtener_parametros(db: Session = Depends(get_db)):
    return obtener_o_crear_parametros(db)


@router.put("", response_model=ParametrosCesfamResponse, summary="Actualizar parámetros del CESFAM")
def actualizar_parametros(data: ParametrosCesfamUpdate, db: Session = Depends(get_db)):
    parametros = obtener_o_crear_parametros(db)
    for campo, valor in data.model_dump().items():
        setattr(parametros, campo, valor)
    db.commit()
    db.refresh(parametros)
    return parametros

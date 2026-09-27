"""
routers/pacientes.py — Endpoints de Pacientes.

Cambios respecto a la versión anterior:
  - POST /pacientes/ ahora persiste id_sector, id_prevision, id_estado_civil, id_comuna
  - GET  /pacientes/{id_paciente} nuevo endpoint de consulta por ID
  - Mantiene retrocompatibilidad (campos FK son opcionales en el schema)
"""
from fastapi import APIRouter, Depends, HTTPException, status
from sqlalchemy.orm import Session
import models.paciente as models
import schemas.paciente as schemas
from database import get_db

router = APIRouter(prefix="/pacientes", tags=["Pacientes"])


@router.post("/", response_model=schemas.PacienteResponse, status_code=status.HTTP_201_CREATED)
def crear_paciente(paciente: schemas.PacienteCreate, db: Session = Depends(get_db)):
    """Registra un nuevo paciente en el programa materno-infantil."""
    # Verificar RUT duplicado
    existente = db.query(models.Paciente).filter(models.Paciente.rut == paciente.rut).first()
    if existente:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail=f"Ya existe un paciente registrado con el RUT {paciente.rut}.",
        )

    nuevo_paciente = models.Paciente(
        rut=paciente.rut,
        nombres=paciente.nombres,
        apellidos=paciente.apellidos,
        fecha_nacimiento=paciente.fecha_nacimiento,
        telefono=paciente.telefono,
        email=paciente.email,
        direccion=paciente.direccion,
        # Nuevos campos FK (opcionales)
        id_sector=paciente.id_sector,
        id_prevision=paciente.id_prevision,
        id_estado_civil=paciente.id_estado_civil,
        id_comuna=paciente.id_comuna,
    )
    db.add(nuevo_paciente)
    db.commit()
    db.refresh(nuevo_paciente)
    return nuevo_paciente


@router.get("/", response_model=list[schemas.PacienteResponse])
def obtener_pacientes(
    skip: int = 0,
    limit: int = 100,
    db: Session = Depends(get_db),
):
    """Retorna el listado paginado de pacientes."""
    return db.query(models.Paciente).offset(skip).limit(limit).all()


@router.get("/{id_paciente}", response_model=schemas.PacienteResponse)
def obtener_paciente(id_paciente: int, db: Session = Depends(get_db)):
    """Retorna un paciente específico por su ID."""
    paciente = db.query(models.Paciente).filter(
        models.Paciente.id_paciente == id_paciente
    ).first()
    if not paciente:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail=f"Paciente con ID {id_paciente} no encontrado.",
        )
    return paciente

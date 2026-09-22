from fastapi import APIRouter, Depends
from sqlalchemy.orm import Session
import models.paciente as models
import schemas.paciente as schemas
from database import get_db

router = APIRouter(
    prefix="/pacientes",
    tags=["Pacientes"]
)

# Endpoint para CREAR un paciente (POST)
@router.post("/", response_model=schemas.PacienteResponse)
def crear_paciente(paciente: schemas.PacienteCreate, db: Session = Depends(get_db)):
    nuevo_paciente = models.Paciente(
        rut=paciente.rut,
        nombres=paciente.nombres,
        apellidos=paciente.apellidos,
        fecha_nacimiento=paciente.fecha_nacimiento,
        telefono=paciente.telefono,
        email=paciente.email
    )
    db.add(nuevo_paciente)
    db.commit()
    db.refresh(nuevo_paciente)
    return nuevo_paciente

# Endpoint para LEER todos los pacientes (GET)
@router.get("/", response_model=list[schemas.PacienteResponse])
def obtener_pacientes(db: Session = Depends(get_db)):
    pacientes = db.query(models.Paciente).all()
    return pacientes

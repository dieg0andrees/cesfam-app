from fastapi import APIRouter, Depends
from sqlalchemy.orm import Session
from database import get_db
import models.especialidad as model_especialidad
import models.profesional as model_profesional
import schemas.profesional as schemas

router = APIRouter(
    prefix="/profesionales",
    tags=["Profesionales"]
)

# --- Endpoints de Especialidades ---

@router.post("/especialidades/", response_model=schemas.EspecialidadResponse)
def crear_especialidad(especialidad: schemas.EspecialidadCreate, db: Session = Depends(get_db)):
    nueva_especialidad = model_especialidad.Especialidad(
        nombre=especialidad.nombre
    )
    db.add(nueva_especialidad)
    db.commit()
    db.refresh(nueva_especialidad)
    return nueva_especialidad

@router.get("/especialidades/", response_model=list[schemas.EspecialidadResponse])
def obtener_especialidades(db: Session = Depends(get_db)):
    especialidades = db.query(model_especialidad.Especialidad).all()
    return especialidades


# --- Endpoints de Profesionales ---

@router.post("/", response_model=schemas.ProfesionalResponse)
def crear_profesional(profesional: schemas.ProfesionalCreate, db: Session = Depends(get_db)):
    nuevo_profesional = model_profesional.Profesional(
        rut=profesional.rut,
        nombres=profesional.nombres,
        apellidos=profesional.apellidos,
        especialidad_id=profesional.especialidad_id
    )
    db.add(nuevo_profesional)
    db.commit()
    db.refresh(nuevo_profesional)
    return nuevo_profesional

@router.get("/", response_model=list[schemas.ProfesionalResponse])
def obtener_profesionales(db: Session = Depends(get_db)):
    profesionales = db.query(model_profesional.Profesional).all()
    return profesionales

from fastapi import APIRouter, Depends
from sqlalchemy.orm import Session
import models.cita as models
import schemas.cita as schemas
from database import get_db

router = APIRouter(
    prefix="/citas",
    tags=["Citas"]
)

# Endpoint para CREAR una cita (POST)
@router.post("/", response_model=schemas.CitaResponse)
def crear_cita(cita: schemas.CitaCreate, db: Session = Depends(get_db)):
    nueva_cita = models.Cita(
        fecha_cita=cita.fecha_cita,
        hora_cita=cita.hora_cita,
        paciente_id=cita.paciente_id,
        profesional_id=cita.profesional_id
    )

    
    # 2. Guardamos en la base de datos
    db.add(nueva_cita)
    db.commit()
    db.refresh(nueva_cita) # Refrescamos para obtener el id_cita generado
    
    # 3. Devolvemos la cita creada
    return nueva_cita

# Endpoint para LEER todas las citas (GET)
@router.get("/", response_model=list[schemas.CitaResponse])
def obtener_citas(db: Session = Depends(get_db)):
    citas = db.query(models.Cita).all()
    return citas
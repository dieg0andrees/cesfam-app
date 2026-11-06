from fastapi import APIRouter, Depends, HTTPException, status
from sqlalchemy.orm import Session
from database import get_db
from dependencies import ROLES_CLINICOS, require_roles
from models.atencion_clinica import AtencionClinica
from models.cita import Cita
from schemas.atencion import AtencionCreate, AtencionResponse

# RBAC: contenido clínico (motivo, anamnesis, diagnóstico) → sólo rol clínico.
router = APIRouter(
    prefix="/atenciones",
    tags=["Atenciones"],
    dependencies=[Depends(require_roles(ROLES_CLINICOS))],
)

@router.post("/", response_model=AtencionResponse, status_code=status.HTTP_201_CREATED)
def crear_atencion(atencion: AtencionCreate, db: Session = Depends(get_db)) -> AtencionClinica:
    """
    Registra una nueva atención clínica asociada a una cita médica existente.
    Garantiza la relación 1 a 1 mediante verificaciones previas.
    """
    # 1. Verificar existencia de la cita
    cita_existente = db.query(Cita).filter(Cita.id_cita == atencion.id_cita).first()
    if not cita_existente:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail=f"Cita con ID {atencion.id_cita} no encontrada."
        )

    # 2. Verificar si ya existe una atención para esta cita (Relación 1 a 1)
    atencion_existente = db.query(AtencionClinica).filter(AtencionClinica.id_cita == atencion.id_cita).first()
    if atencion_existente:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail=f"Ya existe una atención clínica registrada para la cita {atencion.id_cita}."
        )

    # 3. Guardar la atención en la base de datos
    nueva_atencion = AtencionClinica(
        id_cita=atencion.id_cita,
        motivo_consulta=atencion.motivo_consulta,
        anamnesis_actual=atencion.anamnesis_actual,
        diagnostico_principal=atencion.diagnostico_principal,
        derivaciones=atencion.derivaciones,
        ordenes_examen=atencion.ordenes_examen,
        receta_medica=atencion.receta_medica,
        sincronizado_nube=True,
    )

    db.add(nueva_atencion)
    db.commit()
    db.refresh(nueva_atencion)
    
    return nueva_atencion

@router.get("/", response_model=list[AtencionResponse])
def obtener_atenciones(db: Session = Depends(get_db)) -> list[AtencionClinica]:
    """
    Retorna la lista de todas las atenciones médicas registradas.
    """
    atenciones = db.query(AtencionClinica).all()
    return atenciones  # type: ignore

@router.get("/cita/{id_cita}", response_model=AtencionResponse)
def obtener_atencion_por_cita(id_cita: int, db: Session = Depends(get_db)) -> AtencionClinica:
    """
    Retorna la atención clínica asociada a una cita específica.
    """
    atencion = db.query(AtencionClinica).filter(AtencionClinica.id_cita == id_cita).first()
    if not atencion:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail=f"No se encontró atención clínica para la cita {id_cita}."
        )
    return atencion

@router.get("/{id_atencion}", response_model=AtencionResponse)
def obtener_atencion_por_id(id_atencion: int, db: Session = Depends(get_db)) -> AtencionClinica:
    """
    Retorna una atención clínica específica por su ID.
    """
    atencion = db.query(AtencionClinica).filter(AtencionClinica.id_atencion == id_atencion).first()
    if not atencion:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail=f"Atención clínica con ID {id_atencion} no encontrada."
        )
    return atencion


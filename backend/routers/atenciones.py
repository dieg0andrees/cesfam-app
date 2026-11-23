from fastapi import APIRouter, Depends, HTTPException, Response, status
from sqlalchemy.exc import IntegrityError
from sqlalchemy.orm import Session
from database import get_db
from dependencies import ROLES_CLINICOS, exigir_cita_propia, get_current_user, require_roles
from models.atencion_clinica import AtencionClinica
from models.admin_catalogos import TipoExamen
from models.cita import Cita
from models.derivacion import Derivacion, DestinoDerivacion
from models.orden_examen import OrdenExamen, OrdenExamenDetalle
from models.receta import Farmaco, Receta, RecetaDetalle
from models.usuario import UsuarioSistema
from schemas.atencion import AtencionCompletaCreate, AtencionCreate, AtencionResponse

ESTADO_ATENDIDA = 4  # catálogo estado_cita (routers/citas.py)

# RBAC: contenido clínico (motivo, anamnesis, diagnóstico) → sólo rol clínico.
router = APIRouter(
    prefix="/atenciones",
    tags=["Atenciones"],
    dependencies=[Depends(require_roles(ROLES_CLINICOS))],
)

@router.post("/", response_model=AtencionResponse, status_code=status.HTTP_201_CREATED)
def crear_atencion(
    atencion: AtencionCreate,
    db: Session = Depends(get_db),
    current_user: UsuarioSistema = Depends(get_current_user),
) -> AtencionClinica:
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
    exigir_cita_propia(cita_existente, current_user)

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
        indicaciones=atencion.indicaciones,
        sincronizado_nube=True,
    )

    db.add(nueva_atencion)
    db.commit()
    db.refresh(nueva_atencion)
    
    return nueva_atencion

@router.post("/completa", response_model=AtencionResponse, status_code=status.HTTP_201_CREATED)
def crear_atencion_completa(
    data: AtencionCompletaCreate,
    response: Response,
    db: Session = Depends(get_db),
    current_user: UsuarioSistema = Depends(get_current_user),
) -> AtencionClinica:
    """
    Registra la atención, la receta, la orden de exámenes, las derivaciones y el
    estado "Atendida" en UNA sola transacción (todo o nada).

    Pensado para la PWA offline: la matrona puede finalizar sin conexión y el
    dispositivo lo envía después. Por eso es idempotente: si ya existe una
    atención con el mismo uuid_cliente (reintento tras un corte), devuelve esa
    atención con 200 en vez de duplicarla.

    Los catálogos (fármacos, exámenes, destinos) sólo se validan como existentes,
    no como activos: si el admin desactiva un ítem mientras la atención esperaba
    en el dispositivo, la sincronización no debe fallar.
    """
    previa = db.query(AtencionClinica).filter(AtencionClinica.uuid_cliente == data.uuid_cliente).first()
    if previa:
        response.status_code = status.HTTP_200_OK
        return previa

    cita = db.get(Cita, data.id_cita)
    if cita is None:
        raise HTTPException(status.HTTP_404_NOT_FOUND, f"Cita con ID {data.id_cita} no encontrada.")
    exigir_cita_propia(cita, current_user)
    if db.query(AtencionClinica.id_atencion).filter(AtencionClinica.id_cita == data.id_cita).first():
        raise HTTPException(
            status.HTTP_409_CONFLICT,
            f"Ya existe una atención clínica registrada para la cita {data.id_cita}.",
        )

    def _exigir(modelo, id_valor: int, nombre: str) -> None:
        if db.get(modelo, id_valor) is None:
            raise HTTPException(status.HTTP_404_NOT_FOUND, f"{nombre} con ID {id_valor} no encontrado.")

    for d in data.receta.detalles if data.receta else []:
        _exigir(Farmaco, d.id_farmaco, "Fármaco")
    for d in data.orden_examen.detalles if data.orden_examen else []:
        _exigir(TipoExamen, d.id_tipo_examen, "Tipo de examen")
    for d in data.derivaciones_detalle:
        _exigir(DestinoDerivacion, d.id_destino, "Destino de derivación")

    atencion = AtencionClinica(
        id_cita=data.id_cita,
        motivo_consulta=data.motivo_consulta,
        anamnesis_actual=data.anamnesis_actual,
        diagnostico_principal=data.diagnostico_principal,
        derivaciones=data.derivaciones,
        ordenes_examen=data.ordenes_examen,
        receta_medica=data.receta_medica,
        indicaciones=data.indicaciones,
        sincronizado_nube=True,
        uuid_cliente=data.uuid_cliente,
    )
    db.add(atencion)
    db.flush()  # id_atencion para las tablas hijas, sin confirmar todavía

    if data.receta:
        receta = Receta(id_atencion=atencion.id_atencion, observaciones=data.receta.observaciones)
        receta.detalles = [
            RecetaDetalle(
                id_farmaco=d.id_farmaco,
                dosis=d.dosis,
                frecuencia=d.frecuencia,
                duracion=d.duracion,
                instrucciones=d.instrucciones,
            )
            for d in data.receta.detalles
        ]
        db.add(receta)

    if data.orden_examen:
        orden = OrdenExamen(id_atencion=atencion.id_atencion, observaciones=data.orden_examen.observaciones)
        orden.detalles = [
            OrdenExamenDetalle(id_tipo_examen=d.id_tipo_examen, indicaciones=d.indicaciones)
            for d in data.orden_examen.detalles
        ]
        db.add(orden)

    db.add_all(
        Derivacion(id_atencion=atencion.id_atencion, id_destino=d.id_destino, prioridad=d.prioridad, motivo=d.motivo)
        for d in data.derivaciones_detalle
    )

    if data.marcar_atendida:
        cita.id_estado_cita = ESTADO_ATENDIDA

    try:
        db.commit()
    except IntegrityError:
        # Dos envíos simultáneos del mismo dispositivo: el otro ya la guardó.
        db.rollback()
        previa = db.query(AtencionClinica).filter(AtencionClinica.uuid_cliente == data.uuid_cliente).first()
        if previa:
            response.status_code = status.HTTP_200_OK
            return previa
        raise HTTPException(
            status.HTTP_409_CONFLICT,
            f"Ya existe una atención clínica registrada para la cita {data.id_cita}.",
        ) from None
    db.refresh(atencion)
    return atencion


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


"""
routers/pacientes.py — Endpoints de Pacientes, Búsqueda y Fichas Clínicas con RBAC.

Rutas:
  - GET  /pacientes/buscar             -> Búsqueda de pacientes por RUT o Nombre con ilike
  - GET  /pacientes/{id_paciente}/historial -> Historial clínico completo (JOIN AtencionClinica + Cita)
  - GET  /pacientes/{id_paciente}      -> Datos personales y demográficos completos
  - GET  /pacientes/                   -> Listado paginado
  - POST /pacientes/                   -> Registrar nuevo paciente
"""
from datetime import date, datetime
from typing import Optional
from fastapi import APIRouter, Depends, HTTPException, Query, status
from sqlalchemy.orm import Session, joinedload
from sqlalchemy import or_, func

import models.paciente as models
from models.cita import Cita
from models.atencion_clinica import AtencionClinica
import schemas.paciente as schemas
from acceso_paciente import (
    cambiar_estado_acceso_portal_paciente,
    habilitar_acceso_portal_paciente,
)
from cognito_admin import CognitoAdmin, get_cognito_admin
from database import get_db
from dependencies import ROL_SECRETARIA, ROLES_CLINICOS, ROLES_PERSONAL, require_roles

# RBAC: búsqueda, ficha demográfica e inscripción → personal (Secretaria + Matrona).
#       El historial clínico agrega una restricción adicional sólo para rol clínico.
router = APIRouter(
    prefix="/pacientes",
    tags=["Pacientes"],
    dependencies=[Depends(require_roles(ROLES_PERSONAL))],
)


# ── POST /pacientes/ ──────────────────────────────────────────────────────────

@router.post("/", response_model=schemas.PacienteResponse, status_code=status.HTTP_201_CREATED)
def crear_paciente(paciente: schemas.PacienteCreate, db: Session = Depends(get_db)):
    """Registra un nuevo paciente en el programa materno-infantil."""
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
        id_sector=paciente.id_sector,
        id_prevision=paciente.id_prevision,
        id_estado_civil=paciente.id_estado_civil,
        id_comuna=paciente.id_comuna,
    )
    db.add(nuevo_paciente)
    db.commit()
    db.refresh(nuevo_paciente)
    return nuevo_paciente


# ── GET /pacientes/ ───────────────────────────────────────────────────────────

@router.get("/", response_model=list[schemas.PacienteResponse])
def obtener_pacientes(
    skip: int = 0,
    limit: int = 100,
    db: Session = Depends(get_db),
):
    """Retorna el listado paginado de pacientes con sus catálogos asociados."""
    return (
        db.query(models.Paciente)
        .options(
            joinedload(models.Paciente.sector),
            joinedload(models.Paciente.prevision),
            joinedload(models.Paciente.comuna),
            joinedload(models.Paciente.estado_civil),
        )
        .offset(skip)
        .limit(limit)
        .all()
    )


# ── GET /pacientes/buscar ─────────────────────────────────────────────────────
# CRÍTICO: Debe ubicarse ANTES de /{id_paciente} para evitar colisión de rutas en FastAPI

@router.get("/buscar", response_model=list[schemas.PacienteBusquedaResponse])
def buscar_pacientes(
    q: Optional[str] = Query(
        default="",
        description="Término de búsqueda: RUT (parcial o exacto), Nombres o Apellidos",
    ),
    db: Session = Depends(get_db),
):
    """
    Búsqueda de pacientes por coincidencia en RUT, Nombres o Apellidos usando ilike.
    Retorna la lista de pacientes encontrados y la fecha de su última atención registrada.
    """
    query = (
        db.query(models.Paciente)
        .options(
            joinedload(models.Paciente.sector),
            joinedload(models.Paciente.prevision),
            joinedload(models.Paciente.comuna),
            joinedload(models.Paciente.estado_civil),
        )
    )

    clean_q = q.strip() if q else ""

    if clean_q:
        # Búsqueda tolerante a RUT con o sin puntos/guion
        rut_clean = clean_q.replace(".", "").replace("-", "")
        search_pattern = f"%{clean_q}%"
        rut_pattern = f"%{rut_clean}%"

        query = query.filter(
            or_(
                models.Paciente.rut.ilike(search_pattern),
                models.Paciente.rut.ilike(rut_pattern),
                models.Paciente.nombres.ilike(search_pattern),
                models.Paciente.apellidos.ilike(search_pattern),
                (models.Paciente.nombres + " " + models.Paciente.apellidos).ilike(search_pattern),
            )
        )

    pacientes = query.order_by(models.Paciente.apellidos.asc()).limit(50).all()

    resultados = []
    for pac in pacientes:
        # Obtener la atención clínica más reciente asociada al paciente
        ultima_atencion_obj = (
            db.query(AtencionClinica)
            .join(Cita, AtencionClinica.id_cita == Cita.id_cita)
            .filter(Cita.paciente_id == pac.id_paciente)
            .order_by(AtencionClinica.fecha_registro.desc())
            .first()
        )

        total_atenciones = (
            db.query(AtencionClinica)
            .join(Cita, AtencionClinica.id_cita == Cita.id_cita)
            .filter(Cita.paciente_id == pac.id_paciente)
            .count()
        )

        fecha_ult = None
        if ultima_atencion_obj:
            if ultima_atencion_obj.fecha_registro:
                fecha_ult = ultima_atencion_obj.fecha_registro
            elif ultima_atencion_obj.cita:
                fecha_ult = ultima_atencion_obj.cita.fecha_cita
        else:
            # Si no hay AtencionClinica aún, revisar si tiene citas registradas
            ultima_cita = (
                db.query(Cita)
                .filter(Cita.paciente_id == pac.id_paciente)
                .order_by(Cita.fecha_cita.desc())
                .first()
            )
            if ultima_cita:
                fecha_ult = ultima_cita.fecha_cita

        resultados.append(
            schemas.PacienteBusquedaResponse(
                id_paciente=pac.id_paciente,
                rut=pac.rut,
                nombres=pac.nombres,
                apellidos=pac.apellidos,
                fecha_nacimiento=pac.fecha_nacimiento,
                telefono=pac.telefono,
                email=pac.email,
                direccion=pac.direccion,
                id_sector=pac.id_sector,
                id_prevision=pac.id_prevision,
                id_estado_civil=pac.id_estado_civil,
                id_comuna=pac.id_comuna,
                fecha_ingreso_programa=pac.fecha_ingreso_programa,
                sector=pac.sector,
                prevision=pac.prevision,
                comuna=pac.comuna,
                estado_civil=pac.estado_civil,
                ultima_atencion=fecha_ult,
                total_atenciones=total_atenciones,
                estado_ficha="Activa" if total_atenciones > 0 or pac.fecha_ingreso_programa else "Pasiva",
            )
        )

    return resultados


# ── GET /pacientes/{id_paciente}/historial ────────────────────────────────────
# Retorna el historial clínico completo del paciente (JOIN AtencionClinica + Cita)

@router.get(
    "/{id_paciente}/historial",
    response_model=list[schemas.HistorialAtencionResponse],
    dependencies=[Depends(require_roles(ROLES_CLINICOS))],  # Datos clínicos → sólo Matrona
)
def obtener_historial_paciente(
    id_paciente: int,
    db: Session = Depends(get_db),
):
    """
    Retorna la lista de todas las atenciones clínicas del paciente ordenadas cronológicamente.
    Realiza un JOIN estricto entre AtencionClinica y Cita filtrando por id_paciente.
    """
    paciente = db.query(models.Paciente).filter(models.Paciente.id_paciente == id_paciente).first()
    if not paciente:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail=f"Paciente con ID {id_paciente} no encontrado en el sistema.",
        )

    # Consulta AtencionClinica JOIN Cita con todas las atenciones registradas del paciente
    atenciones = (
        db.query(AtencionClinica)
        .join(Cita, AtencionClinica.id_cita == Cita.id_cita)
        .filter(Cita.paciente_id == id_paciente)
        .order_by(AtencionClinica.fecha_registro.desc())
        .all()
    )

    resultado = []
    for at in atenciones:
        prof = at.cita.profesional if at.cita else None
        prof_nombre = f"{prof.nombres} {prof.apellidos}" if prof else "Profesional no asignado"
        prof_esp = (
            prof.especialidad.nombre
            if (prof and hasattr(prof, "especialidad") and prof.especialidad)
            else "Atención Primaria"
        )
        estado_nombre = (
            at.cita.estado_cita.nombre
            if (at.cita and at.cita.estado_cita)
            else "Atendida"
        )

        fecha_at = at.fecha_registro or (at.cita.fecha_cita if at.cita else None)

        resultado.append(
            schemas.HistorialAtencionResponse(
                id_atencion=at.id_atencion,
                id_cita=at.id_cita,
                fecha_atencion=fecha_at,
                hora_cita=at.cita.hora_cita if at.cita else None,
                motivo_consulta=at.motivo_consulta,
                anamnesis_actual=at.anamnesis_actual,
                diagnostico_principal=at.diagnostico_principal,
                derivaciones=at.derivaciones,
                ordenes_examen=at.ordenes_examen,
                receta_medica=at.receta_medica,
                indicaciones=at.indicaciones,
                profesional_nombre=prof_nombre,
                profesional_especialidad=prof_esp,
                estado_cita=estado_nombre,
            )
        )

    return resultado


# ── GET /pacientes/{id_paciente} ──────────────────────────────────────────────
# Retorna todos los datos demográficos y personales para la Ficha Clínica

@router.get("/{id_paciente}", response_model=schemas.PacienteResponse)
def obtener_paciente(
    id_paciente: int,
    db: Session = Depends(get_db),
):
    """
    Retorna los datos personales, demográficos y catálogos asociados (Sector, Previsión, Comuna, Estado Civil)
    para la Ficha Clínica de acceso público a todo el personal.
    """
    paciente = (
        db.query(models.Paciente)
        .options(
            joinedload(models.Paciente.sector),
            joinedload(models.Paciente.prevision),
            joinedload(models.Paciente.comuna),
            joinedload(models.Paciente.estado_civil),
            joinedload(models.Paciente.usuario),
        )
        .filter(models.Paciente.id_paciente == id_paciente)
        .first()
    )
    if not paciente:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail=f"Paciente con ID {id_paciente} no encontrado.",
        )
    return paciente


# ── Acceso al Portal de Pacientes (Secretaría / SOME) ─────────────────────────

@router.post(
    "/{id_paciente}/acceso-portal",
    response_model=schemas.CuentaPortalPacienteInline,
    status_code=status.HTTP_201_CREATED,
    dependencies=[Depends(require_roles([ROL_SECRETARIA]))],
    summary="Habilitar acceso de un paciente al Portal de Pacientes (Cognito + BD)",
)
def habilitar_acceso_portal(
    id_paciente: int,
    datos: schemas.HabilitarPortalPacienteRequest,
    db: Session = Depends(get_db),
    cognito: CognitoAdmin = Depends(get_cognito_admin),
):
    return habilitar_acceso_portal_paciente(
        db=db,
        id_paciente=id_paciente,
        email=datos.email,
        cognito=cognito,
    )


@router.patch(
    "/{id_paciente}/acceso-portal/estado",
    response_model=schemas.CuentaPortalPacienteInline,
    dependencies=[Depends(require_roles([ROL_SECRETARIA]))],
    summary="Habilitar o deshabilitar el acceso al portal de un paciente",
)
def cambiar_estado_acceso_portal(
    id_paciente: int,
    datos: schemas.CambiarEstadoPortalPacienteRequest,
    db: Session = Depends(get_db),
    cognito: CognitoAdmin = Depends(get_cognito_admin),
):
    return cambiar_estado_acceso_portal_paciente(
        db=db,
        id_paciente=id_paciente,
        activo=datos.activo,
        cognito=cognito,
    )

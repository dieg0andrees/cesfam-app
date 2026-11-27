"""
routers/portal_paciente.py — Endpoints del Portal del Paciente (/mi-salud).

Seguridad y privacidad:
  - Todas las rutas exigen rol `Paciente` y ficha vinculada (`get_current_paciente`).
  - Cada consulta filtra estrictamente por `paciente.id_paciente` desde el servidor
    (nunca acepta un id_paciente desde el cliente).
  - Las atenciones clínicas nunca exponen `anamnesis_actual`.
  - La anulación de cita sólo permite anular citas propias en estado `Agendada` (1)
    cuya fecha/hora aún no haya pasado (zona horaria America/Santiago), pasando a
    estado `Anulada` (6) para liberar el bloque horario.
"""
from datetime import date, datetime
from zoneinfo import ZoneInfo, ZoneInfoNotFoundError

from fastapi import APIRouter, Depends, HTTPException, status
from sqlalchemy.orm import Session, joinedload

from database import get_db
from dependencies import ROLES_PACIENTE, get_current_paciente, require_roles
from models.atencion_clinica import AtencionClinica
from models.catalogos import Comuna, EstadoCivil
from models.cita import Cita
from models.derivacion import Derivacion
from models.orden_examen import OrdenExamen, OrdenExamenDetalle
from models.paciente import Paciente
from models.profesional import Profesional
from models.receta import Receta, RecetaDetalle
from routers.admin.parametros import obtener_o_crear_parametros
from routers.catalogos import DatosCesfamResponse
from schemas.portal_paciente import (
    BoxResumenPaciente,
    CatalogosPerfilPacienteResponse,
    CitaPacienteResponse,
    CitasPacienteListadoResponse,
    ConsultaPacienteResponse,
    DerivacionPaciente,
    EstadoCitaPaciente,
    OrdenExamenDetallePaciente,
    OrdenExamenPaciente,
    PerfilPacienteResponse,
    PerfilPacienteUpdate,
    ProfesionalResumenPaciente,
    RecetaDetallePaciente,
    RecetaPaciente,
    ResumenPortalPacienteResponse,
)

router = APIRouter(
    prefix="/mi-salud",
    tags=["Portal Paciente"],
    dependencies=[Depends(require_roles(ROLES_PACIENTE))],
)

ESTADO_AGENDADA = 1
ESTADO_ANULADA = 6
ESTADOS_ACTIVOS = (1, 2, 3)  # Agendada, Recepcionada, En consulta


# ─── Helpers de fecha/hora (America/Santiago) ──────────────────────────────────

def _ahora_cesfam() -> datetime:
    try:
        return datetime.now(ZoneInfo("America/Santiago"))
    except ZoneInfoNotFoundError:
        return datetime.now()


def _minutos_de_hora(hora_str: str | None) -> int | None:
    if not hora_str:
        return None
    partes = hora_str.strip().split(":")
    if len(partes) < 2:
        return None
    try:
        return int(partes[0]) * 60 + int(partes[1])
    except ValueError:
        return None


def _cita_en_pasado(fecha_cita: date, hora_cita: str | None, ahora: datetime) -> bool:
    hoy = ahora.date()
    if fecha_cita < hoy:
        return True
    if fecha_cita > hoy:
        return False
    min_cita = _minutos_de_hora(hora_cita)
    if min_cita is None:
        return False
    return min_cita < (ahora.hour * 60 + ahora.minute)


def _serializar_profesional(prof: Profesional | None) -> ProfesionalResumenPaciente | None:
    if prof is None:
        return None
    return ProfesionalResumenPaciente(
        id_profesional=prof.id_profesional,
        rut=prof.rut,
        nombres=prof.nombres,
        apellidos=prof.apellidos,
        especialidad=prof.especialidad.nombre if prof.especialidad else "Matrona",
    )


def _serializar_cita(cita: Cita, ahora: datetime) -> CitaPacienteResponse:
    en_pasado = _cita_en_pasado(cita.fecha_cita, cita.hora_cita, ahora)
    puede_anular = cita.id_estado_cita == ESTADO_AGENDADA and not en_pasado
    return CitaPacienteResponse(
        id_cita=cita.id_cita,
        fecha_cita=cita.fecha_cita,
        hora_cita=cita.hora_cita,
        id_estado_cita=cita.id_estado_cita,
        estado_cita=(
            EstadoCitaPaciente.model_validate(cita.estado_cita)
            if cita.estado_cita is not None
            else None
        ),
        profesional=_serializar_profesional(cita.profesional),
        box=BoxResumenPaciente.model_validate(cita.box) if cita.box is not None else None,
        tiene_atencion=cita.atencion is not None,
        puede_anular=puede_anular,
    )


def _cargar_citas_paciente(db: Session, id_paciente: int) -> list[Cita]:
    return (
        db.query(Cita)
        .options(
            joinedload(Cita.estado_cita),
            joinedload(Cita.profesional).joinedload(Profesional.especialidad),
            joinedload(Cita.box),
            joinedload(Cita.atencion),
        )
        .filter(Cita.paciente_id == id_paciente)
        .all()
    )


# ─── Datos del CESFAM (para encabezado e impresión de documentos) ──────────────

@router.get("/cesfam", response_model=DatosCesfamResponse, summary="Datos del CESFAM para el portal paciente")
def obtener_cesfam_paciente(db: Session = Depends(get_db)):
    return obtener_o_crear_parametros(db)


# ─── Perfil personal y edición de contacto ─────────────────────────────────────

@router.get("/perfil", response_model=PerfilPacienteResponse, summary="Datos personales y afiliación del paciente")
def obtener_perfil(
    paciente: Paciente = Depends(get_current_paciente),
    db: Session = Depends(get_db),
):
    ficha = (
        db.query(Paciente)
        .options(
            joinedload(Paciente.sector),
            joinedload(Paciente.prevision),
            joinedload(Paciente.comuna).joinedload(Comuna.region),
            joinedload(Paciente.estado_civil),
        )
        .filter(Paciente.id_paciente == paciente.id_paciente)
        .first()
    )
    if ficha is None:
        raise HTTPException(status.HTTP_404_NOT_FOUND, "Ficha de paciente no encontrada.")
    return ficha


@router.get(
    "/catalogos-perfil",
    response_model=CatalogosPerfilPacienteResponse,
    summary="Comunas y estados civiles disponibles para actualizar el perfil",
)
def obtener_catalogos_perfil(db: Session = Depends(get_db)):
    comunas = (
        db.query(Comuna)
        .options(joinedload(Comuna.region))
        .order_by(Comuna.nombre.asc())
        .all()
    )
    estados_civiles = db.query(EstadoCivil).order_by(EstadoCivil.nombre.asc()).all()
    return {"comunas": comunas, "estados_civiles": estados_civiles}


@router.patch("/perfil", response_model=PerfilPacienteResponse, summary="Actualizar datos de contacto del paciente")
def actualizar_perfil(
    datos: PerfilPacienteUpdate,
    paciente: Paciente = Depends(get_current_paciente),
    db: Session = Depends(get_db),
):
    ficha = db.get(Paciente, paciente.id_paciente)
    if ficha is None:
        raise HTTPException(status.HTTP_404_NOT_FOUND, "Ficha de paciente no encontrada.")

    if datos.id_comuna is not None and db.get(Comuna, datos.id_comuna) is None:
        raise HTTPException(status.HTTP_422_UNPROCESSABLE_ENTITY, "La comuna seleccionada no existe.")
    if datos.id_estado_civil is not None and db.get(EstadoCivil, datos.id_estado_civil) is None:
        raise HTTPException(status.HTTP_422_UNPROCESSABLE_ENTITY, "El estado civil seleccionado no existe.")

    campos_enviados = datos.model_fields_set
    if "telefono" in campos_enviados:
        ficha.telefono = datos.telefono
    if "direccion" in campos_enviados:
        ficha.direccion = datos.direccion
    if "id_comuna" in campos_enviados:
        ficha.id_comuna = datos.id_comuna
    if "id_estado_civil" in campos_enviados:
        ficha.id_estado_civil = datos.id_estado_civil

    db.commit()
    return obtener_perfil(paciente=paciente, db=db)


# ─── Resumen (Dashboard Home) ──────────────────────────────────────────────────

@router.get("/resumen", response_model=ResumenPortalPacienteResponse, summary="Resumen general del portal paciente")
def obtener_resumen(
    paciente: Paciente = Depends(get_current_paciente),
    db: Session = Depends(get_db),
):
    ahora = _ahora_cesfam()
    citas = _cargar_citas_paciente(db, paciente.id_paciente)

    futuras = sorted(
        [
            c
            for c in citas
            if c.id_estado_cita in ESTADOS_ACTIVOS and not _cita_en_pasado(c.fecha_cita, c.hora_cita, ahora)
        ],
        key=lambda c: (c.fecha_cita, c.hora_cita or ""),
    )

    atenciones = (
        db.query(AtencionClinica)
        .join(Cita, AtencionClinica.id_cita == Cita.id_cita)
        .options(joinedload(AtencionClinica.receta).joinedload(Receta.detalles))
        .filter(Cita.paciente_id == paciente.id_paciente)
        .all()
    )
    ids_atencion = [a.id_atencion for a in atenciones]

    ordenes_ids: set[int] = set()
    derivaciones_ids: set[int] = set()
    if ids_atencion:
        ordenes_ids = {
            r[0]
            for r in db.query(OrdenExamen.id_atencion)
            .filter(OrdenExamen.id_atencion.in_(ids_atencion))
            .all()
        }
        derivaciones_ids = {
            r[0]
            for r in db.query(Derivacion.id_atencion)
            .filter(Derivacion.id_atencion.in_(ids_atencion))
            .distinct()
            .all()
        }

    recetas_count = sum(
        1
        for a in atenciones
        if (a.receta is not None and len(a.receta.detalles) > 0) or bool((a.receta_medica or "").strip())
    )
    ordenes_count = sum(
        1
        for a in atenciones
        if a.id_atencion in ordenes_ids or bool((a.ordenes_examen or "").strip())
    )
    derivaciones_count = sum(
        1
        for a in atenciones
        if a.id_atencion in derivaciones_ids or bool((a.derivaciones or "").strip())
    )

    return ResumenPortalPacienteResponse(
        proxima_cita=_serializar_cita(futuras[0], ahora) if futuras else None,
        citas_futuras_count=len(futuras),
        consultas_realizadas_count=len(atenciones),
        recetas_count=recetas_count,
        ordenes_count=ordenes_count,
        derivaciones_count=derivaciones_count,
    )


# ─── Citas futuras y anteriores + Anulación ────────────────────────────────────

@router.get("/citas", response_model=CitasPacienteListadoResponse, summary="Listar citas futuras y anteriores del paciente")
def listar_citas_paciente(
    paciente: Paciente = Depends(get_current_paciente),
    db: Session = Depends(get_db),
):
    ahora = _ahora_cesfam()
    citas = _cargar_citas_paciente(db, paciente.id_paciente)

    proximas: list[Cita] = []
    anteriores: list[Cita] = []
    for c in citas:
        es_futura_activa = c.id_estado_cita in ESTADOS_ACTIVOS and not _cita_en_pasado(
            c.fecha_cita, c.hora_cita, ahora
        )
        if es_futura_activa:
            proximas.append(c)
        else:
            anteriores.append(c)

    proximas.sort(key=lambda c: (c.fecha_cita, c.hora_cita or ""))
    anteriores.sort(key=lambda c: (c.fecha_cita, c.hora_cita or ""), reverse=True)

    return CitasPacienteListadoResponse(
        proximas=[_serializar_cita(c, ahora) for c in proximas],
        anteriores=[_serializar_cita(c, ahora) for c in anteriores],
    )


@router.patch(
    "/citas/{id_cita}/anular",
    response_model=CitaPacienteResponse,
    summary="Anular una cita futura agendada del paciente",
)
def anular_cita_paciente(
    id_cita: int,
    paciente: Paciente = Depends(get_current_paciente),
    db: Session = Depends(get_db),
):
    cita = (
        db.query(Cita)
        .options(
            joinedload(Cita.estado_cita),
            joinedload(Cita.profesional).joinedload(Profesional.especialidad),
            joinedload(Cita.box),
            joinedload(Cita.atencion),
        )
        .filter(Cita.id_cita == id_cita, Cita.paciente_id == paciente.id_paciente)
        .first()
    )
    if cita is None:
        raise HTTPException(status.HTTP_404_NOT_FOUND, "Cita no encontrada.")

    if cita.id_estado_cita == ESTADO_ANULADA:
        raise HTTPException(status.HTTP_409_CONFLICT, "Esta cita ya se encuentra anulada.")

    if cita.id_estado_cita != ESTADO_AGENDADA:
        estado_txt = cita.estado_cita.nombre if cita.estado_cita else "en curso o finalizada"
        raise HTTPException(
            status.HTTP_422_UNPROCESSABLE_ENTITY,
            f"Sólo puede anular citas en estado Agendada (estado actual: {estado_txt}).",
        )

    ahora = _ahora_cesfam()
    if _cita_en_pasado(cita.fecha_cita, cita.hora_cita, ahora):
        raise HTTPException(
            status.HTTP_422_UNPROCESSABLE_ENTITY,
            "No es posible anular una cita cuya fecha u hora ya pasó.",
        )

    cita.id_estado_cita = ESTADO_ANULADA
    db.commit()
    db.expire_all()

    actualizada = (
        db.query(Cita)
        .options(
            joinedload(Cita.estado_cita),
            joinedload(Cita.profesional).joinedload(Profesional.especialidad),
            joinedload(Cita.box),
            joinedload(Cita.atencion),
        )
        .filter(Cita.id_cita == id_cita, Cita.paciente_id == paciente.id_paciente)
        .first()
    )
    return _serializar_cita(actualizada, _ahora_cesfam())


# ─── Consultas clínicas, Recetas, Órdenes de Examen y Derivaciones ─────────────

@router.get(
    "/consultas",
    response_model=list[ConsultaPacienteResponse],
    summary="Historial de consultas, indicaciones, recetas, órdenes y derivaciones (sin anamnesis)",
)
def listar_consultas_paciente(
    paciente: Paciente = Depends(get_current_paciente),
    db: Session = Depends(get_db),
):
    atenciones = (
        db.query(AtencionClinica)
        .join(Cita, AtencionClinica.id_cita == Cita.id_cita)
        .options(
            joinedload(AtencionClinica.cita).joinedload(Cita.estado_cita),
            joinedload(AtencionClinica.cita).joinedload(Cita.box),
            joinedload(AtencionClinica.cita)
            .joinedload(Cita.profesional)
            .joinedload(Profesional.especialidad),
            joinedload(AtencionClinica.receta)
            .joinedload(Receta.detalles)
            .joinedload(RecetaDetalle.farmaco),
        )
        .filter(Cita.paciente_id == paciente.id_paciente)
        .order_by(Cita.fecha_cita.desc(), Cita.hora_cita.desc(), AtencionClinica.id_atencion.desc())
        .all()
    )

    if not atenciones:
        return []

    ids_atencion = [a.id_atencion for a in atenciones]

    ordenes_por_atencion: dict[int, OrdenExamen] = {
        o.id_atencion: o
        for o in db.query(OrdenExamen)
        .options(joinedload(OrdenExamen.detalles).joinedload(OrdenExamenDetalle.tipo_examen))
        .filter(OrdenExamen.id_atencion.in_(ids_atencion))
        .all()
    }

    derivaciones_por_atencion: dict[int, list[Derivacion]] = {}
    for d in (
        db.query(Derivacion)
        .options(joinedload(Derivacion.destino))
        .filter(Derivacion.id_atencion.in_(ids_atencion))
        .order_by(Derivacion.id_derivacion.asc())
        .all()
    ):
        derivaciones_por_atencion.setdefault(d.id_atencion, []).append(d)

    respuesta: list[ConsultaPacienteResponse] = []
    for at in atenciones:
        cita = at.cita
        receta_out = None
        if at.receta is not None:
            receta_out = RecetaPaciente(
                id_receta=at.receta.id_receta,
                fecha_emision=at.receta.fecha_emision,
                observaciones=at.receta.observaciones,
                detalles=[
                    RecetaDetallePaciente(
                        id_detalle=det.id_detalle,
                        id_farmaco=det.id_farmaco,
                        nombre=det.farmaco.nombre if det.farmaco else f"Fármaco #{det.id_farmaco}",
                        presentacion=(
                            det.farmaco.presentacion
                            or det.farmaco.concentracion
                            or det.farmaco.forma_farmaceutica
                            if det.farmaco
                            else None
                        ),
                        dosis=det.dosis,
                        frecuencia=det.frecuencia,
                        duracion=det.duracion,
                        instrucciones=det.instrucciones,
                    )
                    for det in at.receta.detalles
                ],
            )

        orden_raw = ordenes_por_atencion.get(at.id_atencion)
        orden_out = None
        if orden_raw is not None:
            orden_out = OrdenExamenPaciente(
                id_orden=orden_raw.id_orden,
                fecha_emision=orden_raw.fecha_emision,
                observaciones=orden_raw.observaciones,
                detalles=[
                    OrdenExamenDetallePaciente(
                        id_detalle=det.id_detalle,
                        id_tipo_examen=det.id_tipo_examen,
                        nombre=(
                            det.tipo_examen.nombre
                            if det.tipo_examen
                            else f"Examen #{det.id_tipo_examen}"
                        ),
                        categoria=det.tipo_examen.categoria if det.tipo_examen else None,
                        indicaciones=det.indicaciones,
                    )
                    for det in orden_raw.detalles
                ],
            )

        derivs_out = [
            DerivacionPaciente(
                id_derivacion=d.id_derivacion,
                id_destino=d.id_destino,
                destino_nombre=d.destino.nombre if d.destino else f"Destino #{d.id_destino}",
                destino_tipo=d.destino.tipo if d.destino else None,
                prioridad=d.prioridad,
                motivo=d.motivo,
                fecha_registro=d.fecha_registro,
            )
            for d in derivaciones_por_atencion.get(at.id_atencion, [])
        ]

        respuesta.append(
            ConsultaPacienteResponse(
                id_atencion=at.id_atencion,
                id_cita=at.id_cita,
                fecha_cita=cita.fecha_cita if cita else None,
                hora_cita=cita.hora_cita if cita else None,
                fecha_atencion=at.fecha_registro or (cita.fecha_cita if cita else None),
                estado_cita=(
                    cita.estado_cita.nombre if (cita and cita.estado_cita) else "Atendida"
                ),
                profesional=_serializar_profesional(cita.profesional if cita else None),
                box=BoxResumenPaciente.model_validate(cita.box) if (cita and cita.box) else None,
                motivo_consulta=at.motivo_consulta,
                diagnostico_principal=at.diagnostico_principal,
                indicaciones=at.indicaciones,
                receta_medica=at.receta_medica,
                receta=receta_out,
                ordenes_examen=at.ordenes_examen,
                orden_examen=orden_out,
                derivaciones_texto=at.derivaciones,
                derivaciones=derivs_out,
            )
        )

    return respuesta

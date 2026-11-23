"""
schemas/cita.py — Schemas Pydantic de Cita.

FIX:
  - CitaCreate sobreescribe id_estado_cita con default=1 ("Agendada").
    El frontend puede omitirlo y el estado quedará correctamente asignado.
  - CitaResponse incluye estado_cita y sector del paciente anidados.
  - ActualizarEstadoCita es el body del PATCH /citas/{id}/estado.
"""
from datetime import date
from pydantic import BaseModel, ConfigDict
from schemas.paciente    import PacienteResponse
from schemas.profesional import ProfesionalResponse


# ── Schema auxiliar inline para EstadoCita ────────────────────────────────────

class EstadoCitaInline(BaseModel):
    id_estado_cita: int
    nombre:         str
    model_config = ConfigDict(from_attributes=True)


class BoxInline(BaseModel):
    """Box (sala) asignado a la cita, para mostrarlo y anunciarlo en el llamado."""
    id_box:    int
    codigo:    str
    nombre:    str
    ubicacion: str
    model_config = ConfigDict(from_attributes=True)


# ── Schemas de Cita ───────────────────────────────────────────────────────────

class CitaBase(BaseModel):
    """Campos compartidos entre Create y Response."""
    fecha_cita:     date
    hora_cita:      str
    paciente_id:    int
    profesional_id: int
    id_estado_cita: int | None = None
    id_box:         int | None = None   # opcional: box de atención


class CitaCreate(CitaBase):
    """
    Schema para crear una nueva cita.

    FIX: id_estado_cita tiene default=1 ("Agendada") a nivel de Pydantic.
    Si el frontend no lo envía, la cita se creará siempre como Agendada.
    """
    id_estado_cita: int = 1  # ← default explícito, sobreescribe el None de CitaBase


class CitaResponse(CitaBase):
    """
    Schema de respuesta enriquecido con relaciones anidadas.
    Permite al frontend construir la tabla sin peticiones adicionales.
    """
    id_cita:     int
    paciente:    PacienteResponse    | None = None
    profesional: ProfesionalResponse | None = None
    estado_cita: EstadoCitaInline    | None = None
    box:         BoxInline           | None = None

    model_config = ConfigDict(from_attributes=True)


# ── Schema para PATCH /citas/{id_cita}/estado ─────────────────────────────────

# Catálogo oficial de normalización: mapea nombres y strings a IDs numéricos
NOMBRE_A_ESTADO_ID = {
    "1": 1,
    "agendada": 1,
    "2": 2,
    "recepcionada": 2,
    "en sala": 2,
    "en_sala": 2,
    "3": 3,
    "en consulta": 3,
    "en_consulta": 3,
    "4": 4,
    "atendida": 4,
    "atendido": 4,
    "finalizada": 4,
    "5": 5,
    "no asiste": 5,
    "no_asiste": 5,
    "ausente": 5,
    "6": 6,
    "anulada": 6,
    "cancelada": 6,
}

from pydantic import model_validator
from typing import Optional, Union

class ActualizarEstadoCita(BaseModel):
    """
    Body esperado por el endpoint PATCH/PUT para cambiar el estado de una cita.
    Estandarizado para recibir entero (int), pero con normalización tolerante
    si se recibe 'nuevo_estado_id', 'id_estado_cita', 'estado' o strings.
    """
    nuevo_estado_id: int
    id_estado_cita: Optional[int] = None

    @model_validator(mode="before")
    @classmethod
    def normalizar_payload(cls, data):
        if not isinstance(data, dict):
            return data

        # Extraer valor de cualquiera de los campos comunes
        valor = data.get("nuevo_estado_id")
        if valor is None:
            valor = data.get("id_estado_cita")
        if valor is None:
            valor = data.get("estado")

        if valor is not None:
            if isinstance(valor, int):
                return {"nuevo_estado_id": valor, "id_estado_cita": valor}
            if isinstance(valor, str):
                v_clean = valor.strip().lower()
                if v_clean in NOMBRE_A_ESTADO_ID:
                    estado_num = NOMBRE_A_ESTADO_ID[v_clean]
                    return {"nuevo_estado_id": estado_num, "id_estado_cita": estado_num}
                if v_clean.isdigit():
                    estado_num = int(v_clean)
                    return {"nuevo_estado_id": estado_num, "id_estado_cita": estado_num}

        return data


class DisponibilidadDiaResponse(BaseModel):
    """Disponibilidad de bloques horarios para una matrona en una fecha dada."""
    fecha:                 date
    profesional_id:        int
    horas_ocupadas:        list[str]
    boxes_ocupados:        dict[str, list[int]]
    hora_inicio:           str
    hora_termino:          str
    duracion_cita_minutos: int

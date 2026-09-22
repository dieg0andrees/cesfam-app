from pydantic import BaseModel
from datetime import date
from schemas.paciente import PacienteResponse
from schemas.profesional import ProfesionalResponse

# Base con los datos comunes
class CitaBase(BaseModel):
    fecha_cita: date
    hora_cita: str
    paciente_id: int
    profesional_id: int


# Esquema para CREAR (recibe el JSON desde React)
class CitaCreate(CitaBase):
    pass

# Esquema para DEVOLVER (envía el JSON a React, incluye el ID generado por la BD)
class CitaResponse(CitaBase):
    id_cita: int
    paciente: PacienteResponse | None = None
    profesional: ProfesionalResponse | None = None

    class Config:
        from_attributes = True  # Permite que Pydantic lea el objeto de SQLAlchemy
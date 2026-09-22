from pydantic import BaseModel
from datetime import date

class PacienteBase(BaseModel):
    rut: str
    nombres: str
    apellidos: str
    fecha_nacimiento: date
    telefono: str | None = None
    email: str | None = None

class PacienteCreate(PacienteBase):
    pass

class PacienteResponse(PacienteBase):
    id_paciente: int

    class Config:
        from_attributes = True

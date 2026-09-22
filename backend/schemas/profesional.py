from pydantic import BaseModel

# --- Esquemas de Especialidad ---
class EspecialidadBase(BaseModel):
    nombre: str

class EspecialidadCreate(EspecialidadBase):
    pass

class EspecialidadResponse(EspecialidadBase):
    id_especialidad: int

    class Config:
        from_attributes = True


# --- Esquemas de Profesional ---
class ProfesionalBase(BaseModel):
    rut: str
    nombres: str
    apellidos: str
    especialidad_id: int

class ProfesionalCreate(ProfesionalBase):
    pass

class ProfesionalResponse(ProfesionalBase):
    id_profesional: int
    especialidad: EspecialidadResponse | None = None

    class Config:
        from_attributes = True

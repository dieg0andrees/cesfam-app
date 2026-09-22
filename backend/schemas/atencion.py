from pydantic import BaseModel, ConfigDict

class AtencionBase(BaseModel):
    id_cita: int
    motivo_consulta: str
    anamnesis_actual: str
    diagnostico_principal: str
    derivaciones: str | None = None
    ordenes_examen: str | None = None
    receta_medica: str | None = None


class AtencionCreate(AtencionBase):
    """
    Schema for creating a new clinical attention.
    """
    pass

class AtencionResponse(AtencionBase):
    """
    Schema for returning clinical attention details.
    """
    id_atencion: int

    # Configures Pydantic to read data from ORM objects (SQLAlchemy models)
    model_config = ConfigDict(from_attributes=True)

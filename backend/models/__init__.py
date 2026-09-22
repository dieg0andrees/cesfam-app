# Export all SQLAlchemy models so they are registered properly by Base.metadata
from database import Base
from models.cita import Cita
from models.atencion_clinica import AtencionClinica
from models.paciente import Paciente
from models.especialidad import Especialidad
from models.profesional import Profesional

__all__ = ["Base", "Cita", "AtencionClinica", "Paciente", "Especialidad", "Profesional"]



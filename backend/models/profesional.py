from sqlalchemy import Column, Integer, String, ForeignKey
from sqlalchemy.orm import relationship
from database import Base

class Profesional(Base):
    __tablename__ = "profesional"

    id_profesional = Column(Integer, primary_key=True, index=True)
    rut = Column(String, unique=True, index=True, nullable=False)
    nombres = Column(String, nullable=False)
    apellidos = Column(String, nullable=False)
    especialidad_id = Column(Integer, ForeignKey("especialidad.id_especialidad"))

    # Relaciones
    especialidad = relationship("Especialidad", back_populates="profesionales")
    citas = relationship("Cita", back_populates="profesional")

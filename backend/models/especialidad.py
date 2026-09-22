from sqlalchemy import Column, Integer, String
from sqlalchemy.orm import relationship
from database import Base

class Especialidad(Base):
    __tablename__ = "especialidad"

    id_especialidad = Column(Integer, primary_key=True, index=True)
    nombre = Column(String, unique=True, index=True, nullable=False)

    # Relación uno a muchos con Profesional
    profesionales = relationship("Profesional", back_populates="especialidad")

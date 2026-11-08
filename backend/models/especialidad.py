from sqlalchemy import Boolean, Column, Integer, String, true
from sqlalchemy.orm import relationship
from database import Base

class Especialidad(Base):
    __tablename__ = "especialidad"

    id_especialidad = Column(Integer, primary_key=True, index=True)
    nombre = Column(String, unique=True, index=True, nullable=False)

    # Mantenedor de administración (migración 002)
    descripcion = Column(String(255), nullable=True)
    activo = Column(Boolean, nullable=False, default=True, server_default=true())

    # Relación uno a muchos con Profesional
    profesionales = relationship("Profesional", back_populates="especialidad")

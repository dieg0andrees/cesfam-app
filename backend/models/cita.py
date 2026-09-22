from sqlalchemy import Column, Integer, String, Date, ForeignKey
from sqlalchemy.orm import relationship
from database import Base

class Cita(Base):
    __tablename__ = "cita"

    id_cita = Column(Integer, primary_key=True, index=True)
    fecha_cita = Column(Date)
    hora_cita = Column(String(5))
    paciente_id = Column(Integer, ForeignKey("paciente.id_paciente"))
    profesional_id = Column(Integer, ForeignKey("profesional.id_profesional"))
    
    # Relaciones
    paciente = relationship("Paciente", back_populates="citas")
    profesional = relationship("Profesional", back_populates="citas")
    # Establecemos la relación 1 a 1 con la Ficha de Atención
    atencion = relationship("AtencionClinica", back_populates="cita", uselist=False)
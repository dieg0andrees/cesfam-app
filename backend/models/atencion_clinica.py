from sqlalchemy import Column, Integer, String, Text, ForeignKey
from sqlalchemy.orm import relationship
from database import Base

class AtencionClinica(Base):
    __tablename__ = "atencion_clinica"

    id_atencion = Column(Integer, primary_key=True, index=True)
    
    # UNIQUE=True es lo que garantiza matemáticamente la relación 1 a 1 en la BD
    id_cita = Column(Integer, ForeignKey("cita.id_cita"), unique=True) 

    motivo_consulta = Column(String(255))
    anamnesis_actual = Column(Text)
    diagnostico_principal = Column(String(255))
    derivaciones = Column(String, nullable=True)
    ordenes_examen = Column(String, nullable=True)
    receta_medica = Column(String, nullable=True)

    # Relación inversa
    cita = relationship("Cita", back_populates="atencion")
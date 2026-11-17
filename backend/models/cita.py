"""
models/cita.py — Modelo Cita.

FIX:
  - id_estado_cita ahora tiene nullable=False y server_default='1'.
    Esto garantiza que NUNCA se guarde un NULL en esa columna,
    incluso si el ORM no le asigna valor explícitamente.
  - Se elimina default=None que causaba registros huérfanos.
"""
from sqlalchemy import Column, Integer, String, Date, ForeignKey
from sqlalchemy.orm import relationship
from database import Base


class Cita(Base):
    __tablename__ = "cita"

    id_cita        = Column(Integer, primary_key=True, index=True)
    fecha_cita     = Column(Date, nullable=False)
    hora_cita      = Column(String(5), nullable=False)  # Formato "HH:MM"

    # ── Llaves foráneas ────────────────────────────────────────────────────────
    paciente_id    = Column(Integer, ForeignKey("paciente.id_paciente"),    nullable=False)
    profesional_id = Column(Integer, ForeignKey("profesional.id_profesional"), nullable=False)
    id_estado_cita = Column(
        Integer,
        ForeignKey("estado_cita.id_estado_cita"),
        nullable=False,        # FIX: nunca NULL
        server_default="1",    # FIX: la BD asigna 1 ("Agendada") si el ORM no lo pone
    )

    # Box (sala) donde se atiende. Opcional: lo elige la secretaría al agendar (migración 002).
    id_box = Column(Integer, ForeignKey("box_atencion.id_box"), nullable=True)

    # ── Relaciones ─────────────────────────────────────────────────────────────
    paciente    = relationship("Paciente",    back_populates="citas")
    profesional = relationship("Profesional", back_populates="citas")
    estado_cita = relationship("EstadoCita",  back_populates="citas")
    box         = relationship("BoxAtencion")

    # Relación 1:1 con AtencionClinica (se mantiene igual)
    atencion = relationship("AtencionClinica", back_populates="cita", uselist=False)
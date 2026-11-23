"""
models/cita.py — Modelo Cita.

FIX:
  - id_estado_cita ahora tiene nullable=False y server_default='1'.
    Esto garantiza que NUNCA se guarde un NULL en esa columna,
    incluso si el ORM no le asigna valor explícitamente.
  - Se elimina default=None que causaba registros huérfanos.
"""
from sqlalchemy import Column, Integer, String, Date, ForeignKey, Index, text
from sqlalchemy.orm import relationship
from database import Base


class Cita(Base):
    __tablename__ = "cita"
    __table_args__ = (
        # Garantiza en BD que una matrona no tenga dos citas activas en el mismo bloque
        # (estados 5 = No asiste y 6 = Anulada liberan el horario).
        Index(
            "uq_cita_profesional_fecha_hora_activa",
            "profesional_id",
            "fecha_cita",
            "hora_cita",
            unique=True,
            sqlite_where=text("id_estado_cita NOT IN (5, 6)"),
            postgresql_where=text("id_estado_cita NOT IN (5, 6)"),
        ),
    )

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
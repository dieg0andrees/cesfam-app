"""
schemas/fechas.py — Fechas y horas guardadas por la base de datos.

Las columnas con server_default=func.now() (ej. atencion_clinica.fecha_registro) se
guardan en UTC. SQLite las devuelve SIN zona horaria ("2026-11-09 16:13:03"), y el
navegador las interpreta como hora de Chile: se veían 3 horas adelantadas (y, cerca de
medianoche, con el día siguiente). FechaHoraUTC las marca como UTC al responder, así el
frontend las convierte a la hora local correcta. En PostgreSQL ya vienen con zona
horaria y no se modifican.
"""
from datetime import datetime, timezone
from typing import Annotated

from pydantic import AfterValidator


def _como_utc(valor: datetime) -> datetime:
    return valor.replace(tzinfo=timezone.utc) if valor.tzinfo is None else valor


FechaHoraUTC = Annotated[datetime, AfterValidator(_como_utc)]

"""
migrations/004_disponibilidad_citas.py

Migración: índice único parcial en `cita` para impedir el doble agendamiento de una
misma matrona en el mismo bloque horario, incluso ante peticiones simultáneas de
varias secretarias.

Cambios:
  1. Resuelve colisiones históricas activas (si existen en la BD) sin perder datos:
     - Citas duplicadas SIN atención clínica asociada → pasan a estado 6 (Anulada).
     - Citas duplicadas CON atención clínica asociada → conservan su historial y
       estado, desplazando su `hora_cita` al siguiente minuto libre del mismo día.
  2. Crea el índice único parcial:
       uq_cita_profesional_fecha_hora_activa
       ON cita (profesional_id, fecha_cita, hora_cita)
       WHERE id_estado_cita NOT IN (5, 6)
     (Estados 5 = No asiste y 6 = Anulada liberan el horario.)

Características:
  - Idempotente: puede ejecutarse varias veces sin error.
  - SQLite (dev): crea respaldo .bak del archivo antes de modificarlo.
  - PostgreSQL (AWS RDS): todo en una transacción (todo o nada).

Uso (desde la carpeta backend/, con el venv activo):
    python migrations/004_disponibilidad_citas.py
"""
import os
import shutil
import sys
from datetime import datetime

BACKEND_DIR = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
sys.path.insert(0, BACKEND_DIR)

from sqlalchemy import inspect, text  # noqa: E402
from database import engine  # noqa: E402

NOMBRE_INDICE = "uq_cita_profesional_fecha_hora_activa"
ESTADO_ANULADA = 6


def _log(msg: str) -> None:
    print(f"[migración 004] {msg}")


def _siguiente_minuto_libre(hora_str: str, ocupadas: set[str]) -> str:
    """Busca el siguiente minuto libre (HH:MM) dentro del mismo día."""
    partes = (hora_str or "00:00").strip().split(":")
    base = int(partes[0]) * 60 + int(partes[1])
    for offset in range(1, 24 * 60):
        candidato = (base + offset) % (24 * 60)
        hhmm = f"{candidato // 60:02d}:{candidato % 60:02d}"
        if hhmm not in ocupadas:
            return hhmm
    raise RuntimeError(f"No se encontró un minuto libre para reubicar la hora {hora_str}.")


def _resolver_colisiones_existentes(conn) -> None:
    grupos = conn.execute(text(
        """
        SELECT profesional_id, fecha_cita, hora_cita
          FROM cita
         WHERE id_estado_cita NOT IN (5, 6)
         GROUP BY profesional_id, fecha_cita, hora_cita
        HAVING COUNT(*) > 1
        """
    )).fetchall()

    if not grupos:
        _log("No se encontraron colisiones activas en cita.")
        return

    anuladas = 0
    reubicadas = 0

    for prof_id, fecha_cita, hora_cita in grupos:
        # Prioriza conservar la cita que ya tiene atención clínica (y menor id_cita).
        filas = conn.execute(
            text(
                """
                SELECT c.id_cita, a.id_atencion
                  FROM cita c
                  LEFT JOIN atencion_clinica a ON a.id_cita = c.id_cita
                 WHERE c.profesional_id = :prof
                   AND c.fecha_cita = :fecha
                   AND c.hora_cita = :hora
                   AND c.id_estado_cita NOT IN (5, 6)
                 ORDER BY CASE WHEN a.id_atencion IS NOT NULL THEN 0 ELSE 1 END, c.id_cita ASC
                """
            ),
            {"prof": prof_id, "fecha": fecha_cita, "hora": hora_cita},
        ).fetchall()

        # Horas ocupadas del profesional en esa fecha para evitar nuevas colisiones al desplazar.
        ocupadas = {
            r[0]
            for r in conn.execute(
                text(
                    """
                    SELECT hora_cita FROM cita
                     WHERE profesional_id = :prof
                       AND fecha_cita = :fecha
                       AND id_estado_cita NOT IN (5, 6)
                    """
                ),
                {"prof": prof_id, "fecha": fecha_cita},
            ).fetchall()
        }

        # La primera cita conserva su bloque; las restantes se ajustan.
        for id_cita, id_atencion in filas[1:]:
            if id_atencion is None:
                conn.execute(
                    text("UPDATE cita SET id_estado_cita = :estado WHERE id_cita = :id"),
                    {"estado": ESTADO_ANULADA, "id": id_cita},
                )
                anuladas += 1
                _log(f"cita id={id_cita} (sin atención, {fecha_cita} {hora_cita}) marcada como Anulada.")
            else:
                nueva_hora = _siguiente_minuto_libre(hora_cita, ocupadas)
                ocupadas.add(nueva_hora)
                conn.execute(
                    text("UPDATE cita SET hora_cita = :hora WHERE id_cita = :id"),
                    {"hora": nueva_hora, "id": id_cita},
                )
                reubicadas += 1
                _log(
                    f"cita id={id_cita} (con atención id={id_atencion}, {fecha_cita}) "
                    f"reubicada de {hora_cita} a {nueva_hora} para preservar el historial."
                )

    _log(f"Colisiones resueltas: {anuladas} anulada(s), {reubicadas} reubicada(s).")


def main() -> None:
    insp = inspect(engine)
    if "cita" not in insp.get_table_names():
        _log("La tabla cita no existe todavía (create_all la creará con el índice).")
        return

    if engine.dialect.name == "sqlite":
        db_path = engine.url.database
        backup = f"{db_path}.bak-{datetime.now():%Y%m%d-%H%M%S}"
        shutil.copy2(db_path, backup)
        _log(f"Respaldo creado: {backup}")
    elif engine.dialect.name != "postgresql":
        raise RuntimeError(f"Dialecto no soportado por esta migración: {engine.dialect.name}")

    with engine.begin() as conn:  # transacción única
        _resolver_colisiones_existentes(conn)
        conn.execute(text(
            f"""
            CREATE UNIQUE INDEX IF NOT EXISTS {NOMBRE_INDICE}
            ON cita (profesional_id, fecha_cita, hora_cita)
            WHERE id_estado_cita NOT IN (5, 6)
            """
        ))
        _log(f"Índice único parcial {NOMBRE_INDICE} verificado/creado.")

    _log("Completada correctamente.")


if __name__ == "__main__":
    main()

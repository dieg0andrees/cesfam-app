"""
migrations/002_mantenedores_admin.py

Migración: columnas que necesitan los mantenedores del portal de administración
en tablas que ya existen. Las tablas NUEVAS no requieren migración:
create_all() las genera al iniciar la API.

Cambios:
  1. estado_cita: descripcion, color, activo (baja lógica, default TRUE).
     Backfill de descripción y color para los 6 estados oficiales (IDs 1-6).
  2. usuario_sistema: nombres, apellidos (mantenedor de Usuarios).
     Backfill desde el profesional vinculado, si la cuenta tiene uno.

Características:
  - Idempotente: sólo agrega las columnas que faltan y sólo completa valores NULL.
  - SQLite (dev): ALTER TABLE ADD COLUMN, con respaldo .bak del archivo antes.
  - PostgreSQL (AWS RDS): todo en una transacción (todo o nada).

Uso (desde la carpeta backend/, con el venv activo):
    python migrations/002_mantenedores_admin.py
"""
import os
import shutil
import sys
from datetime import datetime

BACKEND_DIR = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
sys.path.insert(0, BACKEND_DIR)

from sqlalchemy import inspect, text  # noqa: E402
from database import engine  # noqa: E402

# (tabla, columna, definición SQL válida en SQLite y PostgreSQL)
COLUMNAS_NUEVAS = [
    ("estado_cita", "descripcion", "VARCHAR(255)"),
    ("estado_cita", "color",       "VARCHAR(7)"),
    ("estado_cita", "activo",      "BOOLEAN NOT NULL DEFAULT TRUE"),
    ("usuario_sistema", "nombres",   "VARCHAR(100)"),
    ("usuario_sistema", "apellidos", "VARCHAR(100)"),
]

# Valores iniciales de los estados oficiales del flujo de atención (routers/citas.py).
ESTADOS_OFICIALES = {
    1: ("#f59e0b", "Cita programada; la paciente aún no llega al CESFAM."),
    2: ("#0ea5e9", "La secretaria confirmó la llegada de la paciente en sala de espera."),
    3: ("#8b5cf6", "La matrona llamó a la paciente e inició la atención en box."),
    4: ("#10b981", "La matrona finalizó la consulta."),
    5: ("#ef4444", "La paciente no se presentó a la hora agendada."),
    6: ("#64748b", "Cita cancelada o anulada."),
}
COLOR_POR_DEFECTO = "#64748b"


def _log(msg: str) -> None:
    print(f"[migración 002] {msg}")


def _columnas_faltantes(conn) -> list[tuple[str, str, str]]:
    insp = inspect(conn)
    tablas = set(insp.get_table_names())
    faltantes = []
    for tabla, columna, ddl in COLUMNAS_NUEVAS:
        if tabla not in tablas:
            continue  # BD nueva: create_all() creará la tabla completa
        if columna not in {c["name"] for c in insp.get_columns(tabla)}:
            faltantes.append((tabla, columna, ddl))
    return faltantes


def _backfill_estado_cita(conn) -> None:
    actualizados = 0
    for id_estado, (color, descripcion) in ESTADOS_OFICIALES.items():
        actualizados += conn.execute(
            text("UPDATE estado_cita SET color = :color WHERE id_estado_cita = :id AND color IS NULL"),
            {"color": color, "id": id_estado},
        ).rowcount
        conn.execute(
            text("UPDATE estado_cita SET descripcion = :d WHERE id_estado_cita = :id AND descripcion IS NULL"),
            {"d": descripcion, "id": id_estado},
        )
    # Estados creados fuera de los oficiales: color neutro para que el badge siempre se vea.
    actualizados += conn.execute(
        text("UPDATE estado_cita SET color = :color WHERE color IS NULL"),
        {"color": COLOR_POR_DEFECTO},
    ).rowcount
    if actualizados:
        _log(f"estado_cita: color asignado a {actualizados} registro(s)")


def _backfill_usuario_sistema(conn) -> None:
    """Completa nombres/apellidos vacíos con los del profesional vinculado."""
    resultado = conn.execute(text(
        """
        UPDATE usuario_sistema
           SET nombres   = (SELECT p.nombres   FROM profesional p WHERE p.id_usuario = usuario_sistema.id_usuario),
               apellidos = (SELECT p.apellidos FROM profesional p WHERE p.id_usuario = usuario_sistema.id_usuario)
         WHERE nombres IS NULL
           AND EXISTS (SELECT 1 FROM profesional p WHERE p.id_usuario = usuario_sistema.id_usuario)
        """
    ))
    if resultado.rowcount:
        _log(f"usuario_sistema: nombre completado desde el profesional en {resultado.rowcount} cuenta(s)")


def main() -> None:
    with engine.connect() as conn:
        faltantes = _columnas_faltantes(conn)

    if not faltantes:
        _log("No faltan columnas.")
    else:
        if engine.dialect.name == "sqlite":
            db_path = engine.url.database
            backup = f"{db_path}.bak-{datetime.now():%Y%m%d-%H%M%S}"
            shutil.copy2(db_path, backup)
            _log(f"Respaldo creado: {backup}")
        elif engine.dialect.name != "postgresql":
            raise RuntimeError(f"Dialecto no soportado por esta migración: {engine.dialect.name}")

    with engine.begin() as conn:  # transacción única
        for tabla, columna, ddl in faltantes:
            conn.execute(text(f"ALTER TABLE {tabla} ADD COLUMN {columna} {ddl}"))
            _log(f"{tabla}.{columna} agregada")

        tablas = set(inspect(conn).get_table_names())
        if "estado_cita" in tablas:
            _backfill_estado_cita(conn)
        if {"usuario_sistema", "profesional"} <= tablas:
            _backfill_usuario_sistema(conn)

    _log("Completada correctamente.")


if __name__ == "__main__":
    main()

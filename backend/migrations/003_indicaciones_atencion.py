"""
migrations/003_indicaciones_atencion.py

Migración: las indicaciones de tratamiento pasan a tener su propia columna.

Antes, al finalizar la consulta, las indicaciones se guardaban mezcladas con la
receta en atencion_clinica.receta_medica, con este formato:

    Prescripción:
    - Paracetamol (500 mg): 1 comp, cada 8 h, por 5 días
    Indicaciones: Reposo relativo y control en 7 días.

Por eso el historial las mostraba dentro de la tarjeta "Receta / Farmacología".

Cambios:
  1. atencion_clinica: columna indicaciones (TEXT).
  2. Backfill: en cada atención con indicaciones vacías, se separa el texto de
     receta_medica: lo que sigue a "Indicaciones: " pasa a indicaciones y en
     receta_medica quedan sólo los fármacos (sin el encabezado "Prescripción:").

Características:
  - Idempotente: sólo agrega la columna si falta y sólo procesa filas con indicaciones NULL.
  - SQLite (dev): respaldo .bak del archivo antes de modificarlo.
  - PostgreSQL (AWS RDS): todo en una transacción (todo o nada).

Uso (desde la carpeta backend/, con el venv activo):
    python migrations/003_indicaciones_atencion.py
"""
import os
import shutil
import sys
from datetime import datetime

BACKEND_DIR = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
sys.path.insert(0, BACKEND_DIR)

from sqlalchemy import inspect, text  # noqa: E402
from database import engine  # noqa: E402

ENCABEZADO_RECETA = "Prescripción:"
MARCA_INDICACIONES = "Indicaciones: "


def _log(msg: str) -> None:
    print(f"[migración 003] {msg}")


def separar_receta(texto: str) -> tuple[str | None, str | None]:
    """
    Separa el texto legacy de receta_medica en (receta, indicaciones).
    La primera línea que comienza con "Indicaciones: " marca el inicio de las
    indicaciones (las líneas de fármacos comienzan con "- ").
    """
    lineas = texto.split("\n")
    corte = next((i for i, linea in enumerate(lineas) if linea.startswith(MARCA_INDICACIONES)), None)
    if corte is None:
        receta_lineas, indicaciones = lineas, None
    else:
        receta_lineas = lineas[:corte]
        resto = "\n".join(lineas[corte:])[len(MARCA_INDICACIONES):]
        indicaciones = resto.strip() or None

    if receta_lineas and receta_lineas[0].strip() == ENCABEZADO_RECETA:
        receta_lineas = receta_lineas[1:]
    receta = "\n".join(receta_lineas).strip() or None
    return receta, indicaciones


def _backfill(conn) -> None:
    filas = conn.execute(text(
        "SELECT id_atencion, receta_medica FROM atencion_clinica "
        "WHERE indicaciones IS NULL AND receta_medica IS NOT NULL"
    )).fetchall()

    separadas = 0
    for id_atencion, receta_medica in filas:
        receta, indicaciones = separar_receta(receta_medica)
        if indicaciones is None and receta == receta_medica:
            continue  # nada que cambiar
        conn.execute(
            text("UPDATE atencion_clinica SET receta_medica = :r, indicaciones = :i WHERE id_atencion = :id"),
            {"r": receta, "i": indicaciones, "id": id_atencion},
        )
        separadas += 1
    _log(f"atencion_clinica: receta e indicaciones separadas en {separadas} atención(es)")


def main() -> None:
    insp = inspect(engine)
    if "atencion_clinica" not in insp.get_table_names():
        _log("La tabla atencion_clinica no existe todavía (create_all la creará completa).")
        return

    falta_columna = "indicaciones" not in {c["name"] for c in insp.get_columns("atencion_clinica")}

    if engine.dialect.name == "sqlite":
        db_path = engine.url.database
        backup = f"{db_path}.bak-{datetime.now():%Y%m%d-%H%M%S}"
        shutil.copy2(db_path, backup)
        _log(f"Respaldo creado: {backup}")
    elif engine.dialect.name != "postgresql":
        raise RuntimeError(f"Dialecto no soportado por esta migración: {engine.dialect.name}")

    with engine.begin() as conn:  # transacción única
        if falta_columna:
            conn.execute(text("ALTER TABLE atencion_clinica ADD COLUMN indicaciones TEXT"))
            _log("atencion_clinica.indicaciones agregada")
        else:
            _log("La columna atencion_clinica.indicaciones ya existe.")
        _backfill(conn)

    _log("Completada correctamente.")


if __name__ == "__main__":
    main()

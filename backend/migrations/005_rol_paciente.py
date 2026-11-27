"""
migrations/005_rol_paciente.py

Migración: inserta el rol de sistema `Paciente` en la tabla `rol_usuario` para
habilitar el Portal de Pacientes usando la columna existente `paciente.id_usuario`.

Cambios:
  1. Verifica si existe un rol `Paciente` (comparación insensible a mayúsculas).
     - Si no existe, lo inserta activo con su descripción.
     - Si existe pero estaba inactivo o sin descripción, lo deja activo.

Características:
  - Idempotente: puede ejecutarse varias veces sin duplicar filas ni fallar.
  - SQLite (dev): crea respaldo .bak del archivo antes de modificarlo.
  - PostgreSQL (AWS RDS): todo en una transacción (todo o nada).

Uso (desde la carpeta backend/, con el venv activo):
    python migrations/005_rol_paciente.py            # usa DATABASE_URL de .env (RDS) o SQLite local
    python migrations/005_rol_paciente.py --sqlite   # fuerza SQLite local (backend/cesfam.db)
"""
import os
import shutil
import sys
from datetime import datetime

BACKEND_DIR = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
sys.path.insert(0, BACKEND_DIR)

from sqlalchemy import create_engine, inspect, text  # noqa: E402

ROL_NOMBRE = "Paciente"
ROL_DESCRIPCION = (
    "Acceso al portal de pacientes para consultar citas, atenciones, "
    "recetas, órdenes de exámenes, derivaciones y datos de contacto."
)


def _log(msg: str) -> None:
    print(f"[migración 005] {msg}")


def _obtener_engine():
    if "--sqlite" in sys.argv:
        db_path = os.path.join(BACKEND_DIR, "cesfam.db").replace("\\", "/")
        _log(f"Modo --sqlite activado: {db_path}")
        return create_engine(f"sqlite:///{db_path}", connect_args={"check_same_thread": False})
    from database import engine  # noqa: E402
    return engine


def main() -> None:
    engine = _obtener_engine()
    insp = inspect(engine)
    if "rol_usuario" not in insp.get_table_names():
        _log("La tabla rol_usuario no existe todavía.")
        return

    if engine.dialect.name == "sqlite":
        db_path = engine.url.database
        backup = f"{db_path}.bak-{datetime.now():%Y%m%d-%H%M%S}"
        shutil.copy2(db_path, backup)
        _log(f"Respaldo creado: {backup}")
    elif engine.dialect.name != "postgresql":
        raise RuntimeError(f"Dialecto no soportado por esta migración: {engine.dialect.name}")

    columnas = {c["name"] for c in insp.get_columns("rol_usuario")}
    tiene_descripcion = "descripcion" in columnas
    tiene_activo = "activo" in columnas

    with engine.begin() as conn:
        existente = conn.execute(
            text("SELECT id_rol, nombre FROM rol_usuario WHERE LOWER(TRIM(nombre)) = :nombre"),
            {"nombre": ROL_NOMBRE.casefold()},
        ).fetchone()

        if existente is None:
            if tiene_descripcion and tiene_activo:
                conn.execute(
                    text(
                        """
                        INSERT INTO rol_usuario (nombre, descripcion, activo)
                        VALUES (:nombre, :descripcion, :activo)
                        """
                    ),
                    {"nombre": ROL_NOMBRE, "descripcion": ROL_DESCRIPCION, "activo": True},
                )
            else:
                conn.execute(
                    text("INSERT INTO rol_usuario (nombre) VALUES (:nombre)"),
                    {"nombre": ROL_NOMBRE},
                )
            _log(f'Rol "{ROL_NOMBRE}" insertado correctamente.')
        else:
            id_rol = existente[0]
            if tiene_descripcion and tiene_activo:
                conn.execute(
                    text(
                        """
                        UPDATE rol_usuario
                           SET activo = :activo,
                               descripcion = COALESCE(NULLIF(TRIM(descripcion), ''), :descripcion)
                         WHERE id_rol = :id_rol
                        """
                    ),
                    {"activo": True, "descripcion": ROL_DESCRIPCION, "id_rol": id_rol},
                )
            _log(f'Rol "{ROL_NOMBRE}" ya existía (id_rol={id_rol}); verificado como activo.')

    _log("Completada correctamente.")


if __name__ == "__main__":
    main()

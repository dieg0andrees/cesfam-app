"""
migrations/001_desacoplar_auth_cognito.py

Migración: desacoplar la autenticación del dominio clínico (inversión de FK).

Cambios:
  1. profesional.id_usuario  → FK a usuario_sistema (NULLABLE + UNIQUE)
  2. paciente.id_usuario     → FK a usuario_sistema (NULLABLE + UNIQUE)
  3. Backfill: los vínculos existentes usuario_sistema.id_profesional se
     trasladan a profesional.id_usuario (no se pierde ninguna relación).
  4. usuario_sistema: se eliminan hashed_password e id_profesional
     (las credenciales ahora viven en AWS Cognito).

Características:
  - Idempotente: puede ejecutarse varias veces sin efectos adversos.
  - SQLite (dev): reconstruye usuario_sistema (SQLite no permite DROP COLUMN
    sobre columnas con FK/UNIQUE) y genera un respaldo .bak del archivo antes.
  - PostgreSQL (AWS RDS): DDL transaccional (todo o nada).

Uso (desde la carpeta backend/, con el venv activo):
    python migrations/001_desacoplar_auth_cognito.py
"""
import os
import shutil
import sqlite3
import sys
from datetime import datetime

BACKEND_DIR = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
sys.path.insert(0, BACKEND_DIR)

from sqlalchemy import inspect, text  # noqa: E402
from database import engine  # noqa: E402

TABLAS_CLINICAS = ("profesional", "paciente")


def _log(msg: str) -> None:
    print(f"[migración 001] {msg}")


# ─── SQLite ────────────────────────────────────────────────────────────────────

def _sqlite_columns(cur: sqlite3.Cursor, table: str) -> set[str]:
    return {row[1] for row in cur.execute(f"PRAGMA table_info({table})")}


def _sqlite_pendiente(db_path: str) -> bool:
    """True si la BD aún requiere algún cambio de esta migración."""
    conn = sqlite3.connect(db_path)
    try:
        cur = conn.cursor()
        faltan_fk = any("id_usuario" not in _sqlite_columns(cur, t) for t in TABLAS_CLINICAS)
        sobran_cols = bool({"hashed_password", "id_profesional"} & _sqlite_columns(cur, "usuario_sistema"))
        indices = {row[0] for row in cur.execute("SELECT name FROM sqlite_master WHERE type = 'index'")}
        faltan_idx = any(f"ix_{t}_id_usuario" not in indices for t in TABLAS_CLINICAS)
        return faltan_fk or sobran_cols or faltan_idx
    finally:
        conn.close()


def _migrar_sqlite(db_path: str) -> None:
    if not _sqlite_pendiente(db_path):
        _log("La BD ya está actualizada; no hay cambios que aplicar.")
        return

    backup = f"{db_path}.bak-{datetime.now():%Y%m%d-%H%M%S}"
    shutil.copy2(db_path, backup)
    _log(f"Respaldo creado: {backup}")

    conn = sqlite3.connect(db_path, isolation_level=None)  # control manual de transacciones
    cur = conn.cursor()
    try:
        # Debe desactivarse FUERA de una transacción para poder reconstruir tablas.
        cur.execute("PRAGMA foreign_keys = OFF")
        cur.execute("BEGIN")

        # 1-2. Columna id_usuario en profesional y paciente
        for tabla in TABLAS_CLINICAS:
            if "id_usuario" not in _sqlite_columns(cur, tabla):
                cur.execute(
                    f"ALTER TABLE {tabla} ADD COLUMN id_usuario INTEGER "
                    f"REFERENCES usuario_sistema (id_usuario)"
                )
                _log(f"{tabla}.id_usuario agregada")
            cur.execute(
                f"CREATE UNIQUE INDEX IF NOT EXISTS ix_{tabla}_id_usuario ON {tabla} (id_usuario)"
            )

        cols_usuario = _sqlite_columns(cur, "usuario_sistema")

        # 3. Backfill de vínculos existentes
        if "id_profesional" in cols_usuario:
            cur.execute(
                """
                UPDATE profesional
                   SET id_usuario = (SELECT u.id_usuario FROM usuario_sistema u
                                      WHERE u.id_profesional = profesional.id_profesional)
                 WHERE id_usuario IS NULL
                   AND EXISTS (SELECT 1 FROM usuario_sistema u
                                WHERE u.id_profesional = profesional.id_profesional)
                """
            )
            _log(f"Vínculos profesional <- usuario trasladados: {cur.rowcount}")

        # 4. Reconstrucción de usuario_sistema sin hashed_password / id_profesional
        if {"hashed_password", "id_profesional"} & cols_usuario:
            cur.execute("DROP TABLE IF EXISTS usuario_sistema__new")
            cur.execute(
                """
                CREATE TABLE usuario_sistema__new (
                    id_usuario INTEGER NOT NULL,
                    email VARCHAR(150) NOT NULL,
                    activo BOOLEAN NOT NULL,
                    creado_en DATETIME DEFAULT CURRENT_TIMESTAMP,
                    id_rol INTEGER NOT NULL,
                    PRIMARY KEY (id_usuario),
                    FOREIGN KEY(id_rol) REFERENCES rol_usuario (id_rol)
                )
                """
            )
            cur.execute(
                """
                INSERT INTO usuario_sistema__new (id_usuario, email, activo, creado_en, id_rol)
                SELECT id_usuario, email, activo, creado_en, id_rol FROM usuario_sistema
                """
            )
            cur.execute("DROP TABLE usuario_sistema")
            cur.execute("ALTER TABLE usuario_sistema__new RENAME TO usuario_sistema")
            cur.execute("CREATE UNIQUE INDEX ix_usuario_sistema_email ON usuario_sistema (email)")
            cur.execute("CREATE INDEX ix_usuario_sistema_id_usuario ON usuario_sistema (id_usuario)")
            _log("usuario_sistema reconstruida (sin hashed_password ni id_profesional)")

        violaciones = cur.execute("PRAGMA foreign_key_check").fetchall()
        if violaciones:
            raise RuntimeError(f"Violaciones de integridad referencial: {violaciones}")

        cur.execute("COMMIT")
    except Exception:
        cur.execute("ROLLBACK")
        _log(f"ERROR: se revirtieron los cambios. El respaldo sigue en {backup}")
        raise
    finally:
        cur.execute("PRAGMA foreign_keys = ON")
        conn.close()


# ─── PostgreSQL ────────────────────────────────────────────────────────────────

def _migrar_postgres() -> None:
    with engine.begin() as conn:  # transacción única (DDL transaccional en PostgreSQL)
        insp = inspect(conn)

        for tabla in TABLAS_CLINICAS:
            cols = {c["name"] for c in insp.get_columns(tabla)}
            if "id_usuario" not in cols:
                conn.execute(text(
                    f"ALTER TABLE {tabla} ADD COLUMN id_usuario INTEGER "
                    f"REFERENCES usuario_sistema (id_usuario)"
                ))
                _log(f"{tabla}.id_usuario agregada")
            conn.execute(text(
                f"CREATE UNIQUE INDEX IF NOT EXISTS ix_{tabla}_id_usuario ON {tabla} (id_usuario)"
            ))

        cols_usuario = {c["name"] for c in insp.get_columns("usuario_sistema")}

        if "id_profesional" in cols_usuario:
            result = conn.execute(text(
                """
                UPDATE profesional p
                   SET id_usuario = u.id_usuario
                  FROM usuario_sistema u
                 WHERE u.id_profesional = p.id_profesional
                   AND p.id_usuario IS NULL
                """
            ))
            _log(f"Vínculos profesional <- usuario trasladados: {result.rowcount}")
            conn.execute(text("ALTER TABLE usuario_sistema DROP COLUMN id_profesional"))
            _log("usuario_sistema.id_profesional eliminada")

        if "hashed_password" in cols_usuario:
            conn.execute(text("ALTER TABLE usuario_sistema DROP COLUMN hashed_password"))
            _log("usuario_sistema.hashed_password eliminada")


# ─── Entrada ───────────────────────────────────────────────────────────────────

def main() -> None:
    tablas = set(inspect(engine).get_table_names())
    requeridas = {"usuario_sistema", *TABLAS_CLINICAS}
    if not requeridas <= tablas:
        _log(
            f"Faltan tablas {sorted(requeridas - tablas)}: BD nueva. "
            "Inicia la API y create_all() generará el esquema actualizado."
        )
        return

    dialecto = engine.dialect.name
    if dialecto == "sqlite":
        _migrar_sqlite(engine.url.database)
    elif dialecto == "postgresql":
        _migrar_postgres()
    else:
        raise RuntimeError(f"Dialecto no soportado por esta migración: {dialecto}")

    _log("Completada correctamente.")


if __name__ == "__main__":
    main()

"""
migrate_sqlite_to_rds.py — Migración completa de datos desde SQLite local a AWS RDS PostgreSQL.

Qué hace:
  1. Valida la conexión a PostgreSQL usando DATABASE_URL (desde backend/.env).
  2. Crea el esquema completo en PostgreSQL con Base.metadata.create_all()
     (incluye todas las tablas, FKs y el índice único parcial de cita).
  3. Copia las 24 tablas desde backend/cesfam.db en orden topológico de llaves
     foráneas, dentro de una única transacción (todo o nada).
  4. Convierte los tipos SQLite → PostgreSQL (Boolean 0/1, Date, DateTime UTC).
  5. Sincroniza todas las secuencias (SERIAL) de PostgreSQL al MAX(id) real
     para evitar colisiones de llaves primarias en futuros INSERT.
  6. Verifica que el conteo de filas coincida 1:1 en las 24 tablas.

Uso (desde la carpeta backend/, con el venv activo):
  python migrate_sqlite_to_rds.py --dry-run       # Valida SQLite sin tocar RDS
  python migrate_sqlite_to_rds.py                 # Migra a RDS (exige tablas vacías)
  python migrate_sqlite_to_rds.py --reset         # Limpia RDS (TRUNCATE CASCADE) y migra
  python migrate_sqlite_to_rds.py --verify-only   # Compara conteos SQLite vs RDS
"""
import argparse
import os
import re
import sqlite3
import sys
from datetime import date, datetime, timezone
from pathlib import Path
from typing import Any

from dotenv import load_dotenv
from sqlalchemy import Boolean, Date, DateTime, Integer, create_engine, text
from sqlalchemy.engine import make_url
from sqlalchemy.exc import OperationalError

BACKEND_DIR = Path(__file__).resolve().parent
sys.path.insert(0, str(BACKEND_DIR))

# Carga backend/.env antes de importar modelos
load_dotenv(BACKEND_DIR / ".env")

import models  # noqa: E402,F401 — registra los 24 modelos en Base.metadata
from database import Base  # noqa: E402


def _log(msg: str) -> None:
    print(f"[migrate_rds] {msg}")


def _convertir_valor(col, val: Any) -> Any:
    """Convierte valores crudos leídos desde SQLite al tipo esperado por PostgreSQL."""
    if val is None:
        return None

    col_type = col.type

    if isinstance(col_type, Boolean):
        if isinstance(val, bool):
            return val
        if isinstance(val, int):
            return bool(val)
        if isinstance(val, str):
            return val.strip().lower() in ("1", "true", "t", "yes")
        return bool(val)

    if isinstance(col_type, DateTime):
        if isinstance(val, datetime):
            dt = val
        else:
            raw = str(val).strip().replace("Z", "+00:00")
            dt = datetime.fromisoformat(raw)
        if col_type.timezone and dt.tzinfo is None:
            dt = dt.replace(tzinfo=timezone.utc)
        return dt

    if isinstance(col_type, Date):
        if isinstance(val, date) and not isinstance(val, datetime):
            return val
        raw = str(val).strip()[:10]
        return date.fromisoformat(raw)

    if isinstance(col_type, Integer):
        return int(val)

    return val


def leer_datos_sqlite(sqlite_path: Path) -> dict[str, list[dict[str, Any]]]:
    """Lee y convierte todas las filas de cada tabla registrada en Base.metadata."""
    if not sqlite_path.exists():
        raise FileNotFoundError(f"No se encontró la base SQLite: {sqlite_path}")

    conn = sqlite3.connect(sqlite_path)
    conn.row_factory = sqlite3.Row
    cur = conn.cursor()

    datos: dict[str, list[dict[str, Any]]] = {}
    try:
        for table in Base.metadata.sorted_tables:
            tname = table.name
            sqlite_cols = {r[1] for r in cur.execute(f'PRAGMA table_info("{tname}")').fetchall()}
            model_cols = [c for c in table.columns if c.name in sqlite_cols]
            missing = {c.name for c in table.columns} - sqlite_cols
            if missing:
                raise RuntimeError(
                    f"La tabla '{tname}' en SQLite no tiene las columnas {sorted(missing)}. "
                    "Ejecuta primero las migraciones locales (002, 003, 004)."
                )

            filas_raw = cur.execute(f'SELECT * FROM "{tname}"').fetchall()
            filas_conv = []
            for row in filas_raw:
                registro = {col.name: _convertir_valor(col, row[col.name]) for col in model_cols}
                filas_conv.append(registro)
            datos[tname] = filas_conv
    finally:
        conn.close()

    return datos


def asegurar_base_datos(database_url: str) -> None:
    """Si la base de datos destino no existe en PostgreSQL, intenta crearla desde la BD 'postgres'."""
    url = make_url(database_url)
    db_name = url.database
    if not db_name or db_name == "postgres":
        return
    if not re.match(r"^[A-Za-z_][A-Za-z0-9_]*$", db_name):
        raise RuntimeError(f"Nombre de base de datos no válido para creación automática: {db_name!r}")

    admin_url = url.set(database="postgres")
    admin_engine = create_engine(admin_url, isolation_level="AUTOCOMMIT", pool_pre_ping=True)
    try:
        with admin_engine.connect() as conn:
            existe = conn.execute(
                text("SELECT 1 FROM pg_database WHERE datname = :name"),
                {"name": db_name},
            ).scalar()
            if not existe:
                _log(f"La base '{db_name}' no existe todavía en RDS -> creándola...")
                conn.execute(text(f'CREATE DATABASE "{db_name}"'))
                _log(f"Base '{db_name}' creada correctamente.")
    finally:
        admin_engine.dispose()


def crear_engine_pg(database_url: str):
    if not database_url:
        raise RuntimeError(
            "DATABASE_URL no está configurada. Agrégala en backend/.env o pásala con --target."
        )
    if not database_url.startswith(("postgresql://", "postgresql+psycopg2://")):
        raise RuntimeError(
            "DATABASE_URL debe apuntar a PostgreSQL (postgresql://...)."
        )
    if "sslmode=" not in database_url:
        _log("AVISO: DATABASE_URL no incluye '?sslmode=require'. AWS RDS normalmente exige SSL.")

    return create_engine(database_url, pool_pre_ping=True)


def sincronizar_secuencias(conn) -> None:
    """Ajusta todas las secuencias SERIAL de PostgreSQL al valor máximo actual de cada PK."""
    for table in Base.metadata.sorted_tables:
        pks = list(table.primary_key.columns)
        if len(pks) != 1 or not isinstance(pks[0].type, Integer):
            continue
        pk_col = pks[0].name
        seq_name = conn.execute(
            text("SELECT pg_get_serial_sequence(:tabla, :col)"),
            {"tabla": table.name, "col": pk_col},
        ).scalar()
        if not seq_name:
            continue

        max_id = conn.execute(
            text(f'SELECT MAX("{pk_col}") FROM "{table.name}"')
        ).scalar()
        if max_id is None:
            conn.execute(text("SELECT setval(:seq, 1, false)"), {"seq": seq_name})
        else:
            conn.execute(text("SELECT setval(:seq, :val, true)"), {"seq": seq_name, "val": int(max_id)})


def verificar_conteos(pg_engine, datos_sqlite: dict[str, list[dict[str, Any]]]) -> bool:
    """Compara el conteo de filas por tabla entre SQLite y PostgreSQL."""
    ok = True
    _log(f"{'Tabla':<26} {'SQLite':>8} {'PostgreSQL':>12} {'Estado':>10}")
    _log("-" * 60)
    with pg_engine.connect() as conn:
        for table in Base.metadata.sorted_tables:
            tname = table.name
            cnt_sqlite = len(datos_sqlite[tname])
            cnt_pg = conn.execute(text(f'SELECT COUNT(*) FROM "{tname}"')).scalar()
            estado = "OK" if cnt_sqlite == cnt_pg else "DIFERENCIA"
            if estado != "OK":
                ok = False
            _log(f"{tname:<26} {cnt_sqlite:>8} {cnt_pg:>12} {estado:>10}")
    return ok


def main() -> int:
    parser = argparse.ArgumentParser(description="Migra SQLite local (cesfam.db) hacia AWS RDS PostgreSQL.")
    parser.add_argument(
        "--source",
        type=Path,
        default=BACKEND_DIR / "cesfam.db",
        help="Ruta al archivo SQLite origen (por defecto: backend/cesfam.db).",
    )
    parser.add_argument(
        "--target",
        type=str,
        default=os.getenv("DATABASE_URL", ""),
        help="URL de conexión PostgreSQL destino (por defecto: DATABASE_URL de backend/.env).",
    )
    parser.add_argument(
        "--dry-run",
        action="store_true",
        help="Solo lee y convierte los datos de SQLite sin conectar ni modificar PostgreSQL.",
    )
    parser.add_argument(
        "--reset",
        action="store_true",
        help="Vacía las tablas destino (TRUNCATE ... RESTART IDENTITY CASCADE) antes de migrar.",
    )
    parser.add_argument(
        "--verify-only",
        action="store_true",
        help="Solo compara los conteos de filas entre SQLite y PostgreSQL.",
    )
    args = parser.parse_args()

    _log(f"Leyendo SQLite origen: {args.source}")
    datos = leer_datos_sqlite(args.source)
    total_filas = sum(len(v) for v in datos.values())
    _log(f"Lectura y conversión exitosa: {len(datos)} tablas, {total_filas} filas totales.")

    if args.dry_run:
        for table in Base.metadata.sorted_tables:
            _log(f"  [dry-run] {table.name:<26} {len(datos[table.name]):>4} fila(s)")
        _log("Dry-run completado sin errores.")
        return 0

    pg_engine = crear_engine_pg(args.target)
    destino_seguro = args.target.split("@")[-1]
    _log(f"Conectando a PostgreSQL: {destino_seguro}")

    # Verifica conectividad básica (y crea la BD destino si aún no existe en RDS)
    try:
        with pg_engine.connect() as conn:
            version = conn.execute(text("SELECT version()")).scalar()
            _log(f"Conexión OK -> {version.split(',')[0]}")
    except OperationalError as exc:
        if "does not exist" in str(exc):
            asegurar_base_datos(args.target)
            pg_engine.dispose()
            pg_engine = crear_engine_pg(args.target)
            with pg_engine.connect() as conn:
                version = conn.execute(text("SELECT version()")).scalar()
                _log(f"Conexión OK -> {version.split(',')[0]}")
        else:
            raise

    if args.verify_only:
        coincide = verificar_conteos(pg_engine, datos)
        return 0 if coincide else 1

    # 1. Crear tablas e índices faltantes
    _log("Creando/verificando esquema en PostgreSQL (Base.metadata.create_all)...")
    Base.metadata.create_all(bind=pg_engine)

    # 2. Verificar si hay datos previos en PostgreSQL
    tablas_con_datos = []
    with pg_engine.connect() as conn:
        for table in Base.metadata.sorted_tables:
            cnt = conn.execute(text(f'SELECT COUNT(*) FROM "{table.name}"')).scalar()
            if cnt > 0:
                tablas_con_datos.append((table.name, cnt))

    if tablas_con_datos and not args.reset:
        resumen = ", ".join(f"{t}={c}" for t, c in tablas_con_datos[:5])
        _log(f"ABORTADO: PostgreSQL ya tiene datos ({resumen}...).")
        _log("Usa --reset si deseas limpiar las tablas destino y volver a cargar todo desde SQLite.")
        return 1

    # 3. Carga en una única transacción
    _log("Iniciando migración transaccional...")
    with pg_engine.begin() as conn:
        if args.reset and tablas_con_datos:
            nombres = ", ".join(f'"{t.name}"' for t in reversed(Base.metadata.sorted_tables))
            conn.execute(text(f"TRUNCATE TABLE {nombres} RESTART IDENTITY CASCADE"))
            _log("Tablas destino vaciadas (TRUNCATE ... RESTART IDENTITY CASCADE).")

        for table in Base.metadata.sorted_tables:
            filas = datos[table.name]
            if not filas:
                continue
            conn.execute(table.insert(), filas)
            _log(f"  Insertadas {len(filas):>4} fila(s) en {table.name}")

        sincronizar_secuencias(conn)
        _log("Secuencias SERIAL sincronizadas correctamente.")

    # 4. Verificación final
    _log("Verificando conteos finales...")
    coincide = verificar_conteos(pg_engine, datos)
    if not coincide:
        _log("ERROR: Se detectaron diferencias en los conteos.")
        return 1

    _log("Migración a AWS RDS completada con éxito.")
    return 0


if __name__ == "__main__":
    sys.exit(main())

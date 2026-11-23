"""
database.py — Configuración de la conexión a la base de datos.

Estrategia dual:
  - Producción (AWS RDS): lee DATABASE_URL desde el archivo .env
    Ejemplo: postgresql://usuario:contraseña@host.rds.amazonaws.com:5432/cesfam_db
  - Desarrollo local: fallback a SQLite (cesfam.db) si DATABASE_URL no está definida.
"""
import os
from typing import Generator

from dotenv import load_dotenv
from sqlalchemy import create_engine, text
from sqlalchemy.orm import declarative_base, sessionmaker

# ─── Carga de variables de entorno ────────────────────────────────────────────
# Ruta absoluta a backend/.env: en cPanel/Passenger el directorio de trabajo
# puede ser el home del usuario y no la carpeta de la aplicación.
BASE_DIR = os.path.dirname(os.path.abspath(__file__))
load_dotenv(os.path.join(BASE_DIR, ".env"))

DATABASE_URL: str | None = os.getenv("DATABASE_URL")

# ─── Motor de base de datos ────────────────────────────────────────────────────
if DATABASE_URL:
    # PostgreSQL (AWS RDS u otro proveedor cloud)
    # psycopg2-binary maneja la conexión; no necesita connect_args adicionales.
    engine = create_engine(
        DATABASE_URL,
        pool_pre_ping=True,      # Verifica la conexión antes de usarla (vital para RDS)
        pool_size=5,             # Pool de conexiones concurrentes
        max_overflow=10,         # Conexiones extra en picos de carga
        echo=False,              # Cambia a True solo para debug de SQL en desarrollo
    )
    print(f"[DB] Conectado a PostgreSQL: {DATABASE_URL.split('@')[-1]}")  # No loguea credenciales
else:
    # SQLite local (desarrollo sin conexión a la nube)
    db_path = os.path.join(BASE_DIR, "cesfam.db").replace("\\", "/")
    SQLITE_URL = f"sqlite:///{db_path}"
    engine = create_engine(
        SQLITE_URL,
        connect_args={"check_same_thread": False},  # Requerido por SQLite + FastAPI
        echo=False,
    )
    print(f"[DB] DATABASE_URL no encontrada -> usando SQLite local ({db_path})")

# ─── Sesión y Base ─────────────────────────────────────────────────────────────
SessionLocal = sessionmaker(autocommit=False, autoflush=False, bind=engine)

Base = declarative_base()


# ─── Dependencia FastAPI ───────────────────────────────────────────────────────
def get_db() -> Generator:
    """
    Inyector de sesión de base de datos para las rutas de FastAPI.
    Garantiza que la sesión se cierra correctamente tras cada request.
    """
    db = SessionLocal()
    try:
        yield db
    finally:
        db.close()

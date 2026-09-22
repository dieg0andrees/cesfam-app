import os
from typing import Generator
from sqlalchemy import create_engine
from sqlalchemy.orm import declarative_base, sessionmaker

# 1. Definimos la ruta local del archivo SQLite (se creará automáticamente)
SQLALCHEMY_DATABASE_URL = "sqlite:///./cesfam.db"

# 2. Creamos el motor. 
# El check_same_thread=False es un requisito exclusivo de SQLite al trabajar con FastAPI.
engine = create_engine(
    SQLALCHEMY_DATABASE_URL, connect_args={"check_same_thread": False}
)

# 3. Configuramos la sesión
SessionLocal = sessionmaker(autocommit=False, autoflush=False, bind=engine)

# 4. Base de la cual heredarán todos nuestros modelos
Base = declarative_base()

# 5. Dependencia para inyectar la base de datos en nuestras rutas
def get_db():
    db = SessionLocal()
    try:
        yield db
    finally:
        db.close()

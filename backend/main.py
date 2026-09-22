from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware
from contextlib import asynccontextmanager

# IMPORTANTE: Aquí ajustamos la importación para traer 'Base' y 'engine' desde database.py
from database import engine, Base
from routers import citas
from routers import atenciones
from routers import pacientes
from routers import profesionales

# Importamos los modelos para que SQLAlchemy los reconozca al arrancar
import models.cita
import models.atencion_clinica
import models.paciente
import models.especialidad
import models.profesional



@asynccontextmanager
async def lifespan(app: FastAPI):
    """
    Lifespan events to manage app startup and shutdown logic.
    Creates all database tables automatically if they do not exist.
    """
    # Create tables automatically using metadata
    Base.metadata.create_all(bind=engine)
    yield
    # Cleanup tasks can be added here if needed

app = FastAPI(
    title="CESFAM Clinical API",
    description=(
        "Backend RESTful desarrollado en FastAPI para el sistema clínico del CESFAM. "
        "Consumido por el portal web React y la PWA móvil."
    ),
    version="1.0.0",
    lifespan=lifespan
)

# Configure CORS (Cross-Origin Resource Sharing)
origins = [
    "http://localhost:5173",      # Vite default React dev port
    "http://127.0.0.1:5173",
    "http://localhost:3000",      # Alternative React port
    "http://localhost:8080",      # Common mobile simulator/PWA port
]

app.add_middleware(
    CORSMiddleware,
    allow_origins=origins,
    allow_credentials=True,
    allow_methods=["*"],          # Allow all HTTP methods (GET, POST, PUT, DELETE, etc.)
    allow_headers=["*"],          # Allow all request headers
)

# Register routes
app.include_router(citas.router)
app.include_router(atenciones.router)
app.include_router(pacientes.router)
app.include_router(profesionales.router)



@app.get("/", summary="Root healthcheck endpoint")
def read_root() -> dict:
    """
    Basic healthcheck endpoint returning API metadata.
    """
    return {
        "status": "online",
        "service": "CESFAM Clinical API Backend",
        "documentation": "/docs",
        "redoc": "/redoc"
    }
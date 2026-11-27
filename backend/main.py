"""
main.py — Punto de entrada de la API CESFAM Clinical.

Cambios respecto a la versión anterior:
  - Registra los nuevos routers: catalogos, recetas
  - Importa todos los modelos nuevos para que create_all los detecte
  - Añade puerto 5174 a CORS origins (para el nuevo servidor Vite con Tailwind)
"""
import os
from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware
from contextlib import asynccontextmanager

from database import engine, Base

# ── Routers ───────────────────────────────────────────────────────────────────
from routers import citas
from routers import atenciones
from routers import pacientes
from routers import profesionales
from routers import catalogos
from routers import recetas
from routers import auth
from routers import admin
from routers import examenes
from routers import plantillas_anamnesis
from routers import derivaciones
from routers import portal_paciente

# ── Importación de modelos (necesario para que Base.metadata los registre) ────
# Orden: catálogos → entidades base → transaccionales → usuario
import models.catalogos        # Region, Comuna, Sector, Prevision, EstadoCivil, EstadoCita, RolUsuario
import models.especialidad
import models.profesional
import models.paciente
import models.cita
import models.atencion_clinica
import models.receta           # Farmaco, Receta, RecetaDetalle
import models.usuario          # UsuarioSistema
import models.admin_catalogos  # TipoExamen, BoxAtencion, PlantillaAnamnesis, ParametrosCesfam
import models.orden_examen     # OrdenExamen, OrdenExamenDetalle
import models.derivacion       # DestinoDerivacion, Derivacion


@asynccontextmanager
async def lifespan(app: FastAPI):
    """
    Crea todas las tablas automáticamente al iniciar (si no existen).
    En producción con AWS RDS, Alembic debería manejar las migraciones.
    """
    Base.metadata.create_all(bind=engine)
    yield


app = FastAPI(
    title="CESFAM Clinical API",
    description=(
        "Backend RESTful desarrollado en FastAPI para el sistema clínico del CESFAM. "
        "Consumido por el portal web React y la PWA móvil."
    ),
    version="2.0.0",
    lifespan=lifespan,
)

# ── CORS ──────────────────────────────────────────────────────────────────────
# Orígenes locales + orígenes de producción definidos en backend/.env (CORS_ORIGINS),
# separados por coma (ej: CORS_ORIGINS=https://cesfam.tudominio.cl).
_cors_extra = [
    origen.strip().rstrip("/")
    for origen in os.getenv("CORS_ORIGINS", "").split(",")
    if origen.strip()
]

origins = [
    "http://localhost:5173",    # Vite (puerto por defecto)
    "http://127.0.0.1:5173",
    "http://localhost:5174",    # Vite (puerto alternativo con Tailwind)
    "http://127.0.0.1:5174",
    "http://localhost:4173",    # vite preview (build con Service Worker, para probar la PWA offline)
    "http://127.0.0.1:4173",
    "http://localhost:3000",    # React CRA
    "http://localhost:8080",    # PWA móvil / simulador
    *_cors_extra,
]

app.add_middleware(
    CORSMiddleware,
    allow_origins=origins,
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

# ── Registro de routers ───────────────────────────────────────────────────────
app.include_router(pacientes.router)
app.include_router(citas.router)
app.include_router(atenciones.router)
app.include_router(profesionales.router)
app.include_router(catalogos.router)
app.include_router(recetas.router)
app.include_router(auth.router)
app.include_router(admin.router)
app.include_router(examenes.router)
app.include_router(plantillas_anamnesis.router)
app.include_router(derivaciones.router)
app.include_router(portal_paciente.router)


# ── Healthcheck ───────────────────────────────────────────────────────────────
@app.get("/", summary="Healthcheck de la API", tags=["Sistema"])
def read_root() -> dict:
    """Endpoint raíz para verificar que la API está en línea."""
    return {
        "status": "online",
        "service": "CESFAM Clinical API Backend",
        "version": "2.0.0",
        "documentation": "/docs",
        "redoc": "/redoc",
    }
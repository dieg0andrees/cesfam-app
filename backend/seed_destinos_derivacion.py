"""
seed_destinos_derivacion.py — Destinos de derivación de prueba.

Carga destinos comunes del programa materno-infantil para que la matrona pueda
derivar desde la consulta. Se administran después desde el portal
(mantenedor de Destinos de derivación).

Idempotente: identifica cada destino por su nombre (sin distinguir mayúsculas);
si ya existe no lo modifica (respeta los cambios hechos desde el portal).

Uso (desde la carpeta backend/, con el venv activo):
    python seed_destinos_derivacion.py

Requiere haber ejecutado antes: python migrations/002_mantenedores_admin.py
"""
import sys

from sqlalchemy import func

import models  # noqa: F401 — registra todos los modelos y sus relaciones
from database import SessionLocal
from models.derivacion import DestinoDerivacion

# (nombre, tipo)
DESTINOS = [
    ("Nutrición", "interno"),
    ("Psicología", "interno"),
    ("Servicio Social", "interno"),
    ("Odontología (GES embarazada)", "interno"),
    ("Médico general", "interno"),
    ("Alto Riesgo Obstétrico (ARO)", "externo"),
    ("Ginecología (hospital)", "externo"),
    ("Urgencia maternidad", "externo"),
]


def _log(msg: str) -> None:
    print(f"[seed_destinos_derivacion] {msg}")


def main() -> int:
    db = SessionLocal()
    creados = 0
    try:
        for nombre, tipo in DESTINOS:
            existe = (
                db.query(DestinoDerivacion.id_destino)
                .filter(func.lower(DestinoDerivacion.nombre) == nombre.lower())
                .first()
            )
            if existe:
                continue
            db.add(DestinoDerivacion(nombre=nombre, tipo=tipo, activo=True))
            creados += 1
        db.commit()
    except Exception as exc:
        db.rollback()
        _log(f"ERROR — no se guardó ningún cambio: {exc}")
        _log("¿Ejecutaste antes 'python migrations/002_mantenedores_admin.py'?")
        return 1
    finally:
        db.close()

    _log(f"{creados} destino(s) creado(s); {len(DESTINOS) - creados} ya existían.")
    return 0


if __name__ == "__main__":
    sys.exit(main())

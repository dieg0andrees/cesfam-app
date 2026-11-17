"""
seed_box.py — Boxes de atención de prueba.

Carga salas ficticias del CESFAM para que la secretaría pueda asignarlas al
agendar. Se administran después desde el portal (mantenedor de Box de atención).

Idempotente: identifica cada box por su código; si ya existe no lo modifica
(respeta los cambios hechos desde el portal).

Uso (desde la carpeta backend/, con el venv activo):
    python seed_box.py

Requiere haber ejecutado antes: python migrations/002_mantenedores_admin.py
"""
import sys

from sqlalchemy import func

import models  # noqa: F401 — registra todos los modelos y sus relaciones
from database import SessionLocal
from models.admin_catalogos import BoxAtencion

# (código, nombre, ubicación)
BOXES = [
    ("BOX-01", "Box Matrona 1", "Sector Azul - Piso 1"),
    ("BOX-02", "Box Matrona 2", "Sector Azul - Piso 1"),
    ("BOX-03", "Box Matrona 3", "Sector Verde - Piso 1"),
    ("BOX-04", "Box Ginecológico", "Sector Verde - Piso 1"),
    ("BOX-05", "Box Ecografía", "Sector Verde - Piso 2"),
    ("BOX-06", "Sala de Toma de Muestras", "Sector Rojo - Piso 1"),
]


def _log(msg: str) -> None:
    print(f"[seed_box] {msg}")


def main() -> int:
    db = SessionLocal()
    creados = 0
    try:
        for codigo, nombre, ubicacion in BOXES:
            existe = db.query(BoxAtencion.id_box).filter(func.upper(BoxAtencion.codigo) == codigo).first()
            if existe:
                continue
            db.add(BoxAtencion(codigo=codigo, nombre=nombre, ubicacion=ubicacion, activo=True))
            creados += 1
        db.commit()
    except Exception as exc:
        db.rollback()
        _log(f"ERROR — no se guardó ningún cambio: {exc}")
        _log("¿Ejecutaste antes 'python migrations/002_mantenedores_admin.py'?")
        return 1
    finally:
        db.close()

    _log(f"{creados} box(es) creado(s); {len(BOXES) - creados} ya existían.")
    return 0


if __name__ == "__main__":
    sys.exit(main())

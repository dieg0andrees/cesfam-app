"""
seed_tipos_examen.py — Catálogo inicial de tipos de examen de prueba.

Incluye los 7 exámenes de laboratorio que mostraba el modal de la consulta
clínica (mismos nombres y descripciones), más exámenes de imagenología y otros.
Se administran después desde el portal (mantenedor de Tipos de examen).

Idempotente: identifica cada examen por su nombre (sin distinguir mayúsculas);
si ya existe no lo modifica (respeta los cambios hechos desde el portal).

Uso (desde la carpeta backend/, con el venv activo):
    python seed_tipos_examen.py

Requiere haber ejecutado antes: python migrations/002_mantenedores_admin.py
"""
import sys

from sqlalchemy import func

import models  # noqa: F401 — registra todos los modelos y sus relaciones
from database import SessionLocal
from models.admin_catalogos import TipoExamen

# (nombre, categoría, descripción)
TIPOS_EXAMEN = [
    # Los 7 del modal original de la consulta clínica
    ("Hemograma completo", "laboratorio", "Control de anemia e infecciones hematológicas"),
    ("VDRL / RPR (sífilis)", "laboratorio", "Descarte de sífilis congénita prenatal"),
    ("Tamizaje de VIH (ELISA)", "laboratorio", "Obligatorio por ley en el primer control"),
    ("Urocultivo + orina completa", "laboratorio", "Detección de bacteriuria asintomática prenatal"),
    ("Glicemia en ayunas", "laboratorio", "Control metabólico inicial"),
    ("PTGO (tolerancia a la glucosa)", "laboratorio", "Tamizaje de diabetes gestacional (24-28 semanas)"),
    ("Grupo sanguíneo Rh y test de Coombs", "laboratorio", "Evaluación de incompatibilidad de grupo"),
    # Adicionales
    ("TSH (función tiroidea)", "laboratorio", "Tamizaje de hipotiroidismo en el embarazo"),
    ("Cultivo de estreptococo grupo B", "laboratorio", "Entre las 35 y 37 semanas de gestación"),
    ("Ecografía obstétrica precoz", "imagenologia", "Antes de las 14 semanas, para datar la gestación"),
    ("Ecografía obstétrica 22-24 semanas", "imagenologia", "Evaluación morfológica fetal"),
    ("Ecografía obstétrica 3er trimestre", "imagenologia", "Crecimiento fetal, placenta y líquido amniótico"),
    ("Mamografía", "imagenologia", "Tamizaje de cáncer de mama"),
    ("Papanicolaou (PAP)", "otro", "Citología cervical"),
    ("Monitoreo fetal basal (RBNE)", "otro", "Registro basal no estresante"),
]


def _log(msg: str) -> None:
    print(f"[seed_tipos_examen] {msg}")


def main() -> int:
    db = SessionLocal()
    creados = 0
    try:
        for nombre, categoria, descripcion in TIPOS_EXAMEN:
            existe = (
                db.query(TipoExamen.id_tipo_examen)
                .filter(func.lower(TipoExamen.nombre) == nombre.lower())
                .first()
            )
            if existe:
                continue
            db.add(TipoExamen(nombre=nombre, categoria=categoria, descripcion=descripcion, activo=True))
            creados += 1
        db.commit()
    except Exception as exc:
        db.rollback()
        _log(f"ERROR — no se guardó ningún cambio: {exc}")
        _log("¿Ejecutaste antes 'python migrations/002_mantenedores_admin.py'?")
        return 1
    finally:
        db.close()

    _log(f"{creados} tipo(s) de examen creado(s); {len(TIPOS_EXAMEN) - creados} ya existían.")
    return 0


if __name__ == "__main__":
    sys.exit(main())

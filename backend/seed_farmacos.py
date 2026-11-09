"""
seed_farmacos.py — Catálogo inicial de fármacos de prueba (programa materno-infantil).

Carga fármacos comunes con códigos FICTICIOS (MED-xxx / MIN-xxxxx), para que la
matrona pueda elegirlos en la receta de la consulta clínica. Se administran
después desde el portal (mantenedor de Fármacos).

Idempotente: identifica cada fármaco por su código interno; si ya existe no lo
modifica (respeta los cambios hechos desde el portal).

Uso (desde la carpeta backend/, con el venv activo):
    python seed_farmacos.py

Requiere haber ejecutado antes: python migrations/002_mantenedores_admin.py
"""
import sys

from sqlalchemy import func

import models  # noqa: F401 — registra todos los modelos y sus relaciones
from database import SessionLocal
from models.receta import Farmaco

# (código interno, código MINSAL ficticio, nombre, principio activo, concentración,
#  categoría, vía, presentación)
FARMACOS = [
    ("MED-001", "MIN-77012", "Ácido fólico 1 mg", "Ácido fólico", "1 mg", "suplementos_gestacionales", "oral", "Comprimidos"),
    ("MED-002", "MIN-77015", "Sulfato ferroso 200 mg", "Sulfato ferroso", "200 mg", "suplementos_gestacionales", "oral", "Grageas"),
    ("MED-003", "MIN-77044", "Calcio 500 mg + Vitamina D3 400 UI", "Carbonato de calcio / Colecalciferol", "500 mg / 400 UI", "suplementos_gestacionales", "oral", "Comprimidos masticables"),
    ("MED-004", "MIN-77050", "Polivitamínico prenatal", "Multivitamínico", "—", "suplementos_gestacionales", "oral", "Cápsulas blandas"),
    ("MED-005", "MIN-10204", "Paracetamol 500 mg", "Paracetamol", "500 mg", "analgesicos", "oral", "Comprimidos"),
    ("MED-006", "MIN-10230", "Ibuprofeno 400 mg", "Ibuprofeno", "400 mg", "analgesicos", "oral", "Comprimidos recubiertos"),
    ("MED-007", "MIN-99430", "Vacuna dTpa (tos ferina)", "Toxoides diftérico y tetánico / Pertussis acelular", "0,5 mL", "inmunizaciones", "intramuscular", "Jeringa prellenada 0,5 mL"),
    ("MED-008", "MIN-99431", "Vacuna influenza", "Virus influenza inactivado", "0,5 mL", "inmunizaciones", "intramuscular", "Jeringa prellenada 0,5 mL"),
    ("MED-009", "MIN-22901", "Metformina 850 mg", "Metformina", "850 mg", "metabolico", "oral", "Comprimidos"),
    ("MED-010", "MIN-33821", "Levotiroxina 50 mcg", "Levotiroxina sódica", "50 mcg", "endocrinologia", "oral", "Comprimidos ranurados"),
    ("MED-011", "MIN-08910", "Amoxicilina 500 mg", "Amoxicilina", "500 mg", "antibioticos", "oral", "Cápsulas"),
    ("MED-012", "MIN-08955", "Nitrofurantoína 100 mg", "Nitrofurantoína", "100 mg", "antibioticos", "oral", "Cápsulas"),
    ("MED-013", "MIN-41007", "Clotrimazol 100 mg", "Clotrimazol", "100 mg", "antibioticos", "topica_vaginal", "Óvulos vaginales"),
    ("MED-014", "MIN-41020", "Metronidazol 500 mg", "Metronidazol", "500 mg", "antibioticos", "topica_vaginal", "Óvulos vaginales"),
    ("MED-015", "MIN-55120", "Medroxiprogesterona 150 mg", "Acetato de medroxiprogesterona", "150 mg/mL", "anticonceptivos", "intramuscular", "Ampolla 1 mL"),
    ("MED-016", "MIN-55101", "Levonorgestrel / Etinilestradiol 0,15 / 0,03 mg", "Levonorgestrel / Etinilestradiol", "0,15 mg / 0,03 mg", "anticonceptivos", "oral", "Blíster 28 comprimidos"),
]


def _log(msg: str) -> None:
    print(f"[seed_farmacos] {msg}")


def main() -> int:
    db = SessionLocal()
    creados = 0
    try:
        for codigo, minsal, nombre, principio, concentracion, categoria, via, presentacion in FARMACOS:
            existe = (
                db.query(Farmaco.id_farmaco)
                .filter(func.upper(Farmaco.codigo_interno) == codigo)
                .first()
            )
            if existe:
                continue
            db.add(Farmaco(
                codigo_interno=codigo,
                codigo_minsal=minsal,
                nombre=nombre,
                principio_activo=principio,       # lo usa la búsqueda de /recetas/farmacos/
                concentracion=concentracion,
                forma_farmaceutica=presentacion,  # columna antigua, se mantiene coherente
                categoria=categoria,
                via=via,
                presentacion=presentacion,
                activo=True,
            ))
            creados += 1
        db.commit()
    except Exception as exc:
        db.rollback()
        _log(f"ERROR — no se guardó ningún cambio: {exc}")
        _log("¿Ejecutaste antes 'python migrations/002_mantenedores_admin.py'?")
        return 1
    finally:
        db.close()

    _log(f"{creados} fármaco(s) creado(s); {len(FARMACOS) - creados} ya existían.")
    return 0


if __name__ == "__main__":
    sys.exit(main())

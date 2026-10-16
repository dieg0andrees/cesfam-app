"""
seed_en_consulta.py
Agrega el estado 'En consulta' (ID 6) a la tabla estado_cita.
Ejecutar una sola vez desde la carpeta /backend.
"""
import sqlite3
import os

DB_PATH = os.path.join(os.path.dirname(__file__), "cesfam.db")

conn = sqlite3.connect(DB_PATH)
cur  = conn.cursor()

# Verificar si ya existe
cur.execute("SELECT id_estado_cita, nombre FROM estado_cita WHERE nombre = 'En consulta'")
existente = cur.fetchone()

if existente:
    print(f"[SKIP] 'En consulta' ya existe con ID {existente[0]}. No se insertó nada.")
else:
    cur.execute(
        "INSERT INTO estado_cita (id_estado_cita, nombre) VALUES (6, 'En consulta')"
    )
    conn.commit()
    print("[OK] Estado 'En consulta' (ID 6) insertado correctamente.")

# Mostrar tabla completa
print("\n=== Tabla estado_cita ===")
cur.execute("SELECT id_estado_cita, nombre FROM estado_cita ORDER BY id_estado_cita")
for row in cur.fetchall():
    print(f"  {row[0]:>3}  {row[1]}")

conn.close()

"""
migrations/002_mantenedores_admin.py

Migración: columnas que necesitan los mantenedores del portal de administración
en tablas que ya existen. Las tablas NUEVAS no requieren migración:
create_all() las genera al iniciar la API.

Cambios:
  1. estado_cita: descripcion, color, activo (baja lógica, default TRUE).
     Backfill de descripción y color para los 6 estados oficiales (IDs 1-6).
  2. usuario_sistema: nombres, apellidos (mantenedor de Usuarios).
     Backfill desde el profesional vinculado, si la cuenta tiene uno.
  3. especialidad: descripcion, activo.
  4. profesional: activo. Los RUT se normalizan al formato "12.345.678-5"
     (sólo el formato; no se corrigen dígitos verificadores).
  5. rol_usuario: descripcion, activo.
  6. farmaco: codigo_interno, codigo_minsal, categoria, via, presentacion
     (las columnas anteriores se conservan, para no afectar las recetas).
  7. Tablas nuevas (create_all): tipo_examen, box_atencion,
     plantilla_anamnesis, parametros_cesfam, orden_examen, orden_examen_detalle.
  8. plantilla_anamnesis pasa a ser personal de cada matrona: se reconstruye con
     id_usuario y sin UNIQUE global en nombre (las filas existentes se conservan).
  9. cita: id_box (box de atención elegido al agendar; opcional, las citas
     existentes quedan sin box).
 10. Tablas nuevas (create_all): destino_derivacion, derivacion (derivaciones
     estructuradas de la consulta clínica).
 11. atencion_clinica: uuid_cliente (UNIQUE) para la sincronización offline de la PWA.

Características:
  - Idempotente: sólo agrega las columnas que faltan y sólo completa valores NULL.
  - SQLite (dev): ALTER TABLE ADD COLUMN, con respaldo .bak del archivo antes.
  - PostgreSQL (AWS RDS): todo en una transacción (todo o nada).

Uso (desde la carpeta backend/, con el venv activo):
    python migrations/002_mantenedores_admin.py
"""
import os
import shutil
import sys
from datetime import datetime

BACKEND_DIR = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
sys.path.insert(0, BACKEND_DIR)

from sqlalchemy import inspect, text  # noqa: E402
import models  # noqa: E402,F401 — registra todos los modelos (incluidas las tablas nuevas)
from database import Base, engine  # noqa: E402
from rut import es_rut_valido, formatear_rut, limpiar_rut  # noqa: E402

# (tabla, columna, definición SQL válida en SQLite y PostgreSQL)
COLUMNAS_NUEVAS = [
    ("estado_cita", "descripcion", "VARCHAR(255)"),
    ("estado_cita", "color",       "VARCHAR(7)"),
    ("estado_cita", "activo",      "BOOLEAN NOT NULL DEFAULT TRUE"),
    ("usuario_sistema", "nombres",   "VARCHAR(100)"),
    ("usuario_sistema", "apellidos", "VARCHAR(100)"),
    ("especialidad", "descripcion", "VARCHAR(255)"),
    ("especialidad", "activo",      "BOOLEAN NOT NULL DEFAULT TRUE"),
    ("profesional",  "activo",      "BOOLEAN NOT NULL DEFAULT TRUE"),
    ("rol_usuario",  "descripcion", "VARCHAR(255)"),
    ("rol_usuario",  "activo",      "BOOLEAN NOT NULL DEFAULT TRUE"),
    ("farmaco", "codigo_interno", "VARCHAR(15)"),
    ("farmaco", "codigo_minsal",  "VARCHAR(15)"),
    ("farmaco", "categoria",      "VARCHAR(50)"),
    ("farmaco", "via",            "VARCHAR(30)"),
    ("farmaco", "presentacion",   "VARCHAR(100)"),
    ("cita", "id_box", "INTEGER REFERENCES box_atencion (id_box)"),
    ("atencion_clinica", "uuid_cliente", "VARCHAR(36)"),
]

# Índices únicos de columnas agregadas con ALTER TABLE (ADD COLUMN no admite UNIQUE en SQLite).
INDICES_UNICOS = [
    ("ix_atencion_clinica_uuid_cliente", "atencion_clinica", "uuid_cliente"),
]

# Valores iniciales de los estados oficiales del flujo de atención (routers/citas.py).
ESTADOS_OFICIALES = {
    1: ("#f59e0b", "Cita programada; la paciente aún no llega al CESFAM."),
    2: ("#0ea5e9", "La secretaria confirmó la llegada de la paciente en sala de espera."),
    3: ("#8b5cf6", "La matrona llamó a la paciente e inició la atención en box."),
    4: ("#10b981", "La matrona finalizó la consulta."),
    5: ("#ef4444", "La paciente no se presentó a la hora agendada."),
    6: ("#64748b", "Cita cancelada o anulada."),
}
COLOR_POR_DEFECTO = "#64748b"


def _log(msg: str) -> None:
    print(f"[migración 002] {msg}")


def _columnas_faltantes(conn) -> list[tuple[str, str, str]]:
    insp = inspect(conn)
    tablas = set(insp.get_table_names())
    faltantes = []
    for tabla, columna, ddl in COLUMNAS_NUEVAS:
        if tabla not in tablas:
            continue  # BD nueva: create_all() creará la tabla completa
        if columna not in {c["name"] for c in insp.get_columns(tabla)}:
            faltantes.append((tabla, columna, ddl))
    return faltantes


def _backfill_estado_cita(conn) -> None:
    actualizados = 0
    for id_estado, (color, descripcion) in ESTADOS_OFICIALES.items():
        actualizados += conn.execute(
            text("UPDATE estado_cita SET color = :color WHERE id_estado_cita = :id AND color IS NULL"),
            {"color": color, "id": id_estado},
        ).rowcount
        conn.execute(
            text("UPDATE estado_cita SET descripcion = :d WHERE id_estado_cita = :id AND descripcion IS NULL"),
            {"d": descripcion, "id": id_estado},
        )
    # Estados creados fuera de los oficiales: color neutro para que el badge siempre se vea.
    actualizados += conn.execute(
        text("UPDATE estado_cita SET color = :color WHERE color IS NULL"),
        {"color": COLOR_POR_DEFECTO},
    ).rowcount
    if actualizados:
        _log(f"estado_cita: color asignado a {actualizados} registro(s)")


def _backfill_usuario_sistema(conn) -> None:
    """Completa nombres/apellidos vacíos con los del profesional vinculado."""
    resultado = conn.execute(text(
        """
        UPDATE usuario_sistema
           SET nombres   = (SELECT p.nombres   FROM profesional p WHERE p.id_usuario = usuario_sistema.id_usuario),
               apellidos = (SELECT p.apellidos FROM profesional p WHERE p.id_usuario = usuario_sistema.id_usuario)
         WHERE nombres IS NULL
           AND EXISTS (SELECT 1 FROM profesional p WHERE p.id_usuario = usuario_sistema.id_usuario)
        """
    ))
    if resultado.rowcount:
        _log(f"usuario_sistema: nombre completado desde el profesional en {resultado.rowcount} cuenta(s)")


def _normalizar_rut_profesional(conn) -> None:
    """Deja los RUT como '12.345.678-5'. No toca filas que quedarían duplicadas."""
    filas = conn.execute(text("SELECT id_profesional, rut FROM profesional")).fetchall()

    por_rut_limpio: dict[str, list[int]] = {}
    for id_prof, rut_actual in filas:
        por_rut_limpio.setdefault(limpiar_rut(rut_actual), []).append(id_prof)

    cambiados = 0
    for id_prof, rut_actual in filas:
        limpio = limpiar_rut(rut_actual)
        if len(por_rut_limpio[limpio]) > 1:
            _log(f"profesional id={id_prof}: RUT {rut_actual} está repetido con otro formato; revisar a mano")
            continue
        nuevo = formatear_rut(rut_actual)
        if nuevo != rut_actual:
            conn.execute(
                text("UPDATE profesional SET rut = :rut WHERE id_profesional = :id"),
                {"rut": nuevo, "id": id_prof},
            )
            cambiados += 1
        if not es_rut_valido(nuevo):
            _log(f"profesional id={id_prof}: el RUT {nuevo} tiene dígito verificador inválido (dato de prueba?)")
    if cambiados:
        _log(f"profesional: formato de RUT normalizado en {cambiados} registro(s)")


def _plantillas_a_personales(conn) -> None:
    """
    Reconstruye plantilla_anamnesis con el esquema actual del modelo (id_usuario,
    nombre sin UNIQUE global). Se hace copiando las filas, porque SQLite no permite
    quitar una restricción UNIQUE con ALTER TABLE.
    """
    columnas = {c["name"] for c in inspect(conn).get_columns("plantilla_anamnesis")}
    if "id_usuario" in columnas:
        return

    filas = conn.execute(
        text("SELECT id_plantilla, nombre, tipo_atencion, contenido FROM plantilla_anamnesis")
    ).mappings().all()
    conn.execute(text("DROP TABLE plantilla_anamnesis"))
    models.PlantillaAnamnesis.__table__.create(conn)
    for fila in filas:
        conn.execute(
            text(
                "INSERT INTO plantilla_anamnesis (id_plantilla, nombre, tipo_atencion, contenido) "
                "VALUES (:id_plantilla, :nombre, :tipo_atencion, :contenido)"
            ),
            dict(fila),
        )
    _log(f"plantilla_anamnesis reconstruida como plantillas personales ({len(filas)} fila(s) conservada(s))")


def main() -> None:
    with engine.connect() as conn:
        faltantes = _columnas_faltantes(conn)

    if not faltantes:
        _log("No faltan columnas.")
    else:
        if engine.dialect.name == "sqlite":
            db_path = engine.url.database
            backup = f"{db_path}.bak-{datetime.now():%Y%m%d-%H%M%S}"
            shutil.copy2(db_path, backup)
            _log(f"Respaldo creado: {backup}")
        elif engine.dialect.name != "postgresql":
            raise RuntimeError(f"Dialecto no soportado por esta migración: {engine.dialect.name}")

    # Tablas nuevas primero (no modifica las existentes): algunas columnas nuevas
    # apuntan a ellas (ej. cita.id_box → box_atencion).
    antes = set(inspect(engine).get_table_names())
    Base.metadata.create_all(bind=engine)
    for tabla in sorted(set(inspect(engine).get_table_names()) - antes):
        _log(f"Tabla {tabla} creada")

    with engine.begin() as conn:  # transacción única
        for tabla, columna, ddl in faltantes:
            conn.execute(text(f"ALTER TABLE {tabla} ADD COLUMN {columna} {ddl}"))
            _log(f"{tabla}.{columna} agregada")

        for indice, tabla, columna in INDICES_UNICOS:
            conn.execute(text(f"CREATE UNIQUE INDEX IF NOT EXISTS {indice} ON {tabla} ({columna})"))

        tablas = set(inspect(conn).get_table_names())
        if "estado_cita" in tablas:
            _backfill_estado_cita(conn)
        if {"usuario_sistema", "profesional"} <= tablas:
            _backfill_usuario_sistema(conn)
        if "profesional" in tablas:
            _normalizar_rut_profesional(conn)
        if "plantilla_anamnesis" in tablas:
            _plantillas_a_personales(conn)

    _log("Completada correctamente.")


if __name__ == "__main__":
    main()

"""
seed_auth.py — Datos iniciales de autenticación y RBAC.

Inserta:
  - rol_usuario:     Secretaria (id=1), Matrona (id=2), Administrador (id=3)
  - usuario_sistema: secretaria@cesfam.cl (rol Secretaria), matrona@cesfam.cl (rol Matrona),
                     admin@cesfam.cl (rol Administrador; el email se puede cambiar con la
                     variable SEED_ADMIN_EMAIL en el .env)
  - profesional:     profesional de prueba vinculado a la cuenta de la Matrona
                     mediante profesional.id_usuario (inversión de FK)

Idempotente: puede ejecutarse varias veces; sólo crea/ajusta lo que falte.
Todo ocurre en una única transacción (si algo falla, no se guarda nada).

Uso (desde la carpeta backend/, con el venv activo):
    python seed_auth.py

Importante: los emails deben existir también en el User Pool de Cognito para
poder iniciar sesión; esta tabla sólo define la autorización (rol) local.
"""
import os
import sys

import models  # noqa: F401 — registra todos los modelos y sus relaciones
from database import Base, SessionLocal, engine  # database carga el .env
from dependencies import ROL_ADMINISTRADOR, ROL_MATRONA, ROL_SECRETARIA
from models.catalogos import RolUsuario
from models.especialidad import Especialidad
from models.profesional import Profesional
from models.usuario import UsuarioSistema

ROLES = [
    (1, ROL_SECRETARIA),
    (2, ROL_MATRONA),
    (3, ROL_ADMINISTRADOR),
]

# Cuenta de administración (sin ficha clínica). Debe existir el mismo email en Cognito.
EMAIL_ADMIN = os.getenv("SEED_ADMIN_EMAIL", "admin@cesfam.cl").strip().lower()

USUARIOS = [
    ("secretaria@cesfam.cl", 1),
    ("matrona@cesfam.cl",    2),
    (EMAIL_ADMIN,            3),
]

PROFESIONAL_PRUEBA = {
    "rut":       "12.345.678-5",
    "nombres":   "Matrona",
    "apellidos": "De Prueba",
    "especialidad": "Matrona",   # se vincula si existe en el catálogo de especialidades
}
EMAIL_PROFESIONAL = "matrona@cesfam.cl"


def _log(msg: str) -> None:
    print(f"[seed_auth] {msg}")


def seed_roles(db) -> None:
    for id_rol, nombre in ROLES:
        por_id     = db.get(RolUsuario, id_rol)
        por_nombre = db.query(RolUsuario).filter(RolUsuario.nombre == nombre).first()

        if por_id and por_id.nombre == nombre:
            _log(f"Rol '{nombre}' (id={id_rol}) ya existe")
        elif por_id is None and por_nombre is None:
            db.add(RolUsuario(id_rol=id_rol, nombre=nombre))
            _log(f"Rol '{nombre}' (id={id_rol}) creado")
        else:
            raise RuntimeError(
                f"Conflicto en rol_usuario: se esperaba id={id_rol} -> '{nombre}', pero "
                f"id={id_rol} es '{por_id.nombre if por_id else None}' y "
                f"'{nombre}' tiene id={por_nombre.id_rol if por_nombre else None}. "
                "Resuélvelo manualmente antes de re-ejecutar."
            )
    db.flush()


def seed_usuarios(db) -> dict[str, UsuarioSistema]:
    creados: dict[str, UsuarioSistema] = {}
    for email, id_rol in USUARIOS:
        usuario = db.query(UsuarioSistema).filter(UsuarioSistema.email == email).first()
        if usuario is None:
            usuario = UsuarioSistema(email=email, activo=True, id_rol=id_rol)
            db.add(usuario)
            _log(f"Usuario '{email}' creado (id_rol={id_rol})")
        else:
            if usuario.id_rol != id_rol or not usuario.activo:
                usuario.id_rol, usuario.activo = id_rol, True
                _log(f"Usuario '{email}' actualizado (id_rol={id_rol}, activo=True)")
            else:
                _log(f"Usuario '{email}' ya existe")
        creados[email] = usuario
    db.flush()  # asigna id_usuario
    return creados


def seed_profesional(db, usuario: UsuarioSistema) -> Profesional:
    # Si la cuenta ya está vinculada a algún profesional, se respeta (UNIQUE en id_usuario).
    vinculado = db.query(Profesional).filter(Profesional.id_usuario == usuario.id_usuario).first()
    if vinculado:
        _log(f"La cuenta '{usuario.email}' ya está vinculada al profesional id={vinculado.id_profesional}")
        return vinculado

    profesional = db.query(Profesional).filter(Profesional.rut == PROFESIONAL_PRUEBA["rut"]).first()
    if profesional is None:
        especialidad = (
            db.query(Especialidad)
            .filter(Especialidad.nombre == PROFESIONAL_PRUEBA["especialidad"])
            .first()
        )
        profesional = Profesional(
            rut=PROFESIONAL_PRUEBA["rut"],
            nombres=PROFESIONAL_PRUEBA["nombres"],
            apellidos=PROFESIONAL_PRUEBA["apellidos"],
            especialidad_id=especialidad.id_especialidad if especialidad else None,
        )
        db.add(profesional)
        _log(f"Profesional de prueba '{profesional.nombres} {profesional.apellidos}' creado")
    elif profesional.id_usuario not in (None, usuario.id_usuario):
        raise RuntimeError(
            f"El profesional RUT {profesional.rut} ya está vinculado a otra cuenta "
            f"(id_usuario={profesional.id_usuario})."
        )

    profesional.id_usuario = usuario.id_usuario
    db.flush()
    _log(f"Profesional id={profesional.id_profesional} vinculado a '{usuario.email}' "
         f"(profesional.id_usuario={usuario.id_usuario})")
    return profesional


def main() -> int:
    Base.metadata.create_all(bind=engine)  # no-op si las tablas ya existen

    db = SessionLocal()
    try:
        seed_roles(db)
        usuarios = seed_usuarios(db)
        seed_profesional(db, usuarios[EMAIL_PROFESIONAL])
        db.commit()
    except Exception as exc:
        db.rollback()
        _log(f"ERROR — no se guardó ningún cambio: {exc}")
        return 1
    finally:
        db.close()

    # Resumen
    db = SessionLocal()
    try:
        _log("Estado final:")
        for u in db.query(UsuarioSistema).order_by(UsuarioSistema.id_usuario):
            ficha = (
                f"profesional id={u.profesional.id_profesional} ({u.profesional.nombres} {u.profesional.apellidos})"
                if u.profesional else
                f"paciente id={u.paciente.id_paciente}" if u.paciente else "sin ficha clínica"
            )
            _log(f"  id_usuario={u.id_usuario}  {u.email:<24} rol={u.rol.nombre:<13} activo={u.activo}  -> {ficha}")
    finally:
        db.close()
    return 0


if __name__ == "__main__":
    sys.exit(main())

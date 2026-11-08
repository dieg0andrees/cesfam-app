"""
rut.py — Utilidades para el RUT chileno.

Mismas reglas que el frontend (src/utils/validators.js):
  - Se aceptan "12.345.678-5", "12345678-5" o "123456785".
  - Se guarda siempre como "12.345.678-5".
  - Para comparar duplicados se usa la forma limpia "123456785".
"""
import re

_PATRON_LIMPIO = re.compile(r"^\d{7,8}[\dK]$")


def limpiar_rut(rut: str | None) -> str:
    """Quita puntos, guion y espacios, y deja la K en mayúscula: '12.345.678-k' -> '12345678K'."""
    return re.sub(r"[.\s-]", "", str(rut or "")).upper()


def calcular_dv(cuerpo: str) -> str:
    """Dígito verificador (módulo 11)."""
    suma, multiplicador = 0, 2
    for digito in reversed(cuerpo):
        suma += int(digito) * multiplicador
        multiplicador = 2 if multiplicador == 7 else multiplicador + 1
    resto = 11 - (suma % 11)
    return "0" if resto == 11 else "K" if resto == 10 else str(resto)


def es_rut_valido(rut: str | None) -> bool:
    limpio = limpiar_rut(rut)
    return bool(_PATRON_LIMPIO.match(limpio)) and calcular_dv(limpio[:-1]) == limpio[-1]


def formatear_rut(rut: str | None) -> str:
    """'123456785' -> '12.345.678-5'. Si no tiene forma de RUT, se devuelve sin cambios."""
    limpio = limpiar_rut(rut)
    if not _PATRON_LIMPIO.match(limpio):
        return str(rut or "")
    cuerpo, dv = limpio[:-1], limpio[-1]
    return f"{int(cuerpo):,}".replace(",", ".") + f"-{dv}"

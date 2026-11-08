/**
 * validators.js — Validaciones de formularios del portal de administración.
 *
 * Cada función retorna un mensaje de error (string) o null si el valor es válido,
 * para poder encadenarlas con `||`:
 *   errores.nombre = validarRequerido(v.nombre) || validarLargoMaximo(v.nombre, LARGO_MAXIMO.nombre);
 */

export const LARGO_MAXIMO = {
  nombre: 50,
  nombreFarmaco: 200,
  descripcion: 255,
  codigo: 15,
  ubicacion: 100,
  presentacion: 100,
  contenidoPlantilla: 5000,
  nombrePersona: 100,
  nombreCesfam: 100,
  direccion: 255,
  email: 150,
};

export function validarRequerido(valor) {
  if (valor === null || valor === undefined || String(valor).trim() === '') {
    return 'Este campo es obligatorio.';
  }
  return null;
}

export function validarLargoMaximo(valor, maximo) {
  if (valor && String(valor).trim().length > maximo) {
    return `Debe tener como máximo ${maximo} caracteres.`;
  }
  return null;
}

/** Códigos internos: letras, números y guiones (ej. BOX-01, MED-001). */
export function validarCodigo(valor) {
  if (valor && !/^[A-Za-z0-9-]+$/.test(String(valor).trim())) {
    return 'Use solo letras, números y guiones. Ej: BOX-01';
  }
  return null;
}

/** Calcula el dígito verificador de un RUT chileno (módulo 11). */
function calcularDv(cuerpo) {
  let suma = 0;
  let multiplicador = 2;
  for (let i = cuerpo.length - 1; i >= 0; i--) {
    suma += Number(cuerpo[i]) * multiplicador;
    multiplicador = multiplicador === 7 ? 2 : multiplicador + 1;
  }
  const resto = 11 - (suma % 11);
  if (resto === 11) return '0';
  if (resto === 10) return 'K';
  return String(resto);
}

/** Acepta "12.345.678-5", "12345678-5" o "123456785". */
export function validarRut(rut) {
  if (!rut) return null;
  const limpio = String(rut).replace(/[.\s-]/g, '').toUpperCase();
  if (!/^\d{7,8}[\dK]$/.test(limpio)) {
    return 'Formato de RUT inválido. Ej: 12.345.678-5';
  }
  const cuerpo = limpio.slice(0, -1);
  const dv = limpio.slice(-1);
  if (calcularDv(cuerpo) !== dv) {
    return 'El dígito verificador del RUT no es válido.';
  }
  return null;
}

/** Formatea un RUT válido como "12.345.678-5". */
export function formatearRut(rut) {
  const limpio = String(rut ?? '').replace(/[.\s-]/g, '').toUpperCase();
  if (limpio.length < 2) return limpio;
  const cuerpo = limpio.slice(0, -1).replace(/\B(?=(\d{3})+(?!\d))/g, '.');
  return `${cuerpo}-${limpio.slice(-1)}`;
}

export function validarEmail(email) {
  if (!email) return null;
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(String(email).trim())) {
    return 'Ingrese un correo electrónico válido.';
  }
  return null;
}

/** Teléfono chileno de 9 dígitos, con o sin +56. Acepta espacios, guiones y paréntesis. */
export function validarTelefono(telefono) {
  if (!telefono) return null;
  const digitos = String(telefono).replace(/[\s\-()]/g, '');
  if (!/^(\+?56)?\d{9}$/.test(digitos)) {
    return 'Ingrese un teléfono válido de 9 dígitos. Ej: +56 2 2345 6789';
  }
  return null;
}

/** Número entero entre `minimo` y `maximo` (ambos incluidos). */
export function validarEnteroEnRango(valor, minimo, maximo) {
  if (valor === '' || valor === null || valor === undefined) return null;
  const numero = Number(valor);
  if (!Number.isInteger(numero) || numero < minimo || numero > maximo) {
    return `Ingrese un número entero entre ${minimo} y ${maximo}.`;
  }
  return null;
}

/** Valida que `termino` (HH:MM) sea posterior a `inicio` (HH:MM). */
export function validarRangoHorario(inicio, termino) {
  if (!inicio || !termino) return null;
  if (termino <= inicio) {
    return 'La hora de término debe ser posterior a la hora de inicio.';
  }
  return null;
}

/** Valida un color hexadecimal de 6 dígitos (#RRGGBB). */
export function validarColorHex(color) {
  if (!color) return null;
  if (!/^#[0-9a-fA-F]{6}$/.test(color)) {
    return 'Seleccione un color válido.';
  }
  return null;
}

/** Elimina las claves sin error para saber si el formulario es válido. */
export function limpiarErrores(errores) {
  return Object.fromEntries(Object.entries(errores).filter(([, mensaje]) => Boolean(mensaje)));
}

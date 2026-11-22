/**
 * utils/dateUtils.js — Utilidades clínicas para cálculo de fechas y edad pediátrica.
 */

/**
 * Fecha de hoy en la zona horaria LOCAL, con formato "YYYY-MM-DD" (para <input type="date">).
 *
 * No usar new Date().toISOString(): entrega la fecha en UTC, y en Chile (UTC-3/UTC-4)
 * desde las 20:00-21:00 ya corresponde al día siguiente.
 *
 * @returns {string} Ej: "2026-11-08"
 */
export function fechaHoyLocal() {
  return formatearFechaLocal(new Date());
}

/**
 * Fecha LOCAL de un Date con formato "YYYY-MM-DD" (mismo motivo que fechaHoyLocal:
 * nunca toISOString(), que entrega la fecha en UTC).
 *
 * @param {Date} fecha
 * @returns {string} Ej: "2026-11-23"
 */
export function formatearFechaLocal(fecha) {
  const mes = String(fecha.getMonth() + 1).padStart(2, '0');
  const dia = String(fecha.getDate()).padStart(2, '0');
  return `${fecha.getFullYear()}-${mes}-${dia}`;
}

/**
 * Días en que el CESFAM atiende (getDay(): 0 domingo … 6 sábado).
 * Si se empieza a atender los sábados, agregar el 6. Los feriados no se consideran.
 */
export const DIAS_DE_ATENCION = [1, 2, 3, 4, 5];

/**
 * Siguiente día de atención después de `fecha` (viernes → lunes).
 *
 * @param {string} fecha "YYYY-MM-DD" (se interpreta en hora local)
 * @returns {string} "YYYY-MM-DD"
 */
export function siguienteDiaHabil(fecha) {
  const [anio, mes, dia] = fecha.split('-').map(Number);
  const siguiente = new Date(anio, mes - 1, dia); // local, sin pasar por UTC
  do {
    siguiente.setDate(siguiente.getDate() + 1);
  } while (!DIAS_DE_ATENCION.includes(siguiente.getDay()));
  return formatearFechaLocal(siguiente);
}

/**
 * Calcula la edad exacta de un paciente.
 * Si el paciente tiene menos de 1 año (0 años cronológicos), calcula y retorna meses y días.
 * Si tiene exactamente 0 meses, retorna los días transcurridos.
 * Si tiene 1 año o más, retorna los años correspondientes.
 *
 * Ejemplos:
 *   - "5 meses, 12 días"
 *   - "1 mes, 4 días"
 *   - "24 días"
 *   - "Recién nacido (0 días)"
 *   - "1 año"
 *   - "28 años"
 *
 * @param {string | Date} fechaNacimiento Fecha de nacimiento del paciente
 * @returns {string} Cadena de texto con la edad legible para ámbito clínico
 */
export function calcularEdad(fechaNacimiento) {
  if (!fechaNacimiento) return '--';

  const fechaNac = leerFecha(fechaNacimiento);
  if (isNaN(fechaNac.getTime())) return '--';

  const hoy = new Date();

  // Comparación a nivel de fecha (sin considerar horas) para evitar desfaces
  const dNac = new Date(fechaNac.getFullYear(), fechaNac.getMonth(), fechaNac.getDate());
  const dHoy = new Date(hoy.getFullYear(), hoy.getMonth(), hoy.getDate());

  if (dNac > dHoy) {
    return 'Recién nacido (0 días)';
  }

  let anios = dHoy.getFullYear() - dNac.getFullYear();
  let meses = dHoy.getMonth() - dNac.getMonth();
  let dias = dHoy.getDate() - dNac.getDate();

  // Ajuste de días negativos: tomar los días del mes anterior
  if (dias < 0) {
    const diasMesAnterior = new Date(dHoy.getFullYear(), dHoy.getMonth(), 0).getDate();
    dias += diasMesAnterior;
    meses--;
  }

  // Ajuste de meses negativos
  if (meses < 0) {
    meses += 12;
    anios--;
  }

  // 1. Paciente de 1 año o más
  if (anios >= 1) {
    return anios === 1 ? '1 año' : `${anios} años`;
  }

  // 2. Paciente menor de 1 año con 1 o más meses (Edad Pediátrica)
  if (meses > 0) {
    const textoMeses = meses === 1 ? '1 mes' : `${meses} meses`;
    if (dias === 0) {
      return textoMeses;
    }
    const textoDias = dias === 1 ? '1 día' : `${dias} días`;
    return `${textoMeses}, ${textoDias}`;
  }

  // 3. Paciente menor de 1 mes (0 meses exactos)
  if (dias === 0) {
    return 'Recién nacido (0 días)';
  }
  return dias === 1 ? '1 día' : `${dias} días`;
}

/**
 * Formatea una fecha en formato local DD/MM/AAAA.
 * @param {string | Date} fechaStr
 * @returns {string}
 */
export function formatearFecha(fechaStr) {
  if (!fechaStr) return 'Sin registros';
  const fecha = leerFecha(fechaStr);
  if (isNaN(fecha.getTime())) return String(fechaStr);
  return fecha.toLocaleDateString('es-CL', {
    day: '2-digit',
    month: '2-digit',
    year: 'numeric'
  });
}

/**
 * Formatea una fecha y hora en formato local DD/MM/AAAA, HH:MM.
 * @param {string | Date} fechaStr
 * @returns {string}
 */
export function formatearFechaHora(fechaStr) {
  if (!fechaStr) return '--';
  const fecha = leerFecha(fechaStr);
  if (isNaN(fecha.getTime())) return String(fechaStr);
  return fecha.toLocaleString('es-CL', {
    day: '2-digit',
    month: '2-digit',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit'
  });
}

/**
 * Hora local HH:MM de una fecha con hora (ej. "2026-11-09T16:13:03Z" → "13:13" en Chile).
 * Devuelve null si el valor es sólo una fecha ("2026-11-09"): no tiene hora que mostrar.
 * @param {string | Date} fechaStr
 * @returns {string | null}
 */
export function formatearHora(fechaStr) {
  if (!fechaStr || esSoloFecha(fechaStr)) return null;
  const fecha = leerFecha(fechaStr);
  if (isNaN(fecha.getTime())) return null;
  return fecha.toLocaleTimeString('es-CL', { hour: '2-digit', minute: '2-digit', hourCycle: 'h23' });
}

const esSoloFecha = (valor) => typeof valor === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(valor);

/**
 * Convierte el valor de la API en Date. Una fecha sin hora ("1995-04-12") se lee como
 * fecha LOCAL: new Date("1995-04-12") la toma como medianoche UTC, que en Chile es el
 * día anterior (la fecha de nacimiento se veía un día antes y la edad salía corrida).
 * @param {string | Date} valor
 * @returns {Date}
 */
function leerFecha(valor) {
  if (esSoloFecha(valor)) {
    const [anio, mes, dia] = valor.split('-').map(Number);
    return new Date(anio, mes - 1, dia);
  }
  return new Date(valor);
}

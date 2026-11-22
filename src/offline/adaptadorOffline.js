import { AxiosError, isCancel } from 'axios';
import { fechaHoyLocal } from '../utils/dateUtils';
import { db } from './db';
import { actualizarEstado, marcarEnLinea, marcarSinConexion, obtenerEstado } from './estado';

/**
 * ═════════════════════════════════════════════════════════════════════════════
 * ADAPTADOR OFFLINE DEL CLIENTE HTTP (sólo activo con sesión de matrona)
 *
 *  · GET de la lista blanca: con conexión se piden al servidor y se guardan;
 *    sin conexión se responden desde lo guardado.
 *  · Escrituras de la lista blanca (estado de la cita, atención completa): sin
 *    conexión se guardan en la cola y se responde 202 con `offline: true`.
 *  · A toda respuesta de citas se le superponen los cambios aún pendientes, para
 *    que la pantalla muestre lo que la matrona hizo aunque no se haya enviado.
 *  · La agenda (GET /citas/) se guarda POR FECHA: /citas/?fecha=YYYY-MM-DD. Así la
 *    agenda descargada ayer "para mañana" sirve hoy como la de hoy sin conexión.
 *  · GET /pacientes/buscar sin conexión busca entre las fichas guardadas en el equipo.
 *
 * Cualquier otra petición pasa directo, sin cambios.
 * ═════════════════════════════════════════════════════════════════════════════
 */

const TIMEOUT_MS = 10000;

const RE_AGENDA = /^\/citas\/?$/;
const RE_FICHA = /^\/pacientes\/(\d+)\/?$/;
const RE_BUSCAR_PACIENTES = /^\/pacientes\/buscar\/?$/;

const RUTAS_CACHE = [
  { re: RE_AGENDA }, // la clave siempre lleva la fecha (ver claveDe)
  { re: /^\/citas\/\d+\/?$/ },
  { re: /^\/pacientes\/\d+\/?$/ },
  { re: /^\/pacientes\/\d+\/historial\/?$/ },
  { re: /^\/recetas\/farmacos\/?$/ },
  { re: /^\/examenes\/tipos\/?$/ },
  { re: /^\/derivaciones\/destinos\/?$/ },
  { re: /^\/plantillas-anamnesis\/?$/ },
  { re: /^\/catalogos\/cesfam\/?$/ }, // encabezado de los documentos impresos
];

const RUTAS_COLA = [
  { tipo: 'estado', metodos: ['patch', 'put'], re: /^\/citas\/\d+\/estado\/?$/ },
  { tipo: 'atencion', metodos: ['post'], re: /^\/atenciones\/completa\/?$/ },
];

const ESTADO_ATENDIDA = 4;
const NOMBRES_ESTADO = {
  1: 'Agendada',
  2: 'Recepcionada',
  3: 'En consulta',
  4: 'Atendida',
  5: 'No asiste',
  6: 'Anulada',
};

/** URL completa de la petición, con config.params incluidos en el querystring. */
function urlDe(config) {
  const url = new URL(config.url || '', config.baseURL || window.location.origin);
  Object.entries(config.params || {}).forEach(([k, v]) => {
    if (v !== undefined && v !== null) url.searchParams.set(k, v);
  });
  return url;
}

const rutaDe = (config) => urlDe(config).pathname;

/**
 * Clave con la que se guarda la respuesta. La agenda sin fecha (GET /citas/ = "hoy"
 * para el servidor) se guarda con la fecha local de hoy, para que una agenda de otro
 * día nunca se muestre como la de hoy. null = no se guarda (?todos=true).
 */
function claveDe(config) {
  const url = urlDe(config);
  if (RE_AGENDA.test(url.pathname)) {
    if (url.searchParams.has('todos')) return null;
    if (!url.searchParams.get('fecha')) url.searchParams.set('fecha', fechaHoyLocal());
    url.searchParams.sort();
  }
  return `${url.pathname}${url.search}`;
}

/** Sin respuesta del servidor (red caída, servidor apagado, tiempo agotado). */
export const esErrorDeRed = (error) => Boolean(error?.isAxiosError) && !error.response && !isCancel(error);

const conTimeout = (config) => (config.timeout ? config : { ...config, timeout: TIMEOUT_MS });

const leerCuerpo = (data) => {
  if (typeof data !== 'string') return data ?? null;
  try {
    return JSON.parse(data);
  } catch {
    return data;
  }
};

const respuestaLocal = (config, data, status) => ({
  data,
  status,
  statusText: status === 202 ? 'Guardado sin conexión' : 'Datos guardados en el equipo',
  headers: { 'x-cesfam-offline': '1' },
  config,
  request: null,
  offline: true,
});

// ── Caché de respuestas ──────────────────────────────────────────────────────

async function guardarRespuesta(clave, datos) {
  if (!obtenerEstado().activo) return; // la sesión se cerró mientras llegaba la respuesta
  try {
    await db.respuestas.put({ clave, datos, guardadoEn: Date.now() });
  } catch (error) {
    console.warn('[offline] No se pudo guardar la respuesta en el equipo:', error);
  }
}

async function leerRespuesta(clave) {
  try {
    return (await db.respuestas.get(clave)) ?? null;
  } catch {
    return null;
  }
}

// ── Búsqueda de pacientes sin conexión ───────────────────────────────────────
// Sólo sobre las fichas ya guardadas (pacientes citadas hoy y el siguiente día
// hábil). No se descarga el padrón completo: son datos clínicos sensibles (Ley 20.584).

const limpiarRut = (rut) => String(rut ?? '').replace(/[.\s-]/g, '').toUpperCase();
const normalizarTexto = (texto) =>
  String(texto ?? '')
    .normalize('NFD')
    .replace(/\p{Diacritic}/gu, '')
    .toLowerCase()
    .trim();

/** Igual que el backend: coincidencia parcial en RUT (con o sin puntos/guion), nombres o apellidos. */
function coincideBusqueda(paciente, termino) {
  if (!termino) return true;
  const rut = limpiarRut(termino);
  if (rut && limpiarRut(paciente.rut).includes(rut)) return true;
  const texto = normalizarTexto(termino);
  return [paciente.nombres, paciente.apellidos, `${paciente.nombres} ${paciente.apellidos}`].some((campo) =>
    normalizarTexto(campo).includes(texto)
  );
}

/** Misma forma que PacienteBusquedaResponse (backend/schemas/paciente.py). */
async function buscarPacientesGuardados(termino) {
  const filas = await db.respuestas.toArray();
  const historiales = new Map(
    filas
      .map((f) => [f.clave.match(/^\/pacientes\/(\d+)\/historial\/?$/)?.[1], f.datos])
      .filter(([id, datos]) => id && Array.isArray(datos))
  );

  return filas
    .filter((f) => RE_FICHA.test(f.clave) && f.datos && coincideBusqueda(f.datos, termino))
    .map(({ clave, datos }) => {
      const historial = historiales.get(clave.match(RE_FICHA)[1]) ?? [];
      // El historial viene ordenado del más reciente al más antiguo.
      const total = historial.length;
      return {
        ...datos,
        ultima_atencion: historial[0]?.fecha_atencion ?? null,
        total_atenciones: total,
        estado_ficha: total > 0 || datos.fecha_ingreso_programa ? 'Activa' : 'Pasiva',
      };
    })
    .sort((a, b) => String(a.apellidos).localeCompare(String(b.apellidos), 'es'));
}

// ── Cambios pendientes ───────────────────────────────────────────────────────

export async function refrescarContadores() {
  try {
    const [pendientes, conflictos] = await Promise.all([db.pendientes.count(), db.conflictos.count()]);
    actualizarEstado({ pendientes, conflictos });
  } catch {
    // IndexedDB no disponible (ej. navegación privada): el modo offline queda sin efecto.
  }
}

async function encolar(item) {
  await db.pendientes.add({ ...item, creadoEn: Date.now() });
  await refrescarContadores();
}

/** id_cita → id de estado según los cambios aún no enviados (en orden). */
async function estadosPendientes() {
  const mapa = new Map();
  let items;
  try {
    items = await db.pendientes.orderBy('id').toArray();
  } catch {
    return mapa;
  }
  for (const item of items) {
    if (item.tipo === 'estado') {
      const id = Number(item.url.match(/\/citas\/(\d+)/)?.[1]);
      const nuevo = Number(item.datos?.nuevo_estado_id ?? item.datos?.id_estado_cita);
      if (id && nuevo) mapa.set(id, nuevo);
    } else if (item.tipo === 'atencion' && item.datos?.marcar_atendida !== false) {
      mapa.set(Number(item.datos?.id_cita), ESTADO_ATENDIDA);
    }
  }
  return mapa;
}

function conEstado(cita, mapa) {
  if (!cita || typeof cita !== 'object' || !mapa.has(cita.id_cita)) return cita;
  const id = mapa.get(cita.id_cita);
  return {
    ...cita,
    id_estado_cita: id,
    estado_cita: { ...cita.estado_cita, id_estado_cita: id, nombre: NOMBRES_ESTADO[id] || cita.estado_cita?.nombre },
  };
}

async function superponerPendientes(ruta, datos) {
  const esLista = RE_AGENDA.test(ruta); // cualquier fecha
  const esUna = /^\/citas\/\d+\/?$/.test(ruta);
  if (!esLista && !esUna) return datos;
  const mapa = await estadosPendientes();
  if (mapa.size === 0) return datos;
  return esLista && Array.isArray(datos) ? datos.map((c) => conEstado(c, mapa)) : conEstado(datos, mapa);
}

// ── Adaptador ────────────────────────────────────────────────────────────────

export function crearAdaptadorOffline(adaptadorBase) {
  return async function adaptadorOffline(config) {
    const { activo, enLinea } = obtenerEstado();
    // _sinCola: lo usa la sincronización, que necesita la respuesta real del servidor.
    if (!activo || config._sinCola) return adaptadorBase(config);

    const metodo = (config.method || 'get').toLowerCase();
    const ruta = rutaDe(config);

    if (metodo === 'get' && RE_BUSCAR_PACIENTES.test(ruta)) {
      // Con conexión, la búsqueda va siempre al servidor (no se guarda).
      if (enLinea) {
        try {
          const respuesta = await adaptadorBase(conTimeout(config));
          marcarEnLinea();
          return respuesta;
        } catch (error) {
          if (!esErrorDeRed(error)) throw error;
          marcarSinConexion();
        }
      }
      const termino = urlDe(config).searchParams.get('q')?.trim() ?? '';
      return respuestaLocal(config, await buscarPacientesGuardados(termino), 200);
    }

    if (metodo === 'get') {
      const regla = RUTAS_CACHE.find((r) => r.re.test(ruta));
      const clave = regla ? claveDe(config) : null;
      if (!clave) return adaptadorBase(config);

      if (enLinea) {
        try {
          const respuesta = await adaptadorBase(conTimeout(config));
          marcarEnLinea();
          // El adaptador base entrega el cuerpo como texto; axios lo transforma después.
          const datos = leerCuerpo(respuesta.data);
          await guardarRespuesta(clave, datos);
          return { ...respuesta, data: await superponerPendientes(ruta, datos) };
        } catch (error) {
          if (!esErrorDeRed(error)) throw error;
          marcarSinConexion();
        }
      }

      const guardada = await leerRespuesta(clave);
      if (!guardada) {
        throw new AxiosError('Sin conexión y sin datos guardados en este equipo.', AxiosError.ERR_NETWORK, config);
      }
      return respuestaLocal(config, await superponerPendientes(ruta, guardada.datos), 200);
    }

    const cola = RUTAS_COLA.find((r) => r.metodos.includes(metodo) && r.re.test(ruta));
    if (!cola) return adaptadorBase(config);

    if (enLinea) {
      try {
        const respuesta = await adaptadorBase(conTimeout(config));
        marcarEnLinea();
        return respuesta;
      } catch (error) {
        if (!esErrorDeRed(error)) throw error;
        marcarSinConexion();
      }
    }

    // Si el envío alcanzó a llegar antes del corte, reenviarlo no duplica nada:
    // el estado es el mismo valor y la atención trae uuid_cliente (idempotente).
    const datos = leerCuerpo(config.data);
    await encolar({ tipo: cola.tipo, metodo, url: ruta, datos });
    return respuestaLocal(config, { ...(datos || {}), offline: true }, 202);
  };
}

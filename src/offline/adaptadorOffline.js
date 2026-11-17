import { AxiosError, isCancel } from 'axios';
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
 *
 * Cualquier otra petición pasa directo, sin cambios.
 * ═════════════════════════════════════════════════════════════════════════════
 */

const TIMEOUT_MS = 10000;

const RUTAS_CACHE = [
  { re: /^\/citas\/?$/, soloHoy: true }, // GET /citas/ = citas de HOY: la de ayer no sirve
  { re: /^\/citas\/\d+\/?$/ },
  { re: /^\/pacientes\/\d+\/?$/ },
  { re: /^\/pacientes\/\d+\/historial\/?$/ },
  { re: /^\/recetas\/farmacos\/?$/ },
  { re: /^\/examenes\/tipos\/?$/ },
  { re: /^\/derivaciones\/destinos\/?$/ },
  { re: /^\/plantillas-anamnesis\/?$/ },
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

export const inicioDeHoy = () => {
  const d = new Date();
  d.setHours(0, 0, 0, 0);
  return d.getTime();
};

function rutaDe(config) {
  const url = new URL(config.url || '', config.baseURL || window.location.origin);
  return url.pathname;
}

function claveDe(config) {
  const url = new URL(config.url || '', config.baseURL || window.location.origin);
  Object.entries(config.params || {}).forEach(([k, v]) => {
    if (v !== undefined && v !== null) url.searchParams.set(k, v);
  });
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

async function leerRespuesta(clave, regla) {
  try {
    const fila = await db.respuestas.get(clave);
    if (!fila) return null;
    if (regla.soloHoy && fila.guardadoEn < inicioDeHoy()) return null;
    return fila;
  } catch {
    return null;
  }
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
  const esLista = /^\/citas\/?$/.test(ruta);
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

    if (metodo === 'get') {
      const regla = RUTAS_CACHE.find((r) => r.re.test(ruta));
      if (!regla) return adaptadorBase(config);
      const clave = claveDe(config);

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

      const guardada = await leerRespuesta(clave, regla);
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

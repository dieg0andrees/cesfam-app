import { apiClient } from '../api/axiosConfig';
import { citasDelProfesional } from '../utils/citasUtils';
import { fechaHoyLocal, siguienteDiaHabil } from '../utils/dateUtils';
import { db } from './db';
import { esErrorDeRed, refrescarContadores } from './adaptadorOffline';
import { actualizarEstado, marcarEnLinea, marcarSinConexion, obtenerEstado } from './estado';

const PING_TIMEOUT_MS = 5000;
const CLAVE_PERFIL = 'perfil';
const CLAVE_ULTIMA_DESCARGA = 'ultimaDescarga';

// ── Conectividad ─────────────────────────────────────────────────────────────

/**
 * ¿Responde la API? navigator.onLine sólo dice si hay red, no si hay servidor,
 * por eso se consulta GET / (healthcheck) con un tiempo máximo.
 */
export async function servidorAlcanzable() {
  if (typeof navigator !== 'undefined' && navigator.onLine === false) return false;
  const control = new AbortController();
  const temporizador = setTimeout(() => control.abort(), PING_TIMEOUT_MS);
  try {
    const respuesta = await fetch(`${apiClient.defaults.baseURL}/`, { cache: 'no-store', signal: control.signal });
    return respuesta.status < 500;
  } catch {
    return false;
  } finally {
    clearTimeout(temporizador);
  }
}

export async function comprobarConexion() {
  const alcanzable = await servidorAlcanzable();
  if (alcanzable) marcarEnLinea();
  else marcarSinConexion();
  return alcanzable;
}

// ── Sincronización de la cola ────────────────────────────────────────────────

const detalleError = (error) => {
  const detalle = error?.response?.data?.detail;
  if (Array.isArray(detalle)) return detalle.map((d) => d.msg).join('; ');
  return detalle || error?.message || 'Error desconocido';
};

let sincronizacionEnCurso = null;

/**
 * Envía los cambios pendientes en el orden en que se hicieron.
 *  · Sin respuesta o error 5xx: se detiene y reintenta más tarde (el orden importa).
 *  · 401/403: la sesión ya no sirve; se detiene hasta que la matrona vuelva a entrar.
 *  · Otro 4xx (cita inexistente, atención ya registrada…): pasa a "conflictos" para
 *    que la matrona lo revise, y se sigue con el resto.
 */
export function sincronizarPendientes() {
  if (sincronizacionEnCurso) return sincronizacionEnCurso;
  sincronizacionEnCurso = (async () => {
    const { activo, enLinea } = obtenerEstado();
    if (!activo || !enLinea) return;
    actualizarEstado({ sincronizando: true, requiereLogin: false });
    try {
      const items = await db.pendientes.orderBy('id').toArray();
      for (const item of items) {
        try {
          await apiClient.request({ method: item.metodo, url: item.url, data: item.datos, timeout: 15000, _sinCola: true });
          await db.pendientes.delete(item.id);
        } catch (error) {
          const status = error?.response?.status;
          if (esErrorDeRed(error)) {
            marcarSinConexion();
            break;
          }
          if (status >= 500) break;
          if (status === 401 || status === 403) {
            actualizarEstado({ requiereLogin: true });
            break;
          }
          await db.transaction('rw', db.pendientes, db.conflictos, async () => {
            const { id, ...resto } = item;
            await db.conflictos.add({ ...resto, idPendiente: id, status, detalle: detalleError(error), rechazadoEn: Date.now() });
            await db.pendientes.delete(id);
          });
        }
      }
    } catch (error) {
      console.warn('[offline] Error al sincronizar:', error);
    } finally {
      await refrescarContadores();
      actualizarEstado({ sincronizando: false });
    }
  })().finally(() => {
    sincronizacionEnCurso = null;
  });
  return sincronizacionEnCurso;
}

export const listarConflictos = () => db.conflictos.orderBy('id').toArray();

export async function descartarConflicto(id) {
  await db.conflictos.delete(id);
  await refrescarContadores();
}

// ── Descarga de los datos del día ────────────────────────────────────────────

const CATALOGOS = [
  '/recetas/farmacos/',
  '/examenes/tipos/',
  '/derivaciones/destinos/',
  '/plantillas-anamnesis/',
  '/catalogos/cesfam/', // encabezado de los documentos impresos
];

async function enLotes(tareas, tamano) {
  const resultados = [];
  for (let i = 0; i < tareas.length; i += tamano) {
    resultados.push(...(await Promise.allSettled(tareas.slice(i, i + tamano).map((t) => t()))));
  }
  return resultados;
}

let descargaEnCurso = null;

/**
 * Guarda en el equipo lo que la matrona necesita para trabajar sin conexión:
 * su agenda de HOY y del SIGUIENTE DÍA HÁBIL (las citas se agendan con días de
 * anticipación: así, si mañana no hay internet al abrir la app, la agenda ya está),
 * la ficha e historial de cada paciente citada en esos dos días y los catálogos.
 * Si todo llegó bien, borra lo guardado antes de esta descarga (días anteriores).
 */
export function descargarDatosDelDia() {
  if (descargaEnCurso) return descargaEnCurso;
  descargaEnCurso = (async () => {
    const { activo, enLinea } = obtenerEstado();
    if (!activo || !enLinea) return false;
    actualizarEstado({ descargando: true });
    const inicio = Date.now();
    try {
      // Primero se envía lo pendiente: así lo descargado ya incluye esos cambios.
      await sincronizarPendientes();

      // Cada agenda queda guardada con su fecha (/citas/?fecha=…, ver adaptadorOffline.js).
      const hoy = fechaHoyLocal();
      const agendas = await Promise.all(
        [hoy, siguienteDiaHabil(hoy)].map((fecha) => apiClient.get('/citas/', { params: { fecha } }))
      );
      if (agendas.some((r) => r.offline)) return false;
      // El backend ya entrega sólo las citas de esta matrona; el filtro es un respaldo.
      const citas = agendas.flatMap((r) => citasDelProfesional(r.data, obtenerEstado().idProfesional));
      const pacientes = [...new Set(citas.map((c) => c.paciente_id).filter(Boolean))];

      const tareas = [
        ...CATALOGOS.map((url) => () => apiClient.get(url)),
        ...citas.map((c) => () => apiClient.get(`/citas/${c.id_cita}`)),
        ...pacientes.flatMap((id) => [
          () => apiClient.get(`/pacientes/${id}`),
          () => apiClient.get(`/pacientes/${id}/historial`),
        ]),
      ];
      const resultados = await enLotes(tareas, 4);
      const huboCorte = resultados.some(
        (r) => (r.status === 'fulfilled' && r.value?.offline) || (r.status === 'rejected' && esErrorDeRed(r.reason))
      );
      if (huboCorte) return false;

      await db.respuestas.where('guardadoEn').below(inicio).delete();
      const ahora = Date.now();
      await db.meta.put({ clave: CLAVE_ULTIMA_DESCARGA, valor: ahora });
      actualizarEstado({ ultimaDescarga: ahora });
      return true;
    } catch (error) {
      console.warn('[offline] No se pudieron descargar los datos del día:', error);
      return false;
    } finally {
      actualizarEstado({ descargando: false });
    }
  })().finally(() => {
    descargaEnCurso = null;
  });
  return descargaEnCurso;
}

export async function leerUltimaDescarga() {
  try {
    return (await db.meta.get(CLAVE_ULTIMA_DESCARGA))?.valor ?? null;
  } catch {
    return null;
  }
}

// ── Perfil para abrir la app sin conexión ────────────────────────────────────

const SIN_TOKENS = (usuario) => {
  const copia = { ...usuario };
  delete copia.idToken;
  delete copia.accessToken;
  return copia;
};

/** Guarda el perfil (sin tokens: esos los maneja Cognito) para reabrir sin conexión. */
export async function guardarPerfilOffline(usuario) {
  try {
    await db.meta.put({ clave: CLAVE_PERFIL, username: usuario.username, usuario: SIN_TOKENS(usuario) });
  } catch {
    // sin IndexedDB no hay modo offline
  }
}

export async function leerPerfilOffline(username) {
  try {
    const fila = await db.meta.get(CLAVE_PERFIL);
    return fila && fila.username === username ? fila.usuario : null;
  } catch {
    return null;
  }
}

/**
 * Al cerrar sesión: borra los datos clínicos guardados y el perfil.
 * Los cambios pendientes NO se borran: se envían en la próxima sesión con conexión.
 */
export async function limpiarDatosLocales() {
  try {
    await Promise.all([db.respuestas.clear(), db.meta.clear()]);
  } catch {
    // nada que limpiar
  }
  actualizarEstado({ ultimaDescarga: null });
}

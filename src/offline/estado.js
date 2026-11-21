import { useSyncExternalStore } from 'react';

/**
 * Estado global del modo sin conexión (fuera de React, porque lo usa también el
 * cliente HTTP). Las pantallas lo leen con useEstadoOffline().
 */
let estado = {
  activo: false,          // sólo true con sesión de matrona
  idProfesional: null,    // ficha de la matrona: se descargan sólo sus citas
  enLinea: typeof navigator === 'undefined' ? true : navigator.onLine,
  pendientes: 0,
  conflictos: 0,
  sincronizando: false,
  descargando: false,
  ultimaDescarga: null,   // timestamp (ms)
  requiereLogin: false,   // el servidor rechazó la sesión al sincronizar (401/403)
};

const oyentes = new Set();

export const obtenerEstado = () => estado;

export function actualizarEstado(cambios) {
  const nuevo = { ...estado, ...cambios };
  if (Object.keys(cambios).every((k) => nuevo[k] === estado[k])) return;
  estado = nuevo;
  oyentes.forEach((oyente) => oyente());
}

export function suscribir(oyente) {
  oyentes.add(oyente);
  return () => oyentes.delete(oyente);
}

export const marcarEnLinea = () => actualizarEstado({ enLinea: true });
export const marcarSinConexion = () => actualizarEstado({ enLinea: false });

export function useEstadoOffline() {
  return useSyncExternalStore(suscribir, obtenerEstado, obtenerEstado);
}

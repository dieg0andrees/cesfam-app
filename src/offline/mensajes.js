import { esErrorDeRed } from './adaptadorOffline';
import { obtenerEstado } from './estado';

/**
 * Mensajes del modo sin conexión para las pantallas de pacientes. Sin conexión sólo
 * están en el equipo las fichas de las pacientes citadas hoy y el siguiente día hábil
 * (no se descarga el padrón completo: datos clínicos sensibles, Ley 20.584).
 */
export const MENSAJE_BUSQUEDA_OFFLINE =
  'Sin conexión: solo se muestran sus pacientes citadas para hoy y el siguiente día hábil.';

export const MENSAJE_BUSQUEDA_OFFLINE_VACIA =
  'No hay fichas guardadas en este equipo que coincidan. Esta búsqueda requiere conexión.';

export const MENSAJE_FICHA_NO_GUARDADA =
  'Sin conexión: la ficha de esta paciente no está guardada en este equipo. ' +
  'Solo están disponibles las pacientes citadas para hoy y el siguiente día hábil.';

/**
 * ¿El error es porque no hay conexión y el dato no está guardado en el equipo?
 * Sólo aplica al modo sin conexión (sesión de matrona); para otros roles se sigue
 * mostrando el mensaje de error de servidor de cada pantalla.
 */
export function esFaltaDeDatosOffline(error) {
  const { activo, enLinea } = obtenerEstado();
  return activo && !enLinea && esErrorDeRed(error);
}

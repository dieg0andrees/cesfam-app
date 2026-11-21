import Dexie from 'dexie';

/**
 * Base local (IndexedDB) del modo sin conexión de la matrona.
 *
 *  respuestas  GET guardados: { clave, datos, guardadoEn }. Contiene la agenda de hoy y la
 *              del siguiente día hábil (clave /citas/?fecha=YYYY-MM-DD), cada cita, la
 *              ficha (/pacientes/{id}) e historial de las pacientes de esos dos días y los
 *              catálogos. Se borran al cerrar sesión, y en cada descarga completa se
 *              elimina lo anterior a ella.
 *  pendientes  Cambios hechos sin conexión, en orden (FIFO): { id, tipo, metodo, url, datos, creadoEn }.
 *              NO se borran al cerrar sesión: se envían en la próxima sesión con conexión.
 *  conflictos  Pendientes que el servidor rechazó (ej. la cita ya tenía atención). Se
 *              guardan para que la matrona los vea antes de descartarlos.
 *  meta        Valores sueltos: perfil de la sesión, fecha de la última descarga.
 */
export const db = new Dexie('cesfam-offline');

db.version(1).stores({
  respuestas: 'clave, guardadoEn',
  pendientes: '++id, creadoEn',
  conflictos: '++id, creadoEn',
  meta: 'clave',
});

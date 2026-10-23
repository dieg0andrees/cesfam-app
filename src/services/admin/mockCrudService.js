/**
 * mockCrudService.js — Fábrica de servicios CRUD simulados en memoria.
 *
 * Todos los mantenedores del portal de administración exponen la misma interfaz:
 *   listar(), crear(datos), actualizar(id, datos), cambiarEstado(id, activo)
 *
 * Las funciones son async y simulan latencia de red. Los errores imitan la forma
 * de un error de axios (error.response.status / error.response.data.detail), así
 * que al reemplazar estos servicios por llamadas reales a la API las páginas no
 * necesitan cambios.
 *
 * TODO(api): reemplazar cada servicio por llamadas a apiClient cuando existan
 * los endpoints en el backend.
 */

const DEMORA_BASE_MS = 350;
const DEMORA_VARIABLE_MS = 300;

const esperar = () =>
  new Promise((resolve) =>
    setTimeout(resolve, DEMORA_BASE_MS + Math.random() * DEMORA_VARIABLE_MS)
  );

const clonar = (valor) => structuredClone(valor);

// Normaliza texto para comparar duplicados: sin tildes, sin mayúsculas, sin espacios extremos.
const normalizar = (valor) =>
  String(valor ?? '')
    .normalize('NFD')
    .replace(/\p{Diacritic}/gu, '')
    .trim()
    .toLowerCase();

/** Crea un error con la misma forma que un error HTTP de axios. */
export function crearErrorSimulado(status, detail) {
  const error = new Error(detail);
  error.response = { status, data: { detail } };
  return error;
}

/**
 * @param {object}   config
 * @param {string}   config.idField        Nombre del campo identificador (ej. 'id_estado_cita').
 * @param {object[]} config.datosIniciales Registros ficticios de prueba.
 * @param {Array<{campo: string, mensaje: (valor: string) => string}>} [config.camposUnicos]
 *        Campos que no pueden repetirse (comparación sin tildes ni mayúsculas).
 * @param {string[]} [config.camposExcluidos] Campos que se reciben pero nunca se almacenan (ej. contraseña).
 * @param {string}   config.entidad        Nombre legible para mensajes de "no encontrado".
 */
export function crearServicioMock({
  idField,
  datosIniciales,
  camposUnicos = [],
  camposExcluidos = [],
  entidad,
}) {
  let registros = clonar(datosIniciales);

  const buscarIndice = (id) => registros.findIndex((r) => r[idField] === Number(id));

  const limpiar = (datos) => {
    const copia = { ...datos };
    delete copia[idField];
    camposExcluidos.forEach((campo) => delete copia[campo]);
    return copia;
  };

  const validarUnicidad = (datos, idActual = null) => {
    for (const { campo, mensaje } of camposUnicos) {
      const valor = normalizar(datos[campo]);
      if (!valor) continue;
      const duplicado = registros.some(
        (r) => r[idField] !== idActual && normalizar(r[campo]) === valor
      );
      if (duplicado) {
        throw crearErrorSimulado(409, mensaje(String(datos[campo]).trim()));
      }
    }
  };

  const obtenerOFallar = (id) => {
    const indice = buscarIndice(id);
    if (indice === -1) {
      throw crearErrorSimulado(404, `${entidad} con ID ${id} no encontrado.`);
    }
    return indice;
  };

  return {
    async listar() {
      await esperar();
      return clonar(registros);
    },

    async crear(datos) {
      await esperar();
      validarUnicidad(datos);
      const siguienteId = registros.reduce((max, r) => Math.max(max, r[idField]), 0) + 1;
      const nuevo = { activo: true, ...limpiar(datos), [idField]: siguienteId };
      registros = [...registros, nuevo];
      return clonar(nuevo);
    },

    async actualizar(id, datos) {
      await esperar();
      const indice = obtenerOFallar(id);
      validarUnicidad(datos, Number(id));
      const actualizado = { ...registros[indice], ...limpiar(datos) };
      registros = registros.map((r, i) => (i === indice ? actualizado : r));
      return clonar(actualizado);
    },

    async cambiarEstado(id, activo) {
      await esperar();
      const indice = obtenerOFallar(id);
      const actualizado = { ...registros[indice], activo: Boolean(activo) };
      registros = registros.map((r, i) => (i === indice ? actualizado : r));
      return clonar(actualizado);
    },
  };
}

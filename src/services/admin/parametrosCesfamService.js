/**
 * parametrosCesfamService.js — Parámetros del CESFAM (datos ficticios en memoria).
 *
 * A diferencia de los demás mantenedores es un registro único de configuración,
 * por lo que expone obtener() y actualizar(datos) en lugar de listar/crear/cambiarEstado.
 *
 * TODO(api): no existen modelo ni endpoints de parámetros del CESFAM en el backend.
 */
import { crearErrorSimulado } from './mockCrudService';

const DEMORA_MS = 450;

const esperar = () => new Promise((resolve) => setTimeout(resolve, DEMORA_MS));

let parametros = {
  nombre_cesfam: 'CESFAM de Prueba',
  direccion: 'Av. Ficticia 1234, Comuna de Ejemplo',
  telefono: '+56 2 2345 6789',
  correo_contacto: 'contacto@cesfam-prueba.cl',
  hora_inicio: '08:00',
  hora_termino: '17:00',
  duracion_cita_minutos: 30,
};

export const parametrosCesfamService = {
  async obtener() {
    await esperar();
    return { ...parametros };
  },

  async actualizar(datos) {
    await esperar();
    // Validación del lado del "servidor", para probar los mensajes de error de la API.
    if (datos.hora_termino <= datos.hora_inicio) {
      throw crearErrorSimulado(422, 'La hora de término debe ser posterior a la hora de inicio.');
    }
    parametros = { ...parametros, ...datos };
    return { ...parametros };
  },
};

export default parametrosCesfamService;

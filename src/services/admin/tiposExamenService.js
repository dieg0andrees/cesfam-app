/**
 * tiposExamenService.js — Mantenedor de Tipos de examen, conectado a la API.
 * Endpoints: /api/v1/admin/tipos-examen
 */
import { crearServicioApi } from './apiCrudService';

// Las claves deben coincidir con el backend (schemas/admin.py).
export const CATEGORIAS_EXAMEN = [
  { valor: 'laboratorio', etiqueta: 'Laboratorio' },
  { valor: 'imagenologia', etiqueta: 'Imagenología' },
  { valor: 'otro', etiqueta: 'Otro' },
];

export const tiposExamenService = crearServicioApi('/api/v1/admin/tipos-examen');

export default tiposExamenService;

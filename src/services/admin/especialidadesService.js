/**
 * especialidadesService.js — Mantenedor de Especialidades médicas, conectado a la API.
 * Endpoints: /api/v1/admin/especialidades
 * También lo usa el mantenedor de Profesionales para su lista de especialidades.
 */
import { crearServicioApi } from './apiCrudService';

export const especialidadesService = crearServicioApi('/api/v1/admin/especialidades');

export default especialidadesService;

/**
 * estadosCitaService.js — Mantenedor de Estados de cita, conectado a la API.
 * Endpoints: /api/v1/admin/estados-cita
 */
import { crearServicioApi } from './apiCrudService';

export const estadosCitaService = crearServicioApi('/api/v1/admin/estados-cita');

export default estadosCitaService;

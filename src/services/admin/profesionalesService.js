/**
 * profesionalesService.js — Mantenedor de Profesionales de matronería, conectado a la API.
 * Endpoints: /api/v1/admin/profesionales
 *
 * El backend guarda el RUT como "12.345.678-5" y detecta duplicados sin importar el formato.
 * Un profesional deshabilitado deja de aparecer en el agendamiento de la secretaría.
 */
import { crearServicioApi } from './apiCrudService';

export const profesionalesService = crearServicioApi('/api/v1/admin/profesionales');

export default profesionalesService;

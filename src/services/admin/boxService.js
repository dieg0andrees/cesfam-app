/**
 * boxService.js — Mantenedor de Box de atención, conectado a la API.
 * Endpoints: /api/v1/admin/box
 */
import { crearServicioApi } from './apiCrudService';

export const boxService = crearServicioApi('/api/v1/admin/box');

export default boxService;

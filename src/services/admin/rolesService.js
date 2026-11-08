/**
 * rolesService.js — Mantenedor de Roles, conectado a la API.
 * Endpoints: /api/v1/admin/roles
 *
 * Cada rol trae `es_sistema`: Administrador, Matrona y Secretaria los usan los
 * permisos del backend, así que no se pueden renombrar ni deshabilitar.
 */
import { crearServicioApi } from './apiCrudService';

export const rolesService = crearServicioApi('/api/v1/admin/roles');

export default rolesService;

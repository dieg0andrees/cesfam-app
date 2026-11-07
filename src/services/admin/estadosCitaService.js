/**
 * estadosCitaService.js — Mantenedor de Estados de cita, conectado a la API.
 *
 * Endpoints: /api/v1/admin/estados-cita (requiere rol Administrador).
 * El token de Cognito lo agrega el interceptor de apiClient. Los errores de la
 * API (401/403/404/409/422) llegan con `detail` y los traduce obtenerMensajeError.
 */
import { apiClient } from '../../api/axiosConfig';

const BASE = '/api/v1/admin/estados-cita';

export const estadosCitaService = {
  async listar() {
    const { data } = await apiClient.get(BASE);
    return data;
  },

  async crear(datos) {
    const { data } = await apiClient.post(BASE, datos);
    return data;
  },

  async actualizar(id, datos) {
    const { data } = await apiClient.put(`${BASE}/${id}`, datos);
    return data;
  },

  async cambiarEstado(id, activo) {
    const { data } = await apiClient.patch(`${BASE}/${id}/estado`, { activo });
    return data;
  },
};

export default estadosCitaService;

/**
 * parametrosCesfamService.js — Parámetros del CESFAM, conectado a la API.
 * Endpoints: GET / PUT /api/v1/admin/parametros
 *
 * A diferencia de los demás mantenedores es un registro único de configuración,
 * por lo que expone obtener() y actualizar(datos).
 */
import { apiClient } from '../../api/axiosConfig';

const BASE = '/api/v1/admin/parametros';

export const parametrosCesfamService = {
  async obtener() {
    const { data } = await apiClient.get(BASE);
    return data;
  },

  async actualizar(datos) {
    const { data } = await apiClient.put(BASE, datos);
    return data;
  },
};

export default parametrosCesfamService;

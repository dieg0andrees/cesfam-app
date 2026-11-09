/**
 * apiCrudService.js — Fábrica de servicios de mantenedor conectados a la API.
 *
 * Todos los mantenedores exponen la misma interfaz:
 *   listar(), crear(datos), actualizar(id, datos), cambiarEstado(id, activo)
 * sobre los endpoints estándar del backend (/api/v1/admin/{recurso}, requiere rol Administrador):
 *   GET / POST {base} · PUT {base}/{id} · PATCH {base}/{id}/estado  { activo }
 *
 * El token de Cognito lo agrega el interceptor de apiClient. Los errores de la API
 * (401/403/404/409/422) llegan con `detail` y los traduce obtenerMensajeError.
 *
 * @param {string} base Ruta del recurso, ej. '/api/v1/admin/roles'.
 * @param {(registro: object) => object} [transformar] Ajuste opcional de cada registro recibido.
 */
import { apiClient } from '../../api/axiosConfig';

const SIN_CAMBIOS = (registro) => registro;

export function crearServicioApi(base, transformar = SIN_CAMBIOS) {
  return {
    async listar() {
      const { data } = await apiClient.get(base);
      return data.map(transformar);
    },

    async crear(datos) {
      const { data } = await apiClient.post(base, datos);
      return transformar(data);
    },

    async actualizar(id, datos) {
      const { data } = await apiClient.put(`${base}/${id}`, datos);
      return transformar(data);
    },

    async cambiarEstado(id, activo) {
      const { data } = await apiClient.patch(`${base}/${id}/estado`, { activo });
      return transformar(data);
    },

    /** Eliminación física (DELETE). Sólo la exponen los recursos que la permiten (usuarios, profesionales). */
    async eliminar(id) {
      await apiClient.delete(`${base}/${id}`);
    },
  };
}

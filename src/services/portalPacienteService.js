/**
 * portalPacienteService.js — Cliente API del Portal del Paciente (/mi-salud).
 *
 * Todas las rutas están restringidas al rol Paciente en el backend y operan
 * exclusivamente sobre la ficha vinculada al usuario autenticado.
 */
import { apiClient } from '../api/axiosConfig';

export const portalPacienteService = {
  async obtenerResumen() {
    const { data } = await apiClient.get('/mi-salud/resumen');
    return data;
  },

  async obtenerPerfil() {
    const { data } = await apiClient.get('/mi-salud/perfil');
    return data;
  },

  async obtenerCatalogosPerfil() {
    const { data } = await apiClient.get('/mi-salud/catalogos-perfil');
    return data;
  },

  async actualizarPerfil(payload) {
    const { data } = await apiClient.patch('/mi-salud/perfil', payload);
    return data;
  },

  async obtenerCitas() {
    const { data } = await apiClient.get('/mi-salud/citas');
    return data;
  },

  async anularCita(idCita) {
    const { data } = await apiClient.patch(`/mi-salud/citas/${idCita}/anular`);
    return data;
  },

  async obtenerConsultas() {
    const { data } = await apiClient.get('/mi-salud/consultas');
    return data;
  },
};

export default portalPacienteService;

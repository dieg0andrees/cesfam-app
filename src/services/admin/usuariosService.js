/**
 * usuariosService.js — Mantenedor de Usuarios, conectado a la API.
 *
 * Endpoints: /api/v1/admin/usuarios (requiere rol Administrador).
 * El backend crea/deshabilita la cuenta en AWS Cognito y la guarda en usuario_sistema.
 * La contraseña nunca pasa por el portal: Cognito la genera y la envía por correo.
 */
import { apiClient } from '../../api/axiosConfig';
import { crearServicioApi } from './apiCrudService';

const BASE = '/api/v1/admin/usuarios';

// Campos planos derivados para la búsqueda y los filtros del listado (useCrudList).
const aFila = (usuario) => ({
  ...usuario,
  nombre_completo: [usuario.nombres, usuario.apellidos].filter(Boolean).join(' '),
  rut: usuario.profesional?.rut ?? '',
});

export const usuariosService = {
  ...crearServicioApi(BASE, aFila),

  /** Roles activos y profesionales sin cuenta, para los selects del formulario. */
  async obtenerOpciones() {
    const { data } = await apiClient.get(`${BASE}/opciones`);
    return data;
  },
};

export default usuariosService;

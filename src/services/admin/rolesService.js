/**
 * rolesService.js — Mantenedor de Roles (datos ficticios en memoria).
 *
 * TODO(api): el backend hoy solo expone GET y POST en /catalogos/roles/
 * (sin descripción ni activo). Reemplazar por apiClient cuando existan
 * PUT/PATCH y la baja lógica.
 */
import { crearServicioMock } from './mockCrudService';

const ROLES_PRUEBA = [
  { id_rol: 1, nombre: 'Administrador', descripcion: 'Acceso al portal de administración y mantenedores del sistema.', activo: true },
  { id_rol: 2, nombre: 'Matrona', descripcion: 'Registra atenciones clínicas, anamnesis y recetas del programa materno-infantil.', activo: true },
  { id_rol: 3, nombre: 'Secretaria', descripcion: 'Gestiona la recepción y el estado de llegada de las pacientes.', activo: true },
  { id_rol: 4, nombre: 'TENS', descripcion: 'Técnico en enfermería: apoyo en controles y toma de signos vitales.', activo: true },
  { id_rol: 5, nombre: 'Médico', descripcion: 'Atención de derivaciones y casos de mayor complejidad.', activo: true },
  { id_rol: 6, nombre: 'Auditor', descripcion: 'Rol de consulta para auditorías internas (en desuso).', activo: false },
];

export const rolesService = crearServicioMock({
  idField: 'id_rol',
  entidad: 'Rol',
  datosIniciales: ROLES_PRUEBA,
  camposUnicos: [
    { campo: 'nombre', mensaje: (nombre) => `Ya existe un rol con el nombre "${nombre}".` },
  ],
});

export default rolesService;

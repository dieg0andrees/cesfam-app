/**
 * estadosCitaService.js — Mantenedor de Estados de cita (datos ficticios en memoria).
 *
 * TODO(api): el backend hoy solo expone GET y POST en /catalogos/estados-cita/
 * (sin descripción, color ni activo). Reemplazar por apiClient cuando existan
 * PUT/PATCH y la baja lógica.
 */
import { crearServicioMock } from './mockCrudService';

const ESTADOS_CITA_PRUEBA = [
  { id_estado_cita: 1, nombre: 'Agendada', descripcion: 'Cita reservada, la paciente aún no llega al CESFAM.', color: '#f59e0b', activo: true },
  { id_estado_cita: 2, nombre: 'En sala de espera', descripcion: 'La paciente confirmó su llegada en recepción.', color: '#0ea5e9', activo: true },
  { id_estado_cita: 3, nombre: 'En atención', descripcion: 'La paciente está siendo atendida en box.', color: '#8b5cf6', activo: true },
  { id_estado_cita: 4, nombre: 'Atendida', descripcion: 'Atención clínica finalizada y registrada.', color: '#10b981', activo: true },
  { id_estado_cita: 5, nombre: 'Ausente', descripcion: 'La paciente no se presentó a la hora agendada.', color: '#ef4444', activo: true },
  { id_estado_cita: 6, nombre: 'Cancelada', descripcion: 'Cita anulada por la paciente o el CESFAM.', color: '#64748b', activo: true },
  { id_estado_cita: 7, nombre: 'Reagendada', descripcion: 'Estado antiguo, reemplazado por cancelar y agendar nuevamente.', color: '#ec4899', activo: false },
];

export const estadosCitaService = crearServicioMock({
  idField: 'id_estado_cita',
  entidad: 'Estado de cita',
  datosIniciales: ESTADOS_CITA_PRUEBA,
  camposUnicos: [
    { campo: 'nombre', mensaje: (nombre) => `Ya existe un estado de cita con el nombre "${nombre}".` },
  ],
});

export default estadosCitaService;

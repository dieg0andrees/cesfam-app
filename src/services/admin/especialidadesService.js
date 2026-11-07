/**
 * especialidadesService.js — Mantenedor de Especialidades médicas (datos ficticios en memoria).
 *
 * TODO(api): el backend hoy solo expone GET y POST en /profesionales/especialidades/
 * (sin descripción ni activo). Reemplazar por apiClient cuando existan
 * PUT/PATCH y la baja lógica.
 */
import { crearServicioMock } from './mockCrudService';

const ESPECIALIDADES_PRUEBA = [
  { id_especialidad: 1, nombre: 'Matronería', descripcion: 'Control prenatal, puerperio, salud sexual y reproductiva.', activo: true },
  { id_especialidad: 2, nombre: 'Ginecología', descripcion: 'Atención de patología ginecológica derivada desde matronería.', activo: true },
  { id_especialidad: 3, nombre: 'Obstetricia', descripcion: 'Seguimiento de embarazos de alto riesgo.', activo: true },
  { id_especialidad: 4, nombre: 'Medicina general', descripcion: '', activo: true },
  { id_especialidad: 5, nombre: 'Nutrición', descripcion: 'Evaluación nutricional de gestantes y puérperas.', activo: true },
  { id_especialidad: 6, nombre: 'Psicología', descripcion: 'Apoyo en salud mental perinatal.', activo: true },
  { id_especialidad: 7, nombre: 'Ecografía obstétrica', descripcion: 'Se derivan los exámenes al hospital de referencia.', activo: false },
];

export const especialidadesService = crearServicioMock({
  idField: 'id_especialidad',
  entidad: 'Especialidad',
  datosIniciales: ESPECIALIDADES_PRUEBA,
  camposUnicos: [
    { campo: 'nombre', mensaje: (nombre) => `Ya existe una especialidad con el nombre "${nombre}".` },
  ],
});

export default especialidadesService;

/**
 * profesionalesService.js — Mantenedor de Profesionales de matronería (datos ficticios en memoria).
 *
 * `especialidad_id` referencia a especialidadesService (id_especialidad).
 *
 * TODO(api): el backend hoy solo expone GET y POST en /profesionales/
 * (sin activo, y POST no valida RUT duplicado). Reemplazar por apiClient
 * cuando existan PUT/PATCH y la baja lógica.
 */
import { crearServicioMock } from './mockCrudService';

const PROFESIONALES_PRUEBA = [
  { id_profesional: 1, rut: '15.234.876-2', nombres: 'Camila Andrea', apellidos: 'Rojas Fuentes', especialidad_id: 1, activo: true },
  { id_profesional: 2, rut: '16.789.012-1', nombres: 'Valentina', apellidos: 'Soto Pizarro', especialidad_id: 1, activo: true },
  { id_profesional: 3, rut: '17.456.321-7', nombres: 'Javiera Paz', apellidos: 'Muñoz Contreras', especialidad_id: 1, activo: true },
  { id_profesional: 4, rut: '18.321.654-6', nombres: 'Francisca', apellidos: 'Díaz Valenzuela', especialidad_id: 1, activo: true },
  { id_profesional: 5, rut: '13.987.456-0', nombres: 'Andrés Felipe', apellidos: 'Morales Reyes', especialidad_id: 2, activo: true },
  { id_profesional: 6, rut: '19.654.123-3', nombres: 'Constanza', apellidos: 'Herrera Araya', especialidad_id: 5, activo: true },
  { id_profesional: 7, rut: '14.567.890-0', nombres: 'Daniela', apellidos: 'Castro Silva', especialidad_id: 6, activo: true },
  { id_profesional: 8, rut: '20.123.987-7', nombres: 'Ignacia', apellidos: 'Vergara Núñez', especialidad_id: 1, activo: false },
];

export const profesionalesService = crearServicioMock({
  idField: 'id_profesional',
  entidad: 'Profesional',
  datosIniciales: PROFESIONALES_PRUEBA,
  camposUnicos: [
    { campo: 'rut', mensaje: (rut) => `Ya existe un profesional registrado con el RUT ${rut}.` },
  ],
});

export default profesionalesService;

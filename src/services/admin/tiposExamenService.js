/**
 * tiposExamenService.js — Mantenedor de Tipos de examen (datos ficticios en memoria).
 *
 * TODO(api): no existen modelo ni endpoints de tipos de examen en el backend.
 */
import { crearServicioMock } from './mockCrudService';

export const CATEGORIAS_EXAMEN = [
  { valor: 'laboratorio', etiqueta: 'Laboratorio' },
  { valor: 'imagenologia', etiqueta: 'Imagenología' },
  { valor: 'otro', etiqueta: 'Otro' },
];

const TIPOS_EXAMEN_PRUEBA = [
  { id_tipo_examen: 1, nombre: 'Hemograma completo', categoria: 'laboratorio', descripcion: 'Recuento de células sanguíneas y hemoglobina.', activo: true },
  { id_tipo_examen: 2, nombre: 'Glicemia en ayunas', categoria: 'laboratorio', descripcion: 'Tamizaje de diabetes gestacional en primer control.', activo: true },
  { id_tipo_examen: 3, nombre: 'Prueba de tolerancia a la glucosa', categoria: 'laboratorio', descripcion: 'PTGO entre las 24 y 28 semanas de gestación.', activo: true },
  { id_tipo_examen: 4, nombre: 'Grupo sanguíneo y factor Rh', categoria: 'laboratorio', descripcion: '', activo: true },
  { id_tipo_examen: 5, nombre: 'Urocultivo', categoria: 'laboratorio', descripcion: 'Detección de bacteriuria asintomática.', activo: true },
  { id_tipo_examen: 6, nombre: 'VDRL', categoria: 'laboratorio', descripcion: 'Tamizaje de sífilis.', activo: true },
  { id_tipo_examen: 7, nombre: 'Test de VIH', categoria: 'laboratorio', descripcion: 'Requiere consentimiento informado.', activo: true },
  { id_tipo_examen: 8, nombre: 'Ecografía obstétrica precoz', categoria: 'imagenologia', descripcion: 'Antes de las 14 semanas para datar la gestación.', activo: true },
  { id_tipo_examen: 9, nombre: 'Ecografía obstétrica 22-24 semanas', categoria: 'imagenologia', descripcion: 'Evaluación morfológica fetal.', activo: true },
  { id_tipo_examen: 10, nombre: 'Mamografía', categoria: 'imagenologia', descripcion: '', activo: true },
  { id_tipo_examen: 11, nombre: 'Papanicolaou (PAP)', categoria: 'otro', descripcion: 'Citología cervical.', activo: true },
  { id_tipo_examen: 12, nombre: 'Monitoreo fetal basal', categoria: 'otro', descripcion: 'Registro basal no estresante (RBNE).', activo: true },
  { id_tipo_examen: 13, nombre: 'Radiografía de pelvis', categoria: 'imagenologia', descripcion: 'No indicada en gestantes; se mantiene por historial.', activo: false },
];

export const tiposExamenService = crearServicioMock({
  idField: 'id_tipo_examen',
  entidad: 'Tipo de examen',
  datosIniciales: TIPOS_EXAMEN_PRUEBA,
  camposUnicos: [
    { campo: 'nombre', mensaje: (nombre) => `Ya existe un tipo de examen con el nombre "${nombre}".` },
  ],
});

export default tiposExamenService;

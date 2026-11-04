/**
 * farmacosService.js — Mantenedor de Fármacos (datos ficticios en memoria).
 *
 * TODO(api): el backend expone GET y POST en /recetas/farmacos/ y ya tiene
 * baja lógica (activo), pero su modelo usa otros campos (principio_activo,
 * concentracion, forma_farmaceutica) y no tiene código interno, código MINSAL,
 * categoría ni vía. Faltan además PUT/PATCH.
 */
import { crearServicioMock } from './mockCrudService';

export const CATEGORIAS_FARMACO = [
  { valor: 'suplementos_gestacionales', etiqueta: 'Suplementos gestacionales' },
  { valor: 'analgesicos', etiqueta: 'Analgésicos / Antipiréticos' },
  { valor: 'inmunizaciones', etiqueta: 'Inmunizaciones gestante' },
  { valor: 'metabolico', etiqueta: 'Metabólico / Diabetes gestacional' },
  { valor: 'endocrinologia', etiqueta: 'Endocrinología / Tiroides' },
  { valor: 'antibioticos', etiqueta: 'Antibióticos' },
  { valor: 'anticonceptivos', etiqueta: 'Anticonceptivos' },
];

export const VIAS_ADMINISTRACION = [
  { valor: 'oral', etiqueta: 'Oral' },
  { valor: 'intramuscular', etiqueta: 'Intramuscular' },
  { valor: 'subcutanea', etiqueta: 'Subcutánea' },
  { valor: 'topica_vaginal', etiqueta: 'Tópica / Vaginal' },
  { valor: 'endovenosa', etiqueta: 'Endovenosa' },
];

const FARMACOS_PRUEBA = [
  { id_farmaco: 1, codigo_interno: 'MED-001', codigo_minsal: 'MIN-77012', nombre: 'Ácido fólico 1 mg', categoria: 'suplementos_gestacionales', via: 'oral', presentacion: 'Comprimidos recubiertos', activo: true },
  { id_farmaco: 2, codigo_interno: 'MED-002', codigo_minsal: 'MIN-77015', nombre: 'Sulfato ferroso 200 mg', categoria: 'suplementos_gestacionales', via: 'oral', presentacion: 'Grageas', activo: true },
  { id_farmaco: 3, codigo_interno: 'MED-003', codigo_minsal: 'MIN-10204', nombre: 'Paracetamol 500 mg', categoria: 'analgesicos', via: 'oral', presentacion: 'Comprimidos', activo: true },
  { id_farmaco: 4, codigo_interno: 'MED-004', codigo_minsal: 'MIN-99430', nombre: 'Vacuna dTpa (tos ferina)', categoria: 'inmunizaciones', via: 'intramuscular', presentacion: 'Frasco ampolla 0,5 mL', activo: true },
  { id_farmaco: 5, codigo_interno: 'MED-005', codigo_minsal: 'MIN-99431', nombre: 'Vacuna influenza', categoria: 'inmunizaciones', via: 'intramuscular', presentacion: 'Jeringa prellenada 0,5 mL', activo: true },
  { id_farmaco: 6, codigo_interno: 'MED-006', codigo_minsal: 'MIN-22901', nombre: 'Metformina 850 mg', categoria: 'metabolico', via: 'oral', presentacion: 'Comprimidos', activo: true },
  { id_farmaco: 7, codigo_interno: 'MED-007', codigo_minsal: 'MIN-33821', nombre: 'Levotiroxina 50 mcg', categoria: 'endocrinologia', via: 'oral', presentacion: 'Comprimidos ranurados', activo: true },
  { id_farmaco: 8, codigo_interno: 'MED-008', codigo_minsal: 'MIN-77044', nombre: 'Calcio 500 mg + vitamina D3', categoria: 'suplementos_gestacionales', via: 'oral', presentacion: 'Comprimidos masticables', activo: true },
  { id_farmaco: 9, codigo_interno: 'MED-009', codigo_minsal: 'MIN-41007', nombre: 'Clotrimazol 100 mg', categoria: 'antibioticos', via: 'topica_vaginal', presentacion: 'Óvulos vaginales', activo: true },
  { id_farmaco: 10, codigo_interno: 'MED-010', codigo_minsal: 'MIN-55120', nombre: 'Medroxiprogesterona 150 mg', categoria: 'anticonceptivos', via: 'intramuscular', presentacion: 'Ampolla 1 mL', activo: true },
  { id_farmaco: 11, codigo_interno: 'MED-011', codigo_minsal: 'MIN-08912', nombre: 'Amoxicilina 500 mg (lote descontinuado)', categoria: 'antibioticos', via: 'oral', presentacion: 'Cápsulas', activo: false },
];

export const farmacosService = crearServicioMock({
  idField: 'id_farmaco',
  entidad: 'Fármaco',
  datosIniciales: FARMACOS_PRUEBA,
  camposUnicos: [
    { campo: 'codigo_interno', mensaje: (codigo) => `Ya existe un fármaco con el código interno "${codigo}".` },
    { campo: 'codigo_minsal', mensaje: (codigo) => `Ya existe un fármaco con el código MINSAL "${codigo}".` },
    { campo: 'nombre', mensaje: (nombre) => `Ya existe un fármaco con el nombre "${nombre}".` },
  ],
});

export default farmacosService;

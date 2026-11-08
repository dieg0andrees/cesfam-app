/**
 * farmacosService.js — Mantenedor de Fármacos, conectado a la API.
 * Endpoints: /api/v1/admin/farmacos
 *
 * Los fármacos deshabilitados dejan de aparecer en el catálogo de recetas
 * (GET /recetas/farmacos/ sólo entrega los activos).
 */
import { crearServicioApi } from './apiCrudService';

// Las claves deben coincidir con el backend (schemas/admin.py).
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

export const farmacosService = crearServicioApi('/api/v1/admin/farmacos');

export default farmacosService;

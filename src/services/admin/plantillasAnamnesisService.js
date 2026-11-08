/**
 * plantillasAnamnesisService.js — Mantenedor de Plantillas de anamnesis, conectado a la API.
 * Endpoints: /api/v1/admin/plantillas-anamnesis
 */
import { crearServicioApi } from './apiCrudService';

// Las claves deben coincidir con el backend (schemas/admin.py).
export const TIPOS_ATENCION = [
  { valor: 'control_prenatal', etiqueta: 'Control prenatal' },
  { valor: 'control_puerperio', etiqueta: 'Control de puerperio' },
  { valor: 'control_ginecologico', etiqueta: 'Control ginecológico' },
  { valor: 'regulacion_fertilidad', etiqueta: 'Regulación de fertilidad' },
  { valor: 'otro', etiqueta: 'Otro' },
];

export const plantillasAnamnesisService = crearServicioApi('/api/v1/admin/plantillas-anamnesis');

export default plantillasAnamnesisService;

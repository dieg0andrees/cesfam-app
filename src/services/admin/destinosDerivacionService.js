/**
 * destinosDerivacionService.js — Mantenedor de Destinos de derivación, conectado a la API.
 * Endpoints: /api/v1/admin/destinos-derivacion
 *
 * Un destino deshabilitado deja de ofrecerse al derivar en la consulta clínica.
 */
import { crearServicioApi } from './apiCrudService';

// Las claves deben coincidir con el backend (schemas/admin.py).
export const TIPOS_DESTINO = [
  { valor: 'interno', etiqueta: 'Interno (CESFAM)' },
  { valor: 'externo', etiqueta: 'Externo (hospital u otro centro)' },
];

export const destinosDerivacionService = crearServicioApi('/api/v1/admin/destinos-derivacion');

export default destinosDerivacionService;

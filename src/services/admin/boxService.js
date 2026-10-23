/**
 * boxService.js — Mantenedor de Box de atención (datos ficticios en memoria).
 *
 * TODO(api): no existen modelo ni endpoints de box de atención en el backend.
 */
import { crearServicioMock } from './mockCrudService';

const BOX_PRUEBA = [
  { id_box: 1, codigo: 'BOX-01', nombre: 'Box Matrona 1', ubicacion: 'Sector Azul - Piso 1', activo: true },
  { id_box: 2, codigo: 'BOX-02', nombre: 'Box Matrona 2', ubicacion: 'Sector Azul - Piso 1', activo: true },
  { id_box: 3, codigo: 'BOX-03', nombre: 'Box Ginecológico', ubicacion: 'Sector Verde - Piso 1', activo: true },
  { id_box: 4, codigo: 'BOX-04', nombre: 'Box Ecografía', ubicacion: 'Sector Verde - Piso 2', activo: true },
  { id_box: 5, codigo: 'BOX-05', nombre: 'Sala de Monitoreo Fetal', ubicacion: 'Sector Verde - Piso 2', activo: true },
  { id_box: 6, codigo: 'BOX-06', nombre: 'Box Lactancia', ubicacion: 'Sector Rojo - Piso 1', activo: true },
  { id_box: 7, codigo: 'BOX-07', nombre: 'Box Toma de Muestras', ubicacion: 'Sector Rojo - Piso 1', activo: true },
  { id_box: 8, codigo: 'BOX-08', nombre: 'Box Matrona 3 (en remodelación)', ubicacion: 'Sector Azul - Piso 2', activo: false },
];

export const boxService = crearServicioMock({
  idField: 'id_box',
  entidad: 'Box',
  datosIniciales: BOX_PRUEBA,
  camposUnicos: [
    { campo: 'codigo', mensaje: (codigo) => `Ya existe un box con el código "${codigo}".` },
    { campo: 'nombre', mensaje: (nombre) => `Ya existe un box con el nombre "${nombre}".` },
  ],
});

export default boxService;

/**
 * plantillasAnamnesisService.js — Mantenedor de Plantillas de anamnesis (datos ficticios en memoria).
 *
 * TODO(api): no existen modelo ni endpoints de plantillas de anamnesis en el backend.
 */
import { crearServicioMock } from './mockCrudService';

export const TIPOS_ATENCION = [
  { valor: 'control_prenatal', etiqueta: 'Control prenatal' },
  { valor: 'control_puerperio', etiqueta: 'Control de puerperio' },
  { valor: 'control_ginecologico', etiqueta: 'Control ginecológico' },
  { valor: 'regulacion_fertilidad', etiqueta: 'Regulación de fertilidad' },
  { valor: 'otro', etiqueta: 'Otro' },
];

const PLANTILLAS_PRUEBA = [
  {
    id_plantilla: 1,
    nombre: 'Ingreso a control prenatal',
    tipo_atencion: 'control_prenatal',
    contenido:
      'FUM: \nEdad gestacional: \nGestaciones / Partos / Abortos: \nAntecedentes mórbidos: \nAntecedentes obstétricos: \nHábitos (tabaco, alcohol, drogas): \nMedicamentos en uso: \nMotivo de consulta: ',
    activo: true,
  },
  {
    id_plantilla: 2,
    nombre: 'Control prenatal de seguimiento',
    tipo_atencion: 'control_prenatal',
    contenido:
      'Edad gestacional: \nMovimientos fetales: \nContracciones: \nPérdida de líquido o sangrado: \nSíntomas desde el último control: \nAdherencia a suplementos: ',
    activo: true,
  },
  {
    id_plantilla: 3,
    nombre: 'Control de puerperio',
    tipo_atencion: 'control_puerperio',
    contenido:
      'Días post parto: \nTipo de parto: \nLactancia: \nLoquios: \nDolor / estado de herida: \nEstado de ánimo: \nMétodo anticonceptivo elegido: ',
    activo: true,
  },
  {
    id_plantilla: 4,
    nombre: 'Control ginecológico general',
    tipo_atencion: 'control_ginecologico',
    contenido:
      'FUM: \nCiclo menstrual: \nÚltimo PAP: \nÚltima mamografía: \nSintomatología actual: \nAntecedentes ginecológicos: ',
    activo: true,
  },
  {
    id_plantilla: 5,
    nombre: 'Ingreso a regulación de fertilidad',
    tipo_atencion: 'regulacion_fertilidad',
    contenido:
      'Método actual: \nMétodo solicitado: \nContraindicaciones: \nAntecedentes mórbidos: \nPresión arterial: \nConsejería entregada: ',
    activo: true,
  },
  {
    id_plantilla: 6,
    nombre: 'Consulta de morbilidad (versión anterior)',
    tipo_atencion: 'otro',
    contenido: 'Motivo de consulta: \nSíntomas: \nTiempo de evolución: ',
    activo: false,
  },
];

export const plantillasAnamnesisService = crearServicioMock({
  idField: 'id_plantilla',
  entidad: 'Plantilla de anamnesis',
  datosIniciales: PLANTILLAS_PRUEBA,
  camposUnicos: [
    { campo: 'nombre', mensaje: (nombre) => `Ya existe una plantilla con el nombre "${nombre}".` },
  ],
});

export default plantillasAnamnesisService;

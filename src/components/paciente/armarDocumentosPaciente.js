import { armarDocumentos } from '../consulta/armarDocumentos';

/**
 * Adapta una consulta del endpoint GET /mi-salud/consultas al formato que espera
 * `armarDocumentos` y `DocumentosImpresion.jsx`, evitando duplicar texto cuando
 * ya existen filas estructuradas en receta / orden_examen / derivaciones.
 */
export function armarDocumentosDesdeConsulta(consulta) {
  if (!consulta) return [];

  const farmacos = (consulta.receta?.detalles || []).map((det) => ({
    id_farmaco: det.id_farmaco,
    nombre: det.nombre,
    presentacion: det.presentacion || '',
    dosis: det.dosis,
    frecuencia: det.frecuencia,
    duracion: det.duracion,
    instrucciones: det.instrucciones || '',
  }));

  const otrosMedicamentos =
    farmacos.length > 0
      ? consulta.receta?.observaciones || ''
      : consulta.receta_medica || '';

  const examenes = (consulta.orden_examen?.detalles || []).map((det) => ({
    id_tipo_examen: det.id_tipo_examen,
    nombre: det.indicaciones ? `${det.nombre} (${det.indicaciones})` : det.nombre,
  }));

  const otrosExamenes =
    examenes.length > 0
      ? consulta.orden_examen?.observaciones || ''
      : consulta.ordenes_examen || '';

  const derivaciones = (consulta.derivaciones || []).map((d) => ({
    id_destino: d.id_destino,
    nombre: d.destino_nombre,
    tipo: d.destino_tipo || 'interno',
    prioridad: d.prioridad || 'normal',
    motivo: d.motivo || '',
  }));

  const otrasDerivaciones = derivaciones.length > 0 ? '' : consulta.derivaciones_texto || '';

  return armarDocumentos({
    farmacos,
    otrosMedicamentos,
    indicaciones: consulta.indicaciones || '',
    examenes,
    otrosExamenes,
    derivaciones,
    otrasDerivaciones,
  });
}

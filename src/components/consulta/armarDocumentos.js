/**
 * Arma los documentos imprimibles de una atención a partir de lo que la matrona
 * registró en la consulta. Sólo se generan los que tienen contenido:
 *
 *  · Receta e indicaciones: fármacos del catálogo, otros medicamentos e indicaciones.
 *  · Orden de exámenes: exámenes del catálogo y otros exámenes / indicaciones.
 *  · Derivación: UNA hoja por destino (cada servicio recibe la suya), más una hoja
 *    para las derivaciones escritas a mano, si las hay.
 *
 * Cada documento lleva una `clave` única (para elegir cuáles imprimir) y una
 * `etiqueta` para mostrarlo en el modal.
 */
export function armarDocumentos({
  farmacos = [],
  otrosMedicamentos = '',
  indicaciones = '',
  examenes = [],
  otrosExamenes = '',
  derivaciones = [],
  otrasDerivaciones = '',
}) {
  const documentos = [];
  const texto = (valor) => (valor || '').trim();

  if (farmacos.length > 0 || texto(otrosMedicamentos) || texto(indicaciones)) {
    const n = farmacos.length;
    documentos.push({
      clave: 'receta',
      tipo: 'receta',
      titulo: 'Receta médica e indicaciones',
      etiqueta: n > 0 ? `Receta (${n} fármaco${n === 1 ? '' : 's'})` : 'Receta e indicaciones',
      farmacos,
      otrosMedicamentos: texto(otrosMedicamentos),
      indicaciones: texto(indicaciones),
    });
  }

  if (examenes.length > 0 || texto(otrosExamenes)) {
    const n = examenes.length;
    documentos.push({
      clave: 'examenes',
      tipo: 'examenes',
      titulo: 'Orden de exámenes',
      etiqueta: n > 0 ? `Orden de exámenes (${n} ${n === 1 ? 'examen' : 'exámenes'})` : 'Orden de exámenes',
      examenes,
      otrosExamenes: texto(otrosExamenes),
    });
  }

  derivaciones.forEach((d) => {
    documentos.push({
      clave: `derivacion-${d.id_destino}`,
      tipo: 'derivacion',
      titulo: 'Interconsulta / Derivación',
      etiqueta: `Derivación a ${d.nombre}${d.prioridad === 'urgente' ? ' (URGENTE)' : ''}`,
      destino: d.nombre,
      tipoDestino: d.tipo,
      prioridad: d.prioridad,
      motivo: texto(d.motivo),
    });
  });

  if (texto(otrasDerivaciones)) {
    documentos.push({
      clave: 'derivacion-otras',
      tipo: 'derivacion',
      titulo: 'Interconsulta / Derivación',
      etiqueta: 'Otras derivaciones (escritas a mano)',
      destino: null,
      motivo: texto(otrasDerivaciones),
    });
  }

  return documentos;
}

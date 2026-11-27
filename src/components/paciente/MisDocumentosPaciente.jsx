import { useMemo, useState } from 'react';
import { Printer, Pill, FlaskConical, ArrowRightLeft, FileText, Loader2 } from 'lucide-react';
import { formatearFecha } from '../../utils/dateUtils';
import { armarDocumentosDesdeConsulta } from './armarDocumentosPaciente';

const FILTROS = [
  { id: 'todos', label: 'Todos' },
  { id: 'receta', label: 'Recetas' },
  { id: 'examenes', label: 'Órdenes de Examen' },
  { id: 'derivacion', label: 'Derivaciones' },
];

export default function MisDocumentosPaciente({ consultas, cargando, onImprimirConsulta }) {
  const [filtro, setFiltro] = useState('todos');

  const items = useMemo(() => {
    const lista = [];
    consultas.forEach((consulta) => {
      const docs = armarDocumentosDesdeConsulta(consulta);
      docs.forEach((doc) => {
        lista.push({
          uid: `${consulta.id_atencion}-${doc.clave}`,
          consulta,
          doc,
        });
      });
    });
    return lista;
  }, [consultas]);

  const filtrados = useMemo(
    () => (filtro === 'todos' ? items : items.filter((item) => item.doc.tipo === filtro)),
    [items, filtro]
  );

  const conteos = useMemo(
    () => ({
      todos: items.length,
      receta: items.filter((i) => i.doc.tipo === 'receta').length,
      examenes: items.filter((i) => i.doc.tipo === 'examenes').length,
      derivacion: items.filter((i) => i.doc.tipo === 'derivacion').length,
    }),
    [items]
  );

  if (cargando) {
    return (
      <div className="py-12 text-center text-sky-700">
        <Loader2 className="w-8 h-8 animate-spin mx-auto mb-3 text-[#00a0df]" />
        <p className="text-sm font-medium text-slate-500">Cargando recetas, órdenes y derivaciones...</p>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      {/* Barra de filtros */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 className="text-lg font-bold text-slate-900">Documentos Clínicos Emitidos</h2>
          <p className="text-xs text-slate-500">
            Usa el botón &ldquo;Imprimir / PDF&rdquo; para descargar o imprimir cada documento con formato oficial del CESFAM.
          </p>
        </div>
        <div className="flex flex-wrap gap-2">
          {FILTROS.map((f) => {
            const activo = filtro === f.id;
            return (
              <button
                key={f.id}
                type="button"
                onClick={() => setFiltro(f.id)}
                className={`px-3.5 py-1.5 rounded-xl text-xs font-bold border transition-colors cursor-pointer ${
                  activo
                    ? 'bg-[#00a0df] text-white border-[#00a0df] shadow-xs'
                    : 'bg-white text-slate-600 border-slate-200 hover:bg-slate-50'
                }`}
              >
                {f.label} ({conteos[f.id]})
              </button>
            );
          })}
        </div>
      </div>

      {filtrados.length === 0 ? (
        <div className="bg-slate-50 border border-dashed border-slate-300 rounded-2xl p-10 text-center">
          <FileText className="w-10 h-10 text-slate-300 mx-auto mb-2" />
          <h3 className="text-base font-bold text-slate-800">Sin documentos en esta categoría</h3>
          <p className="text-xs text-slate-500 mt-1">
            Aquí aparecerán automáticamente tus recetas médicas, órdenes de laboratorio y derivaciones emitidas en consulta.
          </p>
        </div>
      ) : (
        <div className="grid grid-cols-1 gap-4">
          {filtrados.map(({ uid, consulta, doc }) => {
            const esReceta = doc.tipo === 'receta';
            const esExamen = doc.tipo === 'examenes';
            const estilo = esReceta
              ? {
                  icon: Pill,
                  badge: 'bg-sky-50 text-sky-700 border-sky-200',
                  iconBox: 'bg-sky-50 text-sky-600 border-sky-100',
                  tipoLabel: 'Receta Médica',
                }
              : esExamen
              ? {
                  icon: FlaskConical,
                  badge: 'bg-purple-50 text-purple-700 border-purple-200',
                  iconBox: 'bg-purple-50 text-purple-600 border-purple-100',
                  tipoLabel: 'Orden de Exámenes',
                }
              : {
                  icon: ArrowRightLeft,
                  badge: 'bg-rose-50 text-rose-700 border-rose-200',
                  iconBox: 'bg-rose-50 text-rose-600 border-rose-100',
                  tipoLabel: 'Derivación / Interconsulta',
                };
            const Icon = estilo.icon;

            return (
              <div
                key={uid}
                className="bg-white rounded-2xl border border-slate-200 shadow-sm p-5 space-y-4 hover:border-slate-300 transition-colors"
              >
                {/* Cabecera del documento */}
                <div className="flex flex-wrap items-start justify-between gap-3 border-b border-slate-100 pb-3">
                  <div className="flex items-start gap-3">
                    <div className={`w-10 h-10 rounded-xl border flex items-center justify-center shrink-0 ${estilo.iconBox}`}>
                      <Icon size={20} />
                    </div>
                    <div>
                      <div className="flex flex-wrap items-center gap-2">
                        <span className={`px-2.5 py-0.5 rounded-full text-[11px] font-bold border ${estilo.badge}`}>
                          {estilo.tipoLabel}
                        </span>
                        {doc.prioridad === 'urgente' && (
                          <span className="px-2 py-0.5 rounded-full text-[11px] font-bold bg-rose-600 text-white uppercase">
                            Urgente
                          </span>
                        )}
                      </div>
                      <h3 className="text-base font-bold text-slate-900 mt-1">{doc.etiqueta}</h3>
                      <p className="text-xs text-slate-500">
                        📅 {formatearFecha(consulta.fecha_cita || consulta.fecha_atencion)}
                        {consulta.profesional
                          ? ` • ${consulta.profesional.nombres} ${consulta.profesional.apellidos} (${consulta.profesional.especialidad || 'Matrona'})`
                          : ''}
                        {consulta.diagnostico_principal ? ` • Dx: ${consulta.diagnostico_principal}` : ''}
                      </p>
                    </div>
                  </div>

                  <button
                    type="button"
                    onClick={() => onImprimirConsulta(consulta, [doc])}
                    className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl text-xs font-semibold bg-sky-600 hover:bg-sky-700 text-white shadow-xs transition-colors cursor-pointer"
                  >
                    <Printer size={14} />
                    <span>Imprimir / PDF</span>
                  </button>
                </div>

                {/* Cuerpo según tipo */}
                {esReceta && (
                  <div className="space-y-3 text-sm">
                    {doc.farmacos?.length > 0 && (
                      <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                        {doc.farmacos.map((f, idx) => (
                          <div
                            key={`${f.id_farmaco}-${idx}`}
                            className="bg-slate-50 rounded-xl border border-slate-200 p-3"
                          >
                            <div className="font-bold text-slate-900 text-sm">
                              {f.nombre}
                              {f.presentacion ? (
                                <span className="font-normal text-slate-500"> ({f.presentacion})</span>
                              ) : null}
                            </div>
                            <div className="text-xs text-sky-800 font-semibold mt-1">
                              {[f.dosis, f.frecuencia, f.duracion ? `por ${f.duracion}` : null]
                                .filter(Boolean)
                                .join(' · ')}
                            </div>
                            {f.instrucciones && (
                              <p className="text-xs text-slate-600 mt-1 italic">{f.instrucciones}</p>
                            )}
                          </div>
                        ))}
                      </div>
                    )}
                    {doc.otrosMedicamentos && (
                      <div className="bg-slate-50 rounded-xl border border-slate-200 p-3 text-xs text-slate-700 whitespace-pre-line">
                        <strong className="block text-slate-800 mb-1">Medicamentos / Observaciones:</strong>
                        {doc.otrosMedicamentos}
                      </div>
                    )}
                    {doc.indicaciones && (
                      <div className="bg-amber-50/70 rounded-xl border border-amber-200/80 p-3 text-xs text-slate-700 whitespace-pre-line">
                        <strong className="block text-amber-900 mb-1">Indicaciones clínicas:</strong>
                        {doc.indicaciones}
                      </div>
                    )}
                  </div>
                )}

                {esExamen && (
                  <div className="space-y-3 text-sm">
                    {doc.examenes?.length > 0 && (
                      <div className="flex flex-wrap gap-2">
                        {doc.examenes.map((ex) => (
                          <span
                            key={ex.id_tipo_examen}
                            className="inline-flex items-center px-3 py-1.5 rounded-xl text-xs font-semibold bg-purple-50 text-purple-900 border border-purple-200"
                          >
                            ✓ {ex.nombre}
                          </span>
                        ))}
                      </div>
                    )}
                    {doc.otrosExamenes && (
                      <div className="bg-slate-50 rounded-xl border border-slate-200 p-3 text-xs text-slate-700 whitespace-pre-line">
                        <strong className="block text-slate-800 mb-1">Otros exámenes / indicaciones:</strong>
                        {doc.otrosExamenes}
                      </div>
                    )}
                  </div>
                )}

                {doc.tipo === 'derivacion' && (
                  <div className="bg-slate-50 rounded-xl border border-slate-200 p-3.5 text-sm space-y-1.5">
                    {doc.destino && (
                      <div className="text-xs text-slate-700">
                        <strong className="text-slate-900">Destino:</strong> {doc.destino}
                        {doc.tipoDestino ? ` (${doc.tipoDestino === 'externo' ? 'externo' : 'interno'})` : ''}
                      </div>
                    )}
                    <div className="text-xs text-slate-700 whitespace-pre-line">
                      <strong className="text-slate-900">Motivo:</strong> {doc.motivo || 'Sin detalle adicional.'}
                    </div>
                  </div>
                )}
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}

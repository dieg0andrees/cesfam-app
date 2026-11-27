import { useState } from 'react';
import { Printer, Loader2, Stethoscope } from 'lucide-react';
import { formatearFecha } from '../../utils/dateUtils';
import { armarDocumentosDesdeConsulta } from './armarDocumentosPaciente';

export default function MisConsultasPaciente({ consultas, cargando, onImprimirConsulta }) {
  // null = estado inicial (abre automáticamente la consulta más reciente)
  const [openIds, setOpenIds] = useState(null);

  const effectiveOpenIds =
    openIds !== null
      ? openIds
      : new Set(consultas.length > 0 ? [consultas[0].id_atencion] : []);

  const toggle = (id) => {
    setOpenIds((prev) => {
      const base =
        prev !== null
          ? prev
          : new Set(consultas.length > 0 ? [consultas[0].id_atencion] : []);
      const next = new Set(base);
      if (next.has(id)) next.delete(id);
      else next.add(id);
      return next;
    });
  };

  if (cargando) {
    return (
      <div className="py-12 text-center text-sky-700">
        <Loader2 className="w-8 h-8 animate-spin mx-auto mb-3 text-[#00a0df]" />
        <p className="text-sm font-medium text-slate-500">Cargando tu historial de consultas...</p>
      </div>
    );
  }

  if (consultas.length === 0) {
    return (
      <div className="bg-slate-50 border border-dashed border-slate-300 rounded-2xl p-10 text-center">
        <Stethoscope className="w-10 h-10 text-slate-300 mx-auto mb-2" />
        <h3 className="text-base font-bold text-slate-800">Sin consultas clínicas registradas</h3>
        <p className="text-xs text-slate-500 mt-1 max-w-md mx-auto">
          Cuando finalices una atención en el CESFAM, aquí podrás consultar tu diagnóstico, indicaciones y documentos emitidos.
        </p>
      </div>
    );
  }

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap justify-between items-center gap-2 px-1">
        <span className="text-xs font-bold text-slate-500 uppercase tracking-wider">
          Cronología de Consultas ({consultas.length})
        </span>
        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={() => setOpenIds(new Set(consultas.map((c) => c.id_atencion)))}
            className="text-xs font-semibold text-slate-600 hover:text-sky-700 bg-slate-100 hover:bg-sky-50 px-2.5 py-1 rounded-md transition-colors cursor-pointer"
          >
            Expandir todo
          </button>
          <button
            type="button"
            onClick={() => setOpenIds(new Set())}
            className="text-xs font-semibold text-slate-600 hover:text-slate-900 bg-slate-100 hover:bg-slate-200 px-2.5 py-1 rounded-md transition-colors cursor-pointer"
          >
            Colapsar todo
          </button>
        </div>
      </div>

      <div className="space-y-4">
        {consultas.map((consulta, index) => {
          const isOpen = effectiveOpenIds.has(consulta.id_atencion);
          const numero = consultas.length - index;
          const docs = armarDocumentosDesdeConsulta(consulta);
          const tieneReceta = (consulta.receta?.detalles?.length || 0) > 0 || Boolean(consulta.receta_medica?.trim());
          const tieneExamenes = (consulta.orden_examen?.detalles?.length || 0) > 0 || Boolean(consulta.ordenes_examen?.trim());
          const tieneDerivaciones = (consulta.derivaciones?.length || 0) > 0 || Boolean(consulta.derivaciones_texto?.trim());

          return (
            <div
              key={consulta.id_atencion}
              className={`bg-white rounded-2xl shadow-sm border transition-all ${
                isOpen ? 'border-slate-300 shadow-md ring-1 ring-slate-200' : 'border-slate-200 hover:border-slate-300'
              }`}
            >
              {/* Cabecera del acordeón (mismo patrón visual que HistorialMedico) */}
              <div
                onClick={() => toggle(consulta.id_atencion)}
                className="px-6 py-4 cursor-pointer select-none transition-colors hover:bg-slate-50/80 rounded-2xl"
              >
                <div className="flex flex-wrap justify-between items-center gap-3">
                  <div className="flex items-center gap-3.5">
                    <span
                      className={`w-9 h-9 rounded-xl flex items-center justify-center font-bold text-xs transition-colors ${
                        isOpen ? 'bg-rose-500 text-white' : 'bg-slate-100 text-slate-700'
                      }`}
                    >
                      #{numero}
                    </span>
                    <div>
                      <div className="flex flex-wrap items-center gap-2">
                        <span className="font-bold text-slate-900 text-sm sm:text-base">
                          {consulta.motivo_consulta || 'Control Clínico'}
                        </span>
                        <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[11px] font-semibold bg-emerald-100 text-emerald-800">
                          ✓ {consulta.estado_cita || 'Atendida'}
                        </span>
                      </div>
                      <span className="text-xs text-slate-500 block mt-0.5">
                        📅 {formatearFecha(consulta.fecha_cita || consulta.fecha_atencion)}
                        {consulta.hora_cita ? ` · ${consulta.hora_cita} hrs` : ''}
                        {' • '}
                        <span className="text-slate-700 font-medium">
                          {consulta.profesional
                            ? `${consulta.profesional.nombres} ${consulta.profesional.apellidos} (${consulta.profesional.especialidad || 'Matrona'})`
                            : 'Profesional CESFAM'}
                        </span>
                        {consulta.box ? ` · ${consulta.box.nombre}` : ''}
                      </span>
                    </div>
                  </div>

                  <div className="flex items-center gap-2">
                    {docs.length > 0 && (
                      <button
                        type="button"
                        onClick={(e) => {
                          e.stopPropagation();
                          onImprimirConsulta(consulta, docs);
                        }}
                        className="inline-flex items-center gap-1.5 text-xs font-semibold px-3 py-1.5 rounded-lg border border-sky-200 bg-sky-50 text-sky-700 hover:bg-sky-100 transition-colors cursor-pointer"
                        title="Imprimir o guardar en PDF todos los documentos de esta consulta"
                      >
                        <Printer size={13} />
                        <span>Imprimir ({docs.length})</span>
                      </button>
                    )}

                    <button
                      type="button"
                      onClick={(e) => {
                        e.stopPropagation();
                        toggle(consulta.id_atencion);
                      }}
                      className="inline-flex items-center gap-1.5 text-xs font-semibold px-3 py-1.5 rounded-lg border border-slate-200 bg-white text-slate-700 hover:bg-slate-50 transition-all cursor-pointer"
                    >
                      <span>{isOpen ? 'Ocultar detalle' : 'Ver detalle'}</span>
                      <svg
                        width="14"
                        height="14"
                        viewBox="0 0 24 24"
                        fill="none"
                        stroke="currentColor"
                        strokeWidth="2.5"
                        strokeLinecap="round"
                        strokeLinejoin="round"
                        className={`transition-transform duration-200 ${isOpen ? 'rotate-180' : ''}`}
                      >
                        <polyline points="6 9 12 15 18 9" />
                      </svg>
                    </button>
                  </div>
                </div>

                {/* Diagnóstico principal visible en vista cerrada */}
                <div className="mt-3 flex items-start gap-2 bg-amber-50/90 border border-amber-200/80 px-3.5 py-2 rounded-xl">
                  <span className="text-[11px] font-bold uppercase tracking-wider text-amber-800 shrink-0 mt-0.5">
                    Diagnóstico Principal:
                  </span>
                  <span className="text-xs sm:text-sm font-semibold text-slate-800">
                    {consulta.diagnostico_principal || 'Sin diagnóstico registrado'}
                  </span>
                </div>
              </div>

              {/* Detalle desplegable (SIN anamnesis_actual; indicaciones separadas de receta) */}
              {isOpen && (
                <div className="px-6 pb-6 pt-3 border-t border-slate-100 space-y-5">
                  {/* Indicaciones clínicas */}
                  <div>
                    <h4 className="text-xs font-bold text-slate-400 uppercase tracking-wider mb-2">
                      Indicaciones de Tratamiento y Seguimiento
                    </h4>
                    <div className="bg-slate-50 p-4 rounded-xl border border-slate-200 text-sm text-slate-700 whitespace-pre-line leading-relaxed">
                      {consulta.indicaciones?.trim() || 'Sin indicaciones adicionales registradas.'}
                    </div>
                  </div>

                  {/* Grid Receta / Exámenes / Derivaciones */}
                  <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                    {/* Receta Médica */}
                    <div className="p-4 rounded-xl border border-slate-200 bg-slate-50/60 space-y-2">
                      <span className="text-xs font-bold text-sky-700 uppercase tracking-wider flex items-center gap-1.5">
                        💊 Receta Médica
                      </span>
                      {tieneReceta ? (
                        <div className="space-y-2 text-xs text-slate-700">
                          {consulta.receta?.detalles?.length > 0 && (
                            <ul className="space-y-1.5">
                              {consulta.receta.detalles.map((det) => (
                                <li key={det.id_detalle} className="bg-white p-2 rounded-lg border border-slate-200/80">
                                  <div className="font-bold text-slate-800">
                                    {det.nombre}
                                    {det.presentacion ? ` (${det.presentacion})` : ''}
                                  </div>
                                  <div className="text-slate-600 mt-0.5">
                                    {[det.dosis, det.frecuencia, det.duracion ? `por ${det.duracion}` : null]
                                      .filter(Boolean)
                                      .join(' · ')}
                                  </div>
                                  {det.instrucciones && (
                                    <div className="text-slate-500 italic mt-0.5">{det.instrucciones}</div>
                                  )}
                                </li>
                              ))}
                            </ul>
                          )}
                          {consulta.receta_medica?.trim() && (
                            <p className="whitespace-pre-line leading-relaxed text-slate-600">
                              {consulta.receta_medica}
                            </p>
                          )}
                        </div>
                      ) : (
                        <p className="text-xs text-slate-500">No se prescribieron medicamentos.</p>
                      )}
                    </div>

                    {/* Órdenes de Exámenes */}
                    <div className="p-4 rounded-xl border border-slate-200 bg-slate-50/60 space-y-2">
                      <span className="text-xs font-bold text-purple-700 uppercase tracking-wider flex items-center gap-1.5">
                        🔬 Órdenes de Examen
                      </span>
                      {tieneExamenes ? (
                        <div className="space-y-2 text-xs text-slate-700">
                          {consulta.orden_examen?.detalles?.length > 0 && (
                            <ul className="list-disc pl-4 space-y-1">
                              {consulta.orden_examen.detalles.map((det) => (
                                <li key={det.id_detalle}>
                                  <span className="font-semibold text-slate-800">{det.nombre}</span>
                                  {det.indicaciones ? ` — ${det.indicaciones}` : ''}
                                </li>
                              ))}
                            </ul>
                          )}
                          {(consulta.orden_examen?.observaciones?.trim() || consulta.ordenes_examen?.trim()) && (
                            <p className="whitespace-pre-line leading-relaxed text-slate-600">
                              {consulta.orden_examen?.observaciones?.trim() || consulta.ordenes_examen}
                            </p>
                          )}
                        </div>
                      ) : (
                        <p className="text-xs text-slate-500">Sin solicitudes de exámenes.</p>
                      )}
                    </div>

                    {/* Derivaciones */}
                    <div className="p-4 rounded-xl border border-slate-200 bg-slate-50/60 space-y-2">
                      <span className="text-xs font-bold text-rose-700 uppercase tracking-wider flex items-center gap-1.5">
                        🏥 Derivaciones
                      </span>
                      {tieneDerivaciones ? (
                        <div className="space-y-2 text-xs text-slate-700">
                          {consulta.derivaciones?.length > 0 && (
                            <ul className="space-y-1.5">
                              {consulta.derivaciones.map((d) => (
                                <li key={d.id_derivacion} className="bg-white p-2 rounded-lg border border-slate-200/80">
                                  <div className="flex items-center justify-between gap-1">
                                    <span className="font-bold text-slate-800">{d.destino_nombre}</span>
                                    {d.prioridad === 'urgente' && (
                                      <span className="px-1.5 py-0.5 rounded bg-rose-100 text-rose-700 text-[10px] font-bold uppercase">
                                        Urgente
                                      </span>
                                    )}
                                  </div>
                                  <div className="text-slate-600 mt-0.5">{d.motivo}</div>
                                </li>
                              ))}
                            </ul>
                          )}
                          {consulta.derivaciones_texto?.trim() && consulta.derivaciones.length === 0 && (
                            <p className="whitespace-pre-line leading-relaxed text-slate-600">
                              {consulta.derivaciones_texto}
                            </p>
                          )}
                        </div>
                      ) : (
                        <p className="text-xs text-slate-500">Sin derivaciones registradas.</p>
                      )}
                    </div>
                  </div>
                </div>
              )}
            </div>
          );
        })}
      </div>
    </div>
  );
}

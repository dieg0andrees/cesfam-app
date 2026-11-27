import { useState } from 'react';
import { Calendar, Clock, MapPin, User, XCircle, AlertTriangle, CheckCircle2, Loader2 } from 'lucide-react';
import { formatearFecha } from '../../utils/dateUtils';

const BADGE_POR_ESTADO = {
  1: 'bg-sky-50 text-sky-700 border-sky-200',       // Agendada
  2: 'bg-amber-50 text-amber-800 border-amber-200', // Recepcionada
  3: 'bg-purple-50 text-purple-700 border-purple-200', // En consulta
  4: 'bg-emerald-50 text-emerald-700 border-emerald-200', // Atendida
  5: 'bg-orange-50 text-orange-700 border-orange-200', // No asiste
  6: 'bg-rose-50 text-rose-700 border-rose-200',    // Anulada
};

function EstadoPill({ cita }) {
  const clase = BADGE_POR_ESTADO[cita.id_estado_cita] || 'bg-slate-100 text-slate-700 border-slate-200';
  return (
    <span className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-semibold border ${clase}`}>
      {cita.estado_cita?.nombre || 'Agendada'}
    </span>
  );
}

export default function MisCitasPaciente({ citas, cargando, onAnularCita, onVerConsultas }) {
  const [citaPorAnular, setCitaPorAnular] = useState(null);
  const [anulando, setAnulando] = useState(false);

  const proximas = citas?.proximas || [];
  const anteriores = citas?.anteriores || [];

  const confirmarAnulacion = async () => {
    if (!citaPorAnular) return;
    setAnulando(true);
    try {
      const ok = await onAnularCita(citaPorAnular.id_cita);
      if (ok) setCitaPorAnular(null);
    } finally {
      setAnulando(false);
    }
  };

  if (cargando) {
    return (
      <div className="py-12 text-center text-sky-700">
        <Loader2 className="w-8 h-8 animate-spin mx-auto mb-3 text-[#00a0df]" />
        <p className="text-sm font-medium text-slate-500">Cargando tu agenda de citas...</p>
      </div>
    );
  }

  return (
    <div className="space-y-8">
      {/* ── PRÓXIMAS CITAS ─────────────────────────────────────────────── */}
      <section>
        <div className="flex flex-wrap items-center justify-between gap-2 mb-4">
          <div>
            <h2 className="text-lg font-bold text-slate-900">Próximas Citas Agendadas</h2>
            <p className="text-xs text-slate-500">
              Si no puedes asistir a una cita agendada, puedes anularla para liberar la hora a otra persona.
            </p>
          </div>
          <span className="inline-flex items-center px-3 py-1 rounded-full text-xs font-bold bg-sky-50 text-sky-700 border border-sky-200">
            {proximas.length} próxima{proximas.length === 1 ? '' : 's'}
          </span>
        </div>

        {proximas.length === 0 ? (
          <div className="bg-slate-50 border border-dashed border-slate-300 rounded-2xl p-8 text-center">
            <Calendar className="w-10 h-10 text-slate-300 mx-auto mb-2" />
            <p className="text-sm font-semibold text-slate-700">No tienes próximas citas agendadas</p>
            <p className="text-xs text-slate-500 mt-1">
              Para solicitar una nueva hora, acércate a SOME o comunícate con tu CESFAM.
            </p>
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {proximas.map((cita) => (
              <div
                key={cita.id_cita}
                className="bg-white rounded-2xl border border-sky-200/80 shadow-sm p-5 flex flex-col justify-between gap-4 hover:border-sky-300 transition-colors"
              >
                <div className="space-y-3">
                  <div className="flex items-start justify-between gap-3">
                    <div className="flex items-center gap-3">
                      <div className="w-11 h-11 rounded-xl bg-sky-50 text-[#00a0df] border border-sky-100 flex items-center justify-center shrink-0">
                        <Calendar size={20} />
                      </div>
                      <div>
                        <p className="text-base font-bold text-slate-900">
                          {formatearFecha(cita.fecha_cita)}
                        </p>
                        <div className="flex items-center gap-1.5 text-xs font-semibold text-sky-700">
                          <Clock size={13} />
                          <span>{cita.hora_cita} hrs</span>
                        </div>
                      </div>
                    </div>
                    <EstadoPill cita={cita} />
                  </div>

                  <div className="space-y-1.5 text-sm text-slate-600 border-t border-slate-100 pt-3">
                    <div className="flex items-center gap-2">
                      <User size={15} className="text-slate-400 shrink-0" />
                      <span className="font-medium text-slate-800">
                        {cita.profesional
                          ? `${cita.profesional.nombres} ${cita.profesional.apellidos}`
                          : 'Profesional por asignar'}
                      </span>
                      {cita.profesional?.especialidad && (
                        <span className="text-xs text-slate-500">({cita.profesional.especialidad})</span>
                      )}
                    </div>
                    <div className="flex items-center gap-2">
                      <MapPin size={15} className="text-slate-400 shrink-0" />
                      <span className="text-xs text-slate-600">
                        {cita.box
                          ? `${cita.box.nombre} · ${cita.box.codigo}${cita.box.ubicacion ? ` (${cita.box.ubicacion})` : ''}`
                          : 'Box por confirmar en recepción'}
                      </span>
                    </div>
                  </div>
                </div>

                {cita.puede_anular && (
                  <div className="pt-2 border-t border-slate-100 flex justify-end">
                    <button
                      type="button"
                      onClick={() => setCitaPorAnular(cita)}
                      className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl text-xs font-semibold text-rose-700 bg-rose-50 hover:bg-rose-100 border border-rose-200 transition-colors cursor-pointer"
                    >
                      <XCircle size={14} />
                      <span>Anular cita</span>
                    </button>
                  </div>
                )}
              </div>
            ))}
          </div>
        )}
      </section>

      {/* ── HISTORIAL DE CITAS ANTERIORES ──────────────────────────────── */}
      <section>
        <div className="flex flex-wrap items-center justify-between gap-2 mb-4">
          <div>
            <h2 className="text-lg font-bold text-slate-900">Citas Anteriores</h2>
            <p className="text-xs text-slate-500">
              Registro de citas atendidas, anuladas o pasadas.
            </p>
          </div>
          <span className="inline-flex items-center px-3 py-1 rounded-full text-xs font-semibold bg-slate-100 text-slate-600 border border-slate-200">
            {anteriores.length} registro{anteriores.length === 1 ? '' : 's'}
          </span>
        </div>

        {anteriores.length === 0 ? (
          <div className="bg-slate-50 border border-slate-200 rounded-2xl p-6 text-center text-sm text-slate-500">
            Aún no registras citas anteriores en el sistema.
          </div>
        ) : (
          <div className="overflow-x-auto border border-slate-200 rounded-2xl">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="bg-slate-50 border-b border-slate-200 text-xs font-bold uppercase tracking-wider text-slate-500">
                  <th className="py-3 px-4">Fecha y Hora</th>
                  <th className="py-3 px-4">Profesional</th>
                  <th className="py-3 px-4">Box</th>
                  <th className="py-3 px-4">Estado</th>
                  <th className="py-3 px-4 text-right">Detalle</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 text-sm">
                {anteriores.map((cita) => (
                  <tr key={cita.id_cita} className="hover:bg-slate-50/80 transition-colors">
                    <td className="py-3.5 px-4 whitespace-nowrap">
                      <div className="font-semibold text-slate-800">{formatearFecha(cita.fecha_cita)}</div>
                      <div className="text-xs text-slate-500">{cita.hora_cita} hrs</div>
                    </td>
                    <td className="py-3.5 px-4">
                      <div className="font-medium text-slate-800">
                        {cita.profesional
                          ? `${cita.profesional.nombres} ${cita.profesional.apellidos}`
                          : '—'}
                      </div>
                      <div className="text-xs text-slate-500">{cita.profesional?.especialidad || 'Matrona'}</div>
                    </td>
                    <td className="py-3.5 px-4 text-xs text-slate-600">
                      {cita.box ? `${cita.box.nombre} (${cita.box.codigo})` : '—'}
                    </td>
                    <td className="py-3.5 px-4">
                      <EstadoPill cita={cita} />
                    </td>
                    <td className="py-3.5 px-4 text-right">
                      {cita.tiene_atencion ? (
                        <button
                          type="button"
                          onClick={onVerConsultas}
                          className="inline-flex items-center gap-1 text-xs font-semibold text-sky-700 hover:text-sky-900 bg-sky-50 hover:bg-sky-100 px-3 py-1.5 rounded-lg border border-sky-200 transition-colors cursor-pointer"
                        >
                          <CheckCircle2 size={13} />
                          <span>Ver consulta</span>
                        </button>
                      ) : (
                        <span className="text-xs text-slate-400">—</span>
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </section>

      {/* ── MODAL DE CONFIRMACIÓN DE ANULACIÓN ─────────────────────────── */}
      {citaPorAnular && (
        <div
          className="fixed inset-0 z-50 bg-slate-900/50 backdrop-blur-xs flex items-center justify-center p-4"
          role="dialog"
          aria-modal="true"
          aria-labelledby="modal-anular-titulo"
        >
          <div className="bg-white rounded-2xl shadow-2xl border border-slate-200 max-w-md w-full p-6 space-y-4">
            <div className="flex items-start gap-3">
              <div className="w-10 h-10 rounded-xl bg-rose-100 text-rose-600 flex items-center justify-center shrink-0">
                <AlertTriangle size={20} />
              </div>
              <div>
                <h3 id="modal-anular-titulo" className="text-base font-bold text-slate-900">
                  ¿Confirmas anular esta cita?
                </h3>
                <p className="text-sm text-slate-600 mt-1">
                  Se anulará tu cita del{' '}
                  <strong>{formatearFecha(citaPorAnular.fecha_cita)}</strong> a las{' '}
                  <strong>{citaPorAnular.hora_cita} hrs</strong>
                  {citaPorAnular.profesional
                    ? ` con ${citaPorAnular.profesional.nombres} ${citaPorAnular.profesional.apellidos}`
                    : ''}
                  . El bloque horario quedará disponible para otra persona.
                </p>
              </div>
            </div>

            <div className="flex justify-end gap-2 pt-2">
              <button
                type="button"
                disabled={anulando}
                onClick={() => setCitaPorAnular(null)}
                className="px-4 py-2 rounded-xl text-sm font-semibold text-slate-700 bg-slate-100 hover:bg-slate-200 transition-colors cursor-pointer disabled:opacity-50"
              >
                Mantener cita
              </button>
              <button
                type="button"
                disabled={anulando}
                onClick={confirmarAnulacion}
                className="inline-flex items-center gap-2 px-4 py-2 rounded-xl text-sm font-semibold text-white bg-rose-600 hover:bg-rose-700 transition-colors cursor-pointer disabled:opacity-60"
              >
                {anulando && <Loader2 size={15} className="animate-spin" />}
                <span>Sí, anular cita</span>
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

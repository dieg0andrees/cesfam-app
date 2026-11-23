import { useEffect, useState } from 'react';
import { AlertTriangle, CloudOff, Download, LogIn, RefreshCw, Trash2, Wifi, X } from 'lucide-react';
import { useEstadoOffline } from '../../offline/estado';
import { descargarDatosDelDia, descartarConflicto, listarConflictos } from '../../offline/sincronizacion';

const hora = (ms) => (ms ? new Date(ms).toLocaleTimeString('es-CL', { hour: '2-digit', minute: '2-digit' }) : null);
const fechaYHora = (ms) =>
  new Date(ms).toLocaleString('es-CL', { weekday: 'long', day: 'numeric', month: 'long', hour: '2-digit', minute: '2-digit' });
const esDeHoy = (ms) => Boolean(ms) && new Date(ms).toDateString() === new Date().toDateString();
const cambios = (n) => `${n} cambio${n === 1 ? '' : 's'}`;

/** Qué era el cambio rechazado, en palabras de la matrona. */
function describirConflicto(c) {
  if (c.tipo === 'atencion') return `Atención de la cita N° ${c.datos?.id_cita} (diagnóstico: ${c.datos?.diagnostico_principal || '—'})`;
  const id = c.url?.match(/\/citas\/(\d+)/)?.[1];
  return `Cambio de estado de la cita N° ${id}`;
}

function ModalConflictos({ onCerrar }) {
  const [conflictos, setConflictos] = useState(null);
  const [abierto, setAbierto] = useState(null);

  useEffect(() => {
    listarConflictos()
      .then(setConflictos)
      .catch(() => setConflictos([]));
  }, []);

  const descartar = async (c) => {
    const aviso =
      c.tipo === 'atencion'
        ? '¿Descartar esta atención? Los datos clínicos registrados sin conexión se perderán. Cópielos antes si los necesita.'
        : '¿Descartar este cambio de estado?';
    if (!window.confirm(aviso)) return;
    await descartarConflicto(c.id);
    setConflictos((prev) => prev.filter((x) => x.id !== c.id));
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/40 p-4" role="dialog" aria-modal="true">
      <div className="max-h-[85vh] w-full max-w-2xl overflow-y-auto rounded-xl bg-white p-5 shadow-xl">
        <div className="mb-3 flex items-start justify-between gap-3">
          <div>
            <h2 className="text-lg font-bold text-slate-800">Cambios rechazados por el servidor</h2>
            <p className="text-sm text-slate-500">
              Se hicieron sin conexión y, al enviarlos, el servidor no los aceptó. Revise cada uno antes de descartarlo.
            </p>
          </div>
          <button onClick={onCerrar} className="rounded p-1 text-slate-400 hover:bg-slate-100" aria-label="Cerrar">
            <X size={18} />
          </button>
        </div>

        {conflictos === null && <p className="text-sm text-slate-500">Cargando…</p>}
        {conflictos?.length === 0 && <p className="text-sm text-slate-500">No hay cambios rechazados.</p>}

        <ul className="space-y-3">
          {conflictos?.map((c) => (
            <li key={c.id} className="rounded-lg border border-rose-200 bg-rose-50 p-3">
              <div className="flex items-start justify-between gap-3">
                <div className="text-sm">
                  <p className="font-semibold text-slate-800">{describirConflicto(c)}</p>
                  <p className="text-rose-700">Motivo: {c.detalle}</p>
                  <p className="text-xs text-slate-500">
                    Registrado el {new Date(c.creadoEn).toLocaleString('es-CL')}
                  </p>
                </div>
                <div className="flex shrink-0 gap-2">
                  {c.tipo === 'atencion' && (
                    <button
                      onClick={() => setAbierto(abierto === c.id ? null : c.id)}
                      className="rounded border border-slate-300 bg-white px-2 py-1 text-xs font-semibold text-slate-700 hover:bg-slate-50"
                    >
                      {abierto === c.id ? 'Ocultar datos' : 'Ver datos'}
                    </button>
                  )}
                  <button
                    onClick={() => descartar(c)}
                    className="inline-flex items-center gap-1 rounded border border-rose-300 bg-white px-2 py-1 text-xs font-semibold text-rose-700 hover:bg-rose-100"
                  >
                    <Trash2 size={12} /> Descartar
                  </button>
                </div>
              </div>
              {abierto === c.id && (
                <pre className="mt-2 whitespace-pre-wrap rounded bg-white p-2 text-xs text-slate-700">
                  {[
                    `Motivo de consulta: ${c.datos?.motivo_consulta || '—'}`,
                    `Diagnóstico: ${c.datos?.diagnostico_principal || '—'}`,
                    `Anamnesis:\n${c.datos?.anamnesis_actual || '—'}`,
                    c.datos?.receta_medica ? `Receta:\n${c.datos.receta_medica}` : null,
                    c.datos?.indicaciones ? `Indicaciones:\n${c.datos.indicaciones}` : null,
                    c.datos?.ordenes_examen ? `Exámenes:\n${c.datos.ordenes_examen}` : null,
                    c.datos?.derivaciones ? `Derivaciones:\n${c.datos.derivaciones}` : null,
                  ]
                    .filter(Boolean)
                    .join('\n\n')}
                </pre>
              )}
            </li>
          ))}
        </ul>
      </div>
    </div>
  );
}

/**
 * Estado de la conexión para la matrona: sin conexión, cambios por enviar,
 * datos del día guardados y cambios rechazados. No se muestra a otros roles.
 */
export default function BarraConexion() {
  const { activo, enLinea, pendientes, conflictos, sincronizando, descargando, ultimaDescarga, requiereLogin } =
    useEstadoOffline();
  const [verConflictos, setVerConflictos] = useState(false);

  if (!activo) return null;

  let tono = 'border-emerald-200 bg-emerald-50 text-emerald-800';
  let icono = <Wifi size={16} />;
  let mensaje = esDeHoy(ultimaDescarga)
    ? `Con conexión. Datos del día guardados en este equipo a las ${hora(ultimaDescarga)}.`
    : 'Con conexión. Aún no se guardan los datos del día en este equipo.';

  if (!enLinea) {
    tono = 'border-amber-300 bg-amber-50 text-amber-900';
    icono = <CloudOff size={16} />;
    // Una descarga de un día anterior también sirve: incluye la agenda del siguiente día hábil.
    if (esDeHoy(ultimaDescarga)) {
      mensaje = `Sin conexión: trabajando con los datos guardados a las ${hora(ultimaDescarga)}.`;
    } else if (ultimaDescarga) {
      mensaje = `Sin conexión: trabajando con los datos guardados el ${fechaYHora(ultimaDescarga)}.`;
    } else {
      mensaje = 'Sin conexión y sin datos guardados en este equipo.';
    }
    if (pendientes > 0) mensaje += ` ${cambios(pendientes)} se enviarán al volver la conexión.`;
  } else if (requiereLogin) {
    tono = 'border-rose-300 bg-rose-50 text-rose-800';
    icono = <LogIn size={16} />;
    mensaje = `Su sesión expiró: cierre sesión y vuelva a entrar para enviar ${cambios(pendientes)} pendientes.`;
  } else if (sincronizando || pendientes > 0) {
    tono = 'border-sky-200 bg-sky-50 text-sky-800';
    icono = <RefreshCw size={16} className={sincronizando ? 'animate-spin' : ''} />;
    mensaje = sincronizando ? `Enviando ${cambios(pendientes)} hechos sin conexión…` : `${cambios(pendientes)} por enviar.`;
  }

  return (
    <>
      <div className={`flex flex-wrap items-center gap-x-4 gap-y-2 border-b px-4 py-2 text-sm ${tono}`} role="status">
        <span className="inline-flex items-center gap-2 font-medium">
          {icono}
          {mensaje}
        </span>
        <div className="ml-auto flex flex-wrap items-center gap-2">
          {conflictos > 0 && (
            <button
              onClick={() => setVerConflictos(true)}
              className="inline-flex items-center gap-1 rounded-md border border-rose-300 bg-white px-2.5 py-1 text-xs font-semibold text-rose-700 hover:bg-rose-50"
            >
              <AlertTriangle size={14} /> {cambios(conflictos)} rechazado{conflictos === 1 ? '' : 's'}: revisar
            </button>
          )}
          {enLinea && (
            <button
              onClick={() => descargarDatosDelDia()}
              disabled={descargando}
              className="inline-flex items-center gap-1 rounded-md border border-current/30 bg-white px-2.5 py-1 text-xs font-semibold hover:bg-white/70 disabled:opacity-60"
            >
              <Download size={14} className={descargando ? 'animate-pulse' : ''} />
              {descargando ? 'Guardando datos…' : 'Actualizar datos del día'}
            </button>
          )}
        </div>
      </div>
      {verConflictos && <ModalConflictos onCerrar={() => setVerConflictos(false)} />}
    </>
  );
}

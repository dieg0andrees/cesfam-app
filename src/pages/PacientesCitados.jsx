import { useState, useEffect, useCallback } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { apiClient } from '../api/axiosConfig';

// ─────────────────────────────────────────────────────────────
// CONSTANTES
// ─────────────────────────────────────────────────────────────

const POLLING_INTERVAL_MS = 10000; // 10 segundos

// Nombres de estado que llegan desde la API (deben coincidir con la BD)
const ESTADO = {
  EN_SALA:  'En sala',
  AGENDADA: 'Agendada',
  AUSENTE:  'Ausente',
  ATENDIDA: 'Atendida',
};

// ─────────────────────────────────────────────────────────────
// HELPERS
// ─────────────────────────────────────────────────────────────

function getNombrePaciente(cita) {
  if (!cita) return 'el paciente';
  if (cita.paciente) return `${cita.paciente.nombres} ${cita.paciente.apellidos}`;
  return 'Paciente';
}

// ─────────────────────────────────────────────────────────────
// SUB-COMPONENTES
// ─────────────────────────────────────────────────────────────

/**
 * Badge de estado 100% dinámico leído desde cita.estado_cita.nombre.
 * Colores de la línea gráfica del sistema.
 */
function EstadoBadge({ nombreEstado }) {
  const nombre = nombreEstado || 'Agendada';

  if (nombre === ESTADO.EN_SALA) {
    return (
      <span className="inline-flex items-center gap-1 bg-sky-100 text-sky-700 font-bold text-xs px-3 py-1 rounded-full uppercase tracking-wide">
        <svg width="10" height="10" viewBox="0 0 24 24" fill="currentColor">
          <path d="M20 6L9 17l-5-5" stroke="currentColor" strokeWidth="3" fill="none" strokeLinecap="round" strokeLinejoin="round"/>
        </svg>
        En sala
      </span>
    );
  }
  if (nombre === ESTADO.ATENDIDA || nombre === 'Atendido') {
    return (
      <span className="inline-flex items-center gap-1 bg-emerald-100 text-emerald-700 font-bold text-xs px-3 py-1 rounded-full uppercase tracking-wide">
        <svg width="10" height="10" viewBox="0 0 24 24" fill="currentColor">
          <path d="M20 6L9 17l-5-5" stroke="currentColor" strokeWidth="3" fill="none" strokeLinecap="round" strokeLinejoin="round"/>
        </svg>
        Atendida
      </span>
    );
  }
  if (nombre === ESTADO.AUSENTE || nombre === 'No se presentó') {
    return (
      <span className="inline-flex items-center gap-1 bg-slate-100 text-slate-500 font-bold text-xs px-3 py-1 rounded-full uppercase tracking-wide">
        <svg width="10" height="10" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5">
          <circle cx="12" cy="12" r="10"/><line x1="15" y1="9" x2="9" y2="15"/><line x1="9" y1="9" x2="15" y2="15"/>
        </svg>
        Ausente
      </span>
    );
  }
  // Agendada (default)
  return (
    <span className="inline-flex items-center gap-1 bg-yellow-100 text-yellow-800 font-bold text-xs px-3 py-1 rounded-full uppercase tracking-wide">
      <svg width="10" height="10" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5">
        <circle cx="12" cy="12" r="10"/><line x1="12" y1="8" x2="12" y2="12"/><line x1="12" y1="16" x2="12.01" y2="16"/>
      </svg>
      Agendado
    </span>
  );
}

/**
 * Indicador de solo lectura para la columna "Llegada (Sala de Espera)".
 * Refleja el estado de la BD. La Matrona NO puede modificarlo.
 */
function IndicadorLlegada({ nombreEstado }) {
  const enSala = nombreEstado === ESTADO.EN_SALA;

  if (enSala) {
    return (
      <div className="inline-flex items-center gap-2">
        {/* Pulso verde animado */}
        <span className="relative flex h-2.5 w-2.5">
          <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-emerald-400 opacity-75" />
          <span className="relative inline-flex rounded-full h-2.5 w-2.5 bg-emerald-500" />
        </span>
        <span style={{ fontSize: '0.8rem', fontWeight: '600', color: '#059669' }}>
          En sala de espera
        </span>
      </div>
    );
  }

  return (
    <div className="inline-flex items-center gap-2">
      <span className="relative inline-flex rounded-full h-2.5 w-2.5 bg-slate-300" />
      <span style={{ fontSize: '0.8rem', fontWeight: '600', color: 'var(--text-muted, #94a3b8)' }}>
        Ausente / No ha llegado
      </span>
    </div>
  );
}

// ─────────────────────────────────────────────────────────────
// COMPONENTE PRINCIPAL
// ─────────────────────────────────────────────────────────────

export default function PacientesCitados() {
  const navigate = useNavigate();

  const [citas, setCitas]               = useState([]);
  const [cargando, setCargando]         = useState(true);
  const [error, setError]               = useState(null);
  const [alertMessage, setAlertMessage] = useState('');

  // ── Llamadas locales (solo afectan UI, no persisten en BD) ──
  // Mantenemos el conteo de llamados en un Map local para no
  // perderlos entre polls sin necesidad de un endpoint extra.
  const [llamados, setLlamados] = useState({});

  // ─────────────────────────────────────────────────────────
  // FETCH + POLLING (cada 10 s)
  // ─────────────────────────────────────────────────────────

  const fetchCitas = useCallback(async () => {
    try {
      setError(null);
      const response = await apiClient.get('/citas/');
      setCitas(response.data);
    } catch (err) {
      console.error('[PacientesCitados] Error al obtener citas:', err);
      setError('No se pudo conectar con el servidor. Reintentando…');
    } finally {
      setCargando(false);
    }
  }, []);

  useEffect(() => {
    // Carga inicial (muestra spinner solo la primera vez)
    setCargando(true);
    fetchCitas();

    // Polling: refresca silenciosamente cada 10 s
    const intervalo = setInterval(fetchCitas, POLLING_INTERVAL_MS);

    // Limpieza: cancela el intervalo al desmontar el componente
    return () => clearInterval(intervalo);
  }, [fetchCitas]);

  // ─────────────────────────────────────────────────────────
  // ACCIONES
  // ─────────────────────────────────────────────────────────

  const triggerAlert = (message) => {
    setAlertMessage(message);
    setTimeout(() => {
      setAlertMessage((current) => (current === message ? '' : current));
    }, 6000);
  };

  /**
   * Llamar — solo actualiza el estado local de llamados.
   * No requiere petición a la API.
   */
  const handleLlamar = (id) => {
    setLlamados((prev) => {
      const siguiente = (prev[id] || 0) + 1;
      const cita = citas.find((c) => c.id_cita === id);
      triggerAlert(
        `📢 LLAMADO EN SALA: "${getNombrePaciente(cita)}, favor de ingresar al box de Matrona." (Llamado N° ${siguiente})`
      );
      return { ...prev, [id]: siguiente };
    });
  };

  /**
   * Iniciar consulta — solo habilitado si la cita está "En sala".
   */
  const handleIniciarConsulta = (id) => {
    navigate(`/consulta/${id}`);
  };

  // ─────────────────────────────────────────────────────────
  // RENDER
  // ─────────────────────────────────────────────────────────

  return (
    <div className="citados-container">

      {/* ── CABECERA ───────────────────────────────────────── */}
      <div className="page-header">
        <div className="page-title-group">
          <h1 className="page-title">
            Pacientes citados de{' '}
            {citas[0]?.profesional
              ? `${citas[0].profesional.nombres} ${citas[0].profesional.apellidos}`
              : '…'}
          </h1>
          <span className="page-subtitle">
            Listado oficial de atenciones citadas para hoy. Se actualiza automáticamente cada{' '}
            {POLLING_INTERVAL_MS / 1000} segundos.
          </span>
        </div>

        <div style={{ display: 'flex', gap: '0.75rem', alignItems: 'center' }}>
          {/* Indicador de polling */}
          <div
            title="Datos en tiempo real — se actualizan cada 10 s"
            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold"
            style={{ backgroundColor: '#ecfdf5', color: '#059669', border: '1px solid #a7f3d0' }}
          >
            <span className="relative flex h-2 w-2">
              <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-emerald-400 opacity-75" />
              <span className="relative inline-flex rounded-full h-2 w-2 bg-emerald-500" />
            </span>
            En vivo
          </div>

          <Link to="/" className="btn-back">
            <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round">
              <line x1="19" y1="12" x2="5" y2="12" />
              <polyline points="12 19 5 12 12 5" />
            </svg>
            <span>Volver al Inicio</span>
          </Link>
        </div>
      </div>

      {/* ── ALERT BANNER ───────────────────────────────────── */}
      {alertMessage && (
        <div className="alert-banner">
          <span>{alertMessage}</span>
          <button className="btn-alert-close" onClick={() => setAlertMessage('')}>
            &times;
          </button>
        </div>
      )}

      {/* ── BANNER: Cargando ────────────────────────────────── */}
      {cargando && (
        <div style={{ padding: '1rem', textAlign: 'center', fontWeight: '500', color: 'var(--primary-dark, #0284c7)' }}>
          Cargando citas…
        </div>
      )}

      {/* ── BANNER: Error ───────────────────────────────────── */}
      {error && (
        <div style={{ padding: '1rem', color: '#dc2626', backgroundColor: '#fee2e2', borderRadius: '6px', marginBottom: '1rem', textAlign: 'center' }}>
          {error}
        </div>
      )}

      {/* ── TABLA ───────────────────────────────────────────── */}
      <div className="table-card">
        <div className="table-responsive">
          <table className="clinical-table">
            <thead>
              <tr>
                <th>Estado</th>
                <th>Nombre Paciente</th>
                <th>Hora Cita</th>
                {/* ← Renombrado: ya no hay checkbox, es solo lectura */}
                <th style={{ textAlign: 'center' }}>Llegada (Sala de Espera)</th>
                <th style={{ textAlign: 'center' }}>Llamados Sala</th>
                <th style={{ textAlign: 'right' }}>Acciones Clínicas</th>
              </tr>
            </thead>
            <tbody>
              {citas.length === 0 && !cargando ? (
                <tr>
                  <td colSpan="6" style={{ textAlign: 'center', padding: '3rem', color: 'var(--text-muted)' }}>
                    No hay pacientes citados para hoy.
                  </td>
                </tr>
              ) : (
                citas.map((cita) => {
                  // Lee el nombre del estado desde la API (fuente única de verdad)
                  const nombreEstado  = cita.estado_cita?.nombre ?? 'Agendada';
                  const enSala        = nombreEstado === ESTADO.EN_SALA;
                  const isInactive    = nombreEstado === ESTADO.ATENDIDA || nombreEstado === 'Atendido' || nombreEstado === 'No se presentó';
                  const hora          = cita.hora_cita || '';
                  const pacienteRut   = cita.paciente?.rut;
                  const contadorLlamados = llamados[cita.id_cita] || 0;

                  return (
                    <tr key={cita.id_cita} style={{ opacity: isInactive ? 0.65 : 1 }}>

                      {/* ── ESTADO (badge dinámico) ─────────────────── */}
                      <td>
                        <EstadoBadge nombreEstado={nombreEstado} />
                      </td>

                      {/* ── NOMBRE PACIENTE ─────────────────────────── */}
                      <td>
                        <div style={{ fontWeight: '600', color: isInactive ? 'var(--text-muted)' : 'var(--text-main)' }}>
                          {cita.paciente
                            ? `${cita.paciente.nombres} ${cita.paciente.apellidos}`
                            : 'Paciente no asignado'}
                        </div>
                        <div style={{ fontSize: '0.75rem', color: 'var(--text-muted)', marginTop: '0.15rem' }}>
                          {pacienteRut ? `RUT: ${pacienteRut}` : ''}
                        </div>
                      </td>

                      {/* ── HORA ────────────────────────────────────── */}
                      <td style={{ fontWeight: '700', color: isInactive ? 'var(--text-muted)' : 'var(--primary-dark)' }}>
                        {hora} {hora && !hora.includes('hrs') ? 'hrs' : ''}
                      </td>

                      {/* ── LLEGADA: indicador solo-lectura ─────────── */}
                      {/*   ELIMINADO: checkbox interactivo              */}
                      {/*   NUEVO: reflejo del estado de la BD           */}
                      <td style={{ textAlign: 'center' }}>
                        <IndicadorLlegada nombreEstado={nombreEstado} />
                      </td>

                      {/* ── LLAMADOS ────────────────────────────────── */}
                      <td style={{ textAlign: 'center', fontWeight: '600' }}>
                        {contadorLlamados > 0 ? (
                          <span style={{ color: 'var(--accent-dark)', backgroundColor: 'var(--accent-light)', padding: '0.2rem 0.5rem', borderRadius: '4px', fontSize: '0.8rem' }}>
                            Llamado {contadorLlamados} {contadorLlamados === 1 ? 'vez' : 'veces'}
                          </span>
                        ) : (
                          <span style={{ color: 'var(--text-muted)', fontSize: '0.8rem' }}>
                            Sin llamar
                          </span>
                        )}
                      </td>

                      {/* ── ACCIONES CLÍNICAS ────────────────────────── */}
                      <td style={{ textAlign: 'right' }}>
                        <div className="action-group" style={{ justifyContent: 'flex-end' }}>

                          {/* Llamar — disponible si la paciente está en sala */}
                          <button
                            onClick={() => handleLlamar(cita.id_cita)}
                            disabled={!enSala || isInactive}
                            className="btn-action btn-action-secondary"
                            title={enSala ? 'Llamar paciente por altavoz' : 'La paciente aún no está en sala'}
                          >
                            <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round">
                              <path d="M10.29 3.86L1.82 18a2 2 0 0 0 1.71 3h16.94a2 2 0 0 0 1.71-3L13.71 3.86a2 2 0 0 0-3.42 0z" />
                              <line x1="12" y1="9" x2="12" y2="13" />
                              <line x1="12" y1="17" x2="12.01" y2="17" />
                            </svg>
                            <span>Llamar</span>
                          </button>

                          {/*
                            "Iniciar consulta" — SOLO habilitado si la paciente
                            está en sala ("En sala"). Si está "Agendada" (no llegó),
                            el botón aparece deshabilitado y visualmente gris.
                          */}
                          <button
                            onClick={() => handleIniciarConsulta(cita.id_cita)}
                            disabled={!enSala || isInactive}
                            className="btn-action btn-action-primary"
                            title={
                              enSala
                                ? 'Comenzar atención clínica'
                                : 'Disponible solo cuando la paciente esté en sala de espera'
                            }
                            style={
                              !enSala && !isInactive
                                ? {
                                    opacity: 0.45,
                                    cursor: 'not-allowed',
                                    filter: 'grayscale(1)',
                                  }
                                : {}
                            }
                          >
                            <span>Iniciar consulta</span>
                          </button>

                        </div>
                      </td>

                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}

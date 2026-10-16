import { useState, useEffect, useCallback } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { apiClient } from '../api/axiosConfig';

// ─────────────────────────────────────────────────────────────
// CONSTANTES
// ─────────────────────────────────────────────────────────────

const POLLING_INTERVAL_MS = 10000; // 10 segundos

// Nombres de estado que llegan desde la API (deben coincidir con la BD)
const ESTADO = {
  AGENDADA:    'Agendada',
  EN_SALA:     'En sala',
  EN_CONSULTA: 'En consulta',
  ATENDIDA:    'Atendida',   // estado final / "Finalizada"
  AUSENTE:     'Ausente',
};

// IDs de estado_cita en el catálogo de la BD
const ESTADO_ID = {
  AGENDADA:    1,
  EN_SALA:     2,
  AUSENTE:     3,
  ATENDIDA:    4,
  // 5 = Cancelada (reservado, sin uso activo)
  EN_CONSULTA: 6,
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
 * Cubre los 4 estados reales de la BD + Ausente.
 */
function EstadoBadge({ nombreEstado }) {
  const nombre = nombreEstado || ESTADO.AGENDADA;

  // ── En sala ──────────────────────────── azul cielo
  if (nombre === ESTADO.EN_SALA) {
    return (
      <span className="inline-flex items-center gap-1 bg-sky-100 text-sky-700 font-bold text-xs px-3 py-1 rounded-full uppercase tracking-wide">
        <svg width="10" height="10" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5">
          <circle cx="12" cy="12" r="10"/><line x1="12" y1="8" x2="12" y2="12"/><line x1="12" y1="16" x2="12.01" y2="16"/>
        </svg>
        En sala
      </span>
    );
  }

  // ── En consulta ──────────────────────── violeta / índigo
  if (nombre === ESTADO.EN_CONSULTA) {
    return (
      <span className="inline-flex items-center gap-1 bg-violet-100 text-violet-700 font-bold text-xs px-3 py-1 rounded-full uppercase tracking-wide">
        <svg width="10" height="10" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round">
          <path d="M20 6L9 17l-5-5"/>
        </svg>
        En consulta
      </span>
    );
  }

  // ── Atendida / Finalizada ─────────────── verde esmeralda
  if (nombre === ESTADO.ATENDIDA || nombre === 'Atendido' || nombre === 'Finalizada') {
    return (
      <span className="inline-flex items-center gap-1 bg-emerald-100 text-emerald-700 font-bold text-xs px-3 py-1 rounded-full uppercase tracking-wide">
        <svg width="10" height="10" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round">
          <path d="M20 6L9 17l-5-5"/>
        </svg>
        Atendida
      </span>
    );
  }

  // ── Ausente ───────────────────────────── gris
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

  // ── Agendada (default) ────────────────── amarillo
  return (
    <span className="inline-flex items-center gap-1 bg-yellow-100 text-yellow-800 font-bold text-xs px-3 py-1 rounded-full uppercase tracking-wide">
      <svg width="10" height="10" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5">
        <circle cx="12" cy="12" r="10"/><line x1="12" y1="8" x2="12" y2="12"/><line x1="12" y1="16" x2="12.01" y2="16"/>
      </svg>
      Agendada
    </span>
  );
}

/**
 * Indicador de solo lectura para la columna "Llegada (Sala de Espera)".
 * Verde pulsante → paciente presente (En sala, En consulta, Atendida).
 * Gris → paciente aún no ha llegado (Agendada) o ausente.
 */
function IndicadorLlegada({ nombreEstado }) {
  // La paciente ya llegó al establecimiento si superó el estado "Agendada"
  const yaLlego =
    nombreEstado === ESTADO.EN_SALA ||
    nombreEstado === ESTADO.EN_CONSULTA ||
    nombreEstado === ESTADO.ATENDIDA ||
    nombreEstado === 'Atendido' ||
    nombreEstado === 'Finalizada';

  if (yaLlego) {
    // Texto contextual según sub-estado
    const texto =
      nombreEstado === ESTADO.EN_CONSULTA ? 'En consulta con Matrona'
      : nombreEstado === ESTADO.ATENDIDA || nombreEstado === 'Atendido' || nombreEstado === 'Finalizada' ? 'Atención finalizada'
      : 'En sala de espera';

    return (
      <div className="inline-flex items-center gap-2">
        {/* Pulso verde animado */}
        <span className="relative flex h-2.5 w-2.5">
          <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-emerald-400 opacity-75" />
          <span className="relative inline-flex rounded-full h-2.5 w-2.5 bg-emerald-500" />
        </span>
        <span style={{ fontSize: '0.8rem', fontWeight: '600', color: '#059669' }}>
          {texto}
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
   * Iniciar consulta — SOLO disponible cuando estado === "En sala".
   * PATCH → estado "En consulta" (ID 5). Luego navega al formulario clínico.
   */
  const handleIniciarConsulta = async (id) => {
    try {
      await apiClient.patch(`/citas/${id}/estado`, { nuevo_estado_id: ESTADO_ID.EN_CONSULTA });
      // Actualización optimista: badge cambia de inmediato
      setCitas((prev) =>
        prev.map((c) =>
          c.id_cita === id
            ? { ...c, estado_cita: { ...c.estado_cita, nombre: ESTADO.EN_CONSULTA } }
            : c
        )
      );
    } catch (err) {
      console.error('[handleIniciarConsulta] Error al actualizar estado:', err);
      triggerAlert('⚠️ No se pudo actualizar el estado en la base de datos. Verifique la conexión.');
    }
    navigate(`/consulta/${id}`);
  };

  /**
   * Finalizar consulta — SOLO disponible cuando estado === "En consulta".
   * PATCH → estado "Atendida" (ID 4). No navega; la fila queda en estado final.
   */
  const handleFinalizarConsulta = async (id) => {
    try {
      await apiClient.patch(`/citas/${id}/estado`, { nuevo_estado_id: ESTADO_ID.ATENDIDA });
      // Actualización optimista
      setCitas((prev) =>
        prev.map((c) =>
          c.id_cita === id
            ? { ...c, estado_cita: { ...c.estado_cita, nombre: ESTADO.ATENDIDA } }
            : c
        )
      );
      triggerAlert('✅ Atención finalizada correctamente.');
    } catch (err) {
      console.error('[handleFinalizarConsulta] Error al actualizar estado:', err);
      triggerAlert('⚠️ No se pudo finalizar la atención. Verifique la conexión.');
    }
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
                  // ── Variables derivadas del estado (fuente única: API) ───────
                  const nombreEstado     = cita.estado_cita?.nombre ?? ESTADO.AGENDADA;
                  const esAgendada       = nombreEstado === ESTADO.AGENDADA;
                  const esEnSala         = nombreEstado === ESTADO.EN_SALA;
                  const esEnConsulta     = nombreEstado === ESTADO.EN_CONSULTA;
                  const esAtendida       = nombreEstado === ESTADO.ATENDIDA || nombreEstado === 'Atendido' || nombreEstado === 'Finalizada';
                  const esAusente        = nombreEstado === ESTADO.AUSENTE;
                  // Fila "inactiva" (atenuada): atención finalizada o ausente
                  const isInactive       = esAtendida || esAusente;

                  const hora             = cita.hora_cita || '';
                  const pacienteRut      = cita.paciente?.rut;
                  const contadorLlamados = llamados[cita.id_cita] || 0;

                  return (
                    <tr key={cita.id_cita} style={{ opacity: isInactive ? 0.6 : 1 }}>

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

                          {/* Botón Llamar — solo disponible en "En sala" */}
                          <button
                            onClick={() => handleLlamar(cita.id_cita)}
                            disabled={!esEnSala}
                            className="btn-action btn-action-secondary"
                            title={esEnSala ? 'Llamar paciente por altavoz' : 'La paciente aún no está en sala'}
                          >
                            <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round">
                              <path d="M10.29 3.86L1.82 18a2 2 0 0 0 1.71 3h16.94a2 2 0 0 0 1.71-3L13.71 3.86a2 2 0 0 0-3.42 0z" />
                              <line x1="12" y1="9" x2="12" y2="13" />
                              <line x1="12" y1="17" x2="12.01" y2="17" />
                            </svg>
                            <span>Llamar</span>
                          </button>

                          {/*
                            Botón de acción principal — cambia según el estado:
                            · Agendada    → deshabilitado, gris
                            · En sala     → azul  "Iniciar consulta"  → PATCH ID 5
                            · En consulta → ámbar "Finalizar consulta"→ PATCH ID 4
                            · Atendida    → deshabilitado, gris "Atención finalizada"
                          */}

                          {/* AGENDADA: deshabilitado */}
                          {esAgendada && (
                            <button
                              disabled
                              className="btn-action btn-action-primary"
                              style={{ opacity: 0.4, cursor: 'not-allowed', filter: 'grayscale(1)' }}
                              title="Disponible solo cuando la paciente esté en sala de espera"
                            >
                              <span>Iniciar consulta</span>
                            </button>
                          )}

                          {/* EN SALA: azul → inicia consulta */}
                          {esEnSala && (
                            <button
                              onClick={() => handleIniciarConsulta(cita.id_cita)}
                              className="btn-action btn-action-primary"
                              title="Iniciar atención clínica"
                            >
                              <span>Iniciar consulta</span>
                            </button>
                          )}

                          {/* EN CONSULTA: ámbar → finaliza consulta */}
                          {esEnConsulta && (
                            <button
                              onClick={() => handleFinalizarConsulta(cita.id_cita)}
                              className="btn-action"
                              style={{
                                backgroundColor: '#d97706',
                                color: '#fff',
                                border: 'none',
                              }}
                              title="Finalizar atención y cerrar consulta"
                            >
                              <span>Finalizar consulta</span>
                            </button>
                          )}

                          {/* ATENDIDA: deshabilitado — estado final */}
                          {esAtendida && (
                            <button
                              disabled
                              className="btn-action"
                              style={{
                                opacity: 0.5,
                                cursor: 'not-allowed',
                                backgroundColor: '#e2e8f0',
                                color: '#64748b',
                                border: 'none',
                              }}
                            >
                              <span>Atención finalizada</span>
                            </button>
                          )}

                          {/* AUSENTE: sin botón de acción clínica */}
                          {esAusente && (
                            <span style={{ fontSize: '0.8rem', color: 'var(--text-muted)', fontStyle: 'italic' }}>
                              Inasistente
                            </span>
                          )}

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

import { useState, useEffect, useCallback } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { apiClient } from '../api/axiosConfig';
import { useAuth } from '../context/AuthContext';
import { citasDelProfesional } from '../utils/citasUtils';

// ─────────────────────────────────────────────────────────────
// CONSTANTES
// ─────────────────────────────────────────────────────────────

const POLLING_INTERVAL_MS = 10000; // 10 segundos

// Nombres de estado que llegan desde la API (deben coincidir con la BD y vistas)
const ESTADO = {
  AGENDADA:     'Agendada',
  RECEPCIONADA: 'Recepcionada',
  EN_SALA:      'En sala',
  EN_CONSULTA:  'En consulta',
  ATENDIDA:     'Atendida',   // estado final / "Finalizada"
  NO_ASISTE:    'No asiste',
  AUSENTE:      'Ausente',
  ANULADA:      'Anulada',
};

// IDs de estado_cita según el catálogo real de la BD:
// 1: Agendada, 2: Recepcionada/En Sala, 3: En consulta, 4: Atendida, 5: No asiste, 6: Anulada
const ESTADO_ID = {
  AGENDADA:     1,
  RECEPCIONADA: 2,
  EN_SALA:      2,
  EN_CONSULTA:  3, // Corregido: antes tenía 6
  ATENDIDA:     4,
  NO_ASISTE:    5, // Corregido: antes tenía 3
  AUSENTE:      5,
  ANULADA:      6,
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
 * Badge de estado dinámico leído desde cita.estado_cita.nombre e id_estado_cita.
 * Reconoce tanto 'Recepcionada' como 'En sala' (ID 2).
 */
function EstadoBadge({ nombreEstado, idEstado }) {
  const esEnSala =
    idEstado === 2 ||
    nombreEstado === ESTADO.EN_SALA ||
    nombreEstado === ESTADO.RECEPCIONADA;

  const esEnConsulta =
    idEstado === 3 ||
    nombreEstado === ESTADO.EN_CONSULTA;

  const esAtendida =
    idEstado === 4 ||
    nombreEstado === ESTADO.ATENDIDA ||
    nombreEstado === 'Atendido' ||
    nombreEstado === 'Finalizada';

  const esAusente =
    idEstado === 5 ||
    nombreEstado === ESTADO.NO_ASISTE ||
    nombreEstado === ESTADO.AUSENTE ||
    nombreEstado === 'No se presentó';

  const esAnulada =
    idEstado === 6 ||
    nombreEstado === ESTADO.ANULADA;

  // ── En sala (ID 2) ──────────────────────────── azul cielo
  if (esEnSala) {
    return (
      <span className="inline-flex items-center gap-1 bg-sky-100 text-sky-700 font-bold text-xs px-3 py-1 rounded-full uppercase tracking-wide">
        <svg width="10" height="10" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5">
          <circle cx="12" cy="12" r="10"/><line x1="12" y1="8" x2="12" y2="12"/><line x1="12" y1="16" x2="12.01" y2="16"/>
        </svg>
        En sala
      </span>
    );
  }

  // ── En consulta (ID 3) ──────────────────────── violeta / índigo
  if (esEnConsulta) {
    return (
      <span className="inline-flex items-center gap-1 bg-violet-100 text-violet-700 font-bold text-xs px-3 py-1 rounded-full uppercase tracking-wide">
        <svg width="10" height="10" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round">
          <path d="M20 6L9 17l-5-5"/>
        </svg>
        En consulta
      </span>
    );
  }

  // ── Atendida / Finalizada (ID 4) ─────────────── verde esmeralda
  if (esAtendida) {
    return (
      <span className="inline-flex items-center gap-1 bg-emerald-100 text-emerald-700 font-bold text-xs px-3 py-1 rounded-full uppercase tracking-wide">
        <svg width="10" height="10" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round">
          <path d="M20 6L9 17l-5-5"/>
        </svg>
        Atendida
      </span>
    );
  }

  // ── Ausente (ID 5) ───────────────────────────── gris
  if (esAusente) {
    return (
      <span className="inline-flex items-center gap-1 bg-slate-100 text-slate-500 font-bold text-xs px-3 py-1 rounded-full uppercase tracking-wide">
        <svg width="10" height="10" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5">
          <circle cx="12" cy="12" r="10"/><line x1="15" y1="9" x2="9" y2="15"/><line x1="9" y1="9" x2="15" y2="15"/>
        </svg>
        Ausente
      </span>
    );
  }

  // ── Anulada (ID 6) ───────────────────────────── rosado
  if (esAnulada) {
    return (
      <span className="inline-flex items-center gap-1 bg-rose-100 text-rose-700 font-bold text-xs px-3 py-1 rounded-full uppercase tracking-wide">
        Anulada
      </span>
    );
  }

  // ── Agendada (default - ID 1) ────────────────── amarillo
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
 * Verde pulsante → paciente presente (Recepcionada/En sala, En consulta, Atendida).
 * Gris → paciente aún no ha llegado (Agendada) o ausente.
 */
function IndicadorLlegada({ nombreEstado, idEstado }) {
  // La paciente ya llegó al establecimiento si tiene ID 2, 3 o 4 (o sus nombres)
  const yaLlego =
    idEstado === 2 ||
    idEstado === 3 ||
    idEstado === 4 ||
    nombreEstado === ESTADO.EN_SALA ||
    nombreEstado === ESTADO.RECEPCIONADA ||
    nombreEstado === ESTADO.EN_CONSULTA ||
    nombreEstado === ESTADO.ATENDIDA ||
    nombreEstado === 'Atendido' ||
    nombreEstado === 'Finalizada';

  if (yaLlego) {
    // Texto contextual según sub-estado
    const texto =
      idEstado === 3 || nombreEstado === ESTADO.EN_CONSULTA
        ? 'En consulta con Matrona'
        : idEstado === 4 || nombreEstado === ESTADO.ATENDIDA || nombreEstado === 'Atendido' || nombreEstado === 'Finalizada'
        ? 'Atención finalizada'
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

/**
 * Confirmación para iniciar la consulta de una paciente que la secretaría no ha
 * recepcionado (estado "Agendada"). Usa las clases de modal globales (index.css).
 */
function ConfirmarSinRecepcion({ nombrePaciente, onCancelar, onConfirmar }) {
  useEffect(() => {
    const alPresionar = (e) => {
      if (e.key === 'Escape') onCancelar();
    };
    document.addEventListener('keydown', alPresionar);
    return () => document.removeEventListener('keydown', alPresionar);
  }, [onCancelar]);

  return (
    <div className="modal-overlay" onClick={onCancelar}>
      <div
        className="modal-container"
        style={{ maxWidth: '480px' }}
        role="alertdialog"
        aria-modal="true"
        aria-labelledby="sin-recepcion-titulo"
        aria-describedby="sin-recepcion-mensaje"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="modal-body" style={{ display: 'flex', gap: '1rem', alignItems: 'flex-start' }}>
          <div
            style={{
              width: '2.5rem',
              height: '2.5rem',
              minWidth: '2.5rem',
              borderRadius: '50%',
              backgroundColor: 'var(--warning-light)',
              color: '#b45309',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
            }}
          >
            <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
              <path d="M10.29 3.86L1.82 18a2 2 0 0 0 1.71 3h16.94a2 2 0 0 0 1.71-3L13.71 3.86a2 2 0 0 0-3.42 0z" />
              <line x1="12" y1="9" x2="12" y2="13" />
              <line x1="12" y1="17" x2="12.01" y2="17" />
            </svg>
          </div>
          <div style={{ display: 'flex', flexDirection: 'column', gap: '0.4rem' }}>
            <h3 className="modal-title" id="sin-recepcion-titulo">
              Paciente sin recepcionar
            </h3>
            <p id="sin-recepcion-mensaje" style={{ fontSize: '0.9rem', color: 'var(--text-muted)', lineHeight: 1.5, margin: 0 }}>
              La paciente <strong>{nombrePaciente}</strong> no ha sido recepcionada en sala por la secretaría.
              ¿Desea iniciar la consulta de todas formas?
            </p>
          </div>
        </div>
        <div className="modal-footer">
          <button type="button" className="btn-action btn-action-secondary" onClick={onCancelar}>
            Cancelar
          </button>
          <button
            type="button"
            className="btn-action"
            onClick={onConfirmar}
            autoFocus
            style={{ backgroundColor: '#d97706', color: '#fff', border: 'none', padding: '0.5rem 1.25rem' }}
          >
            Iniciar de todas formas
          </button>
        </div>
      </div>
    </div>
  );
}

// ─────────────────────────────────────────────────────────────
// COMPONENTE PRINCIPAL
// ─────────────────────────────────────────────────────────────

export default function PacientesCitados() {
  const navigate = useNavigate();
  const { user } = useAuth();
  const idProfesional = user?.id_profesional;

  const [citas, setCitas]               = useState([]);
  const [cargando, setCargando]         = useState(true);
  const [error, setError]               = useState(null);
  const [alertMessage, setAlertMessage] = useState('');

  // ── Llamadas locales (solo afectan UI, no persisten en BD) ──
  // Mantenemos el conteo de llamados en un Map local para no
  // perderlos entre polls sin necesidad de un endpoint extra.
  const [llamados, setLlamados] = useState({});

  // Cita "Agendada" (no recepcionada) cuya consulta se quiere iniciar: abre la confirmación.
  const [citaSinRecepcion, setCitaSinRecepcion] = useState(null);

  // ─────────────────────────────────────────────────────────
  // FETCH + POLLING (cada 10 s)
  // ─────────────────────────────────────────────────────────

  const fetchCitas = useCallback(async () => {
    try {
      setError(null);
      const response = await apiClient.get('/citas/');
      // Sólo las citas de esta matrona (GET /citas/ trae las de todos los profesionales).
      setCitas(citasDelProfesional(response.data, idProfesional));
    } catch (err) {
      console.error('[PacientesCitados] Error al obtener citas:', err);
      setError('No se pudo conectar con el servidor. Reintentando…');
    } finally {
      setCargando(false);
    }
  }, [idProfesional]);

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
      // Si la cita tiene box asignado se anuncia cuál; si no, se mantiene el texto general.
      const destino = cita?.box
        ? `${cita.box.nombre} (${cita.box.codigo}) – ${cita.box.ubicacion}`
        : 'box de Matrona';
      triggerAlert(
        `📢 LLAMADO EN SALA: "${getNombrePaciente(cita)}, favor de ingresar al ${destino}." (Llamado N° ${siguiente})`
      );
      return { ...prev, [id]: siguiente };
    });
  };

  /**
   * Iniciar consulta — directo en "Recepcionada"; en "Agendada" sólo tras confirmar
   * en el modal (la paciente no fue recepcionada por la secretaría).
   * PATCH → estado "En consulta" (ID 3 de la BD real). Luego navega al formulario clínico.
   * Sin conexión, el PATCH queda en la cola del modo offline y se envía al volver.
   * Cuenta con actualización optimista y rollback automático en caso de fallo.
   */
  const handleIniciarConsulta = async (id) => {
    const citaPrev = citas.find((c) => c.id_cita === id);
    const estadoPrev = citaPrev?.estado_cita;
    const idEstadoPrev = citaPrev?.id_estado_cita;

    // Actualización optimista: badge y estado cambian de inmediato a "En consulta"
    setCitas((prev) =>
      prev.map((c) =>
        c.id_cita === id
          ? {
              ...c,
              id_estado_cita: ESTADO_ID.EN_CONSULTA,
              estado_cita: { ...c.estado_cita, id_estado_cita: ESTADO_ID.EN_CONSULTA, nombre: ESTADO.EN_CONSULTA },
            }
          : c
      )
    );

    try {
      await apiClient.patch(`/citas/${id}/estado`, {
        nuevo_estado_id: ESTADO_ID.EN_CONSULTA, // 3
        id_estado_cita: ESTADO_ID.EN_CONSULTA,
      });
      navigate(`/consulta/${id}`);
    } catch (err) {
      console.error('[handleIniciarConsulta] Error al actualizar estado:', err);

      // Rollback
      setCitas((prev) =>
        prev.map((c) =>
          c.id_cita === id
            ? { ...c, id_estado_cita: idEstadoPrev, estado_cita: estadoPrev }
            : c
        )
      );

      const errorMsg = err.response?.data?.detail || err.message || 'Error de conexión con el servidor.';
      triggerAlert(`⚠️ No se pudo iniciar la consulta: ${errorMsg}`);
    }
  };

  /**
   * Finalizar consulta — SOLO disponible cuando estado === "En consulta".
   * PATCH → estado "Atendida" (ID 4 de la BD real). No navega; la fila queda en estado final.
   * Cuenta con actualización optimista y rollback automático en caso de fallo.
   */
  const handleFinalizarConsulta = async (id) => {
    const citaPrev = citas.find((c) => c.id_cita === id);
    const estadoPrev = citaPrev?.estado_cita;
    const idEstadoPrev = citaPrev?.id_estado_cita;

    // Actualización optimista
    setCitas((prev) =>
      prev.map((c) =>
        c.id_cita === id
          ? {
              ...c,
              id_estado_cita: ESTADO_ID.ATENDIDA,
              estado_cita: { ...c.estado_cita, id_estado_cita: ESTADO_ID.ATENDIDA, nombre: ESTADO.ATENDIDA },
            }
          : c
      )
    );

    try {
      await apiClient.patch(`/citas/${id}/estado`, {
        nuevo_estado_id: ESTADO_ID.ATENDIDA, // 4
        id_estado_cita: ESTADO_ID.ATENDIDA,
      });
      triggerAlert('✅ Atención finalizada correctamente.');
    } catch (err) {
      console.error('[handleFinalizarConsulta] Error al actualizar estado:', err);

      // Rollback
      setCitas((prev) =>
        prev.map((c) =>
          c.id_cita === id
            ? { ...c, id_estado_cita: idEstadoPrev, estado_cita: estadoPrev }
            : c
        )
      );

      const errorMsg = err.response?.data?.detail || err.message || 'Error de conexión con el servidor.';
      triggerAlert(`⚠️ No se pudo finalizar la atención: ${errorMsg}`);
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
            {/* Nombre de la sesión: antes se tomaba de la primera cita, que podía ser de otra matrona */}
            {user?.nombre || user?.name || '…'}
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
                  const idEstado         = cita.id_estado_cita ?? cita.estado_cita?.id_estado_cita;
                  const nombreEstado     = cita.estado_cita?.nombre ?? ESTADO.AGENDADA;
                  const esAgendada       = idEstado === 1 || nombreEstado === ESTADO.AGENDADA;
                  const esEnSala         = idEstado === 2 || nombreEstado === ESTADO.EN_SALA || nombreEstado === ESTADO.RECEPCIONADA;
                  const esEnConsulta     = idEstado === 3 || nombreEstado === ESTADO.EN_CONSULTA;
                  const esAtendida       = idEstado === 4 || nombreEstado === ESTADO.ATENDIDA || nombreEstado === 'Atendido' || nombreEstado === 'Finalizada';
                  const esAusente        = idEstado === 5 || nombreEstado === ESTADO.NO_ASISTE || nombreEstado === ESTADO.AUSENTE;
                  // Fila "inactiva" (atenuada): atención finalizada o ausente
                  const isInactive       = esAtendida || esAusente;

                  const hora             = cita.hora_cita || '';
                  const pacienteRut      = cita.paciente?.rut;
                  const contadorLlamados = llamados[cita.id_cita] || 0;

                  return (
                    <tr key={cita.id_cita} style={{ opacity: isInactive ? 0.6 : 1 }}>

                      {/* ── ESTADO (badge dinámico) ─────────────────── */}
                      <td>
                        <EstadoBadge nombreEstado={nombreEstado} idEstado={idEstado} />
                      </td>

                      {/* ── NOMBRE PACIENTE ─────────────────────────── */}
                      <td>
                        <div style={{ fontWeight: '600', color: isInactive ? 'var(--text-muted)' : 'var(--text-main)' }}>
                          {cita.paciente ? (
                            // Acceso directo a la ficha clínica (historial) de la paciente.
                            <Link
                              to={`/pacientes/${cita.paciente_id ?? cita.paciente.id_paciente}/historial`}
                              className="no-underline hover:underline"
                              style={{ color: 'inherit' }}
                              title="Ver ficha clínica de la paciente"
                            >
                              {cita.paciente.nombres} {cita.paciente.apellidos}
                            </Link>
                          ) : (
                            'Paciente no asignado'
                          )}
                        </div>
                        <div style={{ fontSize: '0.75rem', color: 'var(--text-muted)', marginTop: '0.15rem' }}>
                          {pacienteRut ? `RUT: ${pacienteRut}` : ''}
                        </div>
                      </td>

                      {/* ── HORA ────────────────────────────────────── */}
                      <td style={{ fontWeight: '700', color: isInactive ? 'var(--text-muted)' : 'var(--primary-dark)' }}>
                        {hora} {hora && !hora.includes('hrs') ? 'hrs' : ''}
                        {cita.box && (
                          <div
                            style={{ fontSize: '0.75rem', fontWeight: '500', color: 'var(--text-muted)', marginTop: '0.15rem' }}
                            title={cita.box.ubicacion}
                          >
                            {cita.box.codigo} · {cita.box.nombre}
                          </div>
                        )}
                      </td>

                      {/* ── LLEGADA: indicador solo-lectura ─────────── */}
                      <td style={{ textAlign: 'center' }}>
                        <IndicadorLlegada nombreEstado={nombreEstado} idEstado={idEstado} />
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
                            · Agendada    → borde ámbar "Iniciar consulta" → confirma y PATCH ID 3
                            · En sala     → azul  "Iniciar consulta"  → PATCH ID 3
                            · En consulta → ámbar "Finalizar consulta"→ PATCH ID 4
                            · Atendida    → deshabilitado, gris "Atención finalizada"
                          */}

                          {/* AGENDADA: la secretaría no marcó la llegada (ej. sin internet en
                              recepción). Se permite iniciar, pero pidiendo confirmación. */}
                          {esAgendada && (
                            <button
                              onClick={() => setCitaSinRecepcion(cita)}
                              className="btn-action"
                              style={{
                                backgroundColor: '#fffbeb',
                                color: '#b45309',
                                border: '1px solid #f59e0b',
                              }}
                              title="La paciente no ha sido recepcionada en sala. Se pedirá confirmación antes de iniciar."
                            >
                              <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                                <path d="M10.29 3.86L1.82 18a2 2 0 0 0 1.71 3h16.94a2 2 0 0 0 1.71-3L13.71 3.86a2 2 0 0 0-3.42 0z" />
                                <line x1="12" y1="9" x2="12" y2="13" />
                                <line x1="12" y1="17" x2="12.01" y2="17" />
                              </svg>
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

      {citaSinRecepcion && (
        <ConfirmarSinRecepcion
          nombrePaciente={getNombrePaciente(citaSinRecepcion)}
          onCancelar={() => setCitaSinRecepcion(null)}
          onConfirmar={() => {
            const id = citaSinRecepcion.id_cita;
            setCitaSinRecepcion(null);
            handleIniciarConsulta(id);
          }}
        />
      )}
    </div>
  );
}

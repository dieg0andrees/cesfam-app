import { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import { apiClient } from '../api/axiosConfig';
import { useAuth } from '../context/AuthContext';
import { citasDelProfesional } from '../utils/citasUtils';
import { formatearFecha } from '../utils/dateUtils';
import portalPacienteService from '../services/portalPacienteService';

// Catálogo estado_cita: 1 Agendada · 2 Recepcionada · 3 En consulta siguen pendientes.
// 4 Atendida · 5 No asiste · 6 Anulada ya no cuentan.
const ESTADOS_PENDIENTES = [1, 2, 3];

export default function Home() {
  const { user, isClinico, isSecretaria, isPaciente } = useAuth();
  const [citasCount, setCitasCount] = useState(0);
  const [resumenPaciente, setResumenPaciente] = useState(null);
  const [cargando, setCargando] = useState(false);
  const [error, setError] = useState(null);
  const idProfesional = user?.id_profesional;

  useEffect(() => {
    if (!isClinico && !isPaciente) return;

    const cargarDatos = async () => {
      try {
        setCargando(true);
        setError(null);
        if (isClinico) {
          const response = await apiClient.get('/citas/');
          // Sólo las citas de esta matrona (antes se contaban las de todos los profesionales).
          const data = citasDelProfesional(response.data, idProfesional);
          // Pendientes = las que faltan por atender. Antes se contaban todas las del día,
          // por eso el número no bajaba al finalizar una consulta.
          setCitasCount(data.filter((c) => ESTADOS_PENDIENTES.includes(c.id_estado_cita)).length);
        } else if (isPaciente) {
          const resumen = await portalPacienteService.obtenerResumen();
          setResumenPaciente(resumen);
        }
      } catch (err) {
        console.error('[Home] Error al cargar resumen:', err);
        setError('No se pudo obtener la información desde el servidor.');
      } finally {
        setCargando(false);
      }
    };

    cargarDatos();
  }, [isClinico, isPaciente, idProfesional]);

  // Nombre del usuario autenticado (AuthContext: perfil de /api/v1/me o atributos de Cognito).
  const displayName =
    user?.nombre || user?.name || (isClinico ? 'Profesional' : isPaciente ? 'Paciente' : 'Secretaría');

  const proximaCita = resumenPaciente?.proxima_cita;
  const totalDocumentos =
    (resumenPaciente?.recetas_count || 0) +
    (resumenPaciente?.ordenes_count || 0) +
    (resumenPaciente?.derivaciones_count || 0);

  return (
    <div className="home-container">

      {/* ══════════════════════════════════════════════════════
          1. BANNER DE BIENVENIDA CONDICIONAL
      ══════════════════════════════════════════════════════ */}
      {isClinico ? (
        /* Saludo Clínico */
        <div className="welcome-banner">
          <div className="welcome-text">
            <h1>¡Hola{displayName ? `, ${displayName}` : ''}! 🌸</h1>
            <p>Bienvenida a tu portal de gestión clínica. Que tengas una excelente jornada.</p>
          </div>
          <div className="counter-container">
            <span className="counter-title">Citas Pendientes Hoy</span>
            <span className="counter-value">{cargando ? '...' : citasCount}</span>
          </div>
        </div>
      ) : isPaciente ? (
        /* Saludo Portal Paciente */
        <div
          className="welcome-banner"
          style={{ background: 'linear-gradient(135deg, #0284c7 0%, #0d9488 100%)' }}
        >
          <div className="welcome-text">
            <h1>¡Hola{displayName ? `, ${displayName}` : ''}! 💙</h1>
            <p style={{ color: '#e0f2fe' }}>
              Bienvenido/a a tu Portal de Salud CESFAM. Revisa tus citas, consultas, recetas, órdenes y datos personales.
            </p>
          </div>
          <div className="counter-container">
            <span className="counter-title" style={{ color: '#e0f2fe' }}>Próximas Citas</span>
            <span className="counter-value" style={{ color: '#ffffff' }}>
              {cargando ? '...' : resumenPaciente?.citas_futuras_count ?? 0}
            </span>
          </div>
        </div>
      ) : (
        /* Saludo Administrativo (Secretaría / SOME) */
        <div
          className="welcome-banner"
          style={{ background: 'linear-gradient(135deg, #0284c7 0%, #0369a1 100%)' }}
        >
          <div className="welcome-text">
            <h1>¡Hola{displayName ? `, ${displayName}` : ''}! 📋</h1>
            <p>Bienvenida al portal de SOME y Admisión CESFAM. Selecciona un módulo para gestionar tu jornada.</p>
          </div>
          <div className="counter-container">
            <span className="counter-title">Módulo Asignado</span>
            <span className="counter-value" style={{ fontSize: '1.25rem', letterSpacing: '0.05em' }}>
              SOME
            </span>
          </div>
        </div>
      )}

      {error && (isClinico || isPaciente) && (
        <div style={{ padding: '0.75rem 1rem', color: '#dc2626', backgroundColor: '#fee2e2', borderRadius: '6px', marginBottom: '1rem', textAlign: 'center', fontSize: '0.9rem' }}>
          {error}
        </div>
      )}

      {/* Tarjeta destacada de Próxima Cita (sólo Paciente cuando tiene cita agendada) */}
      {isPaciente && proximaCita && (
        <div className="bg-white rounded-2xl border border-sky-200 shadow-sm p-5 flex flex-wrap items-center justify-between gap-4">
          <div className="flex items-center gap-4">
            <div className="w-12 h-12 rounded-xl bg-sky-50 text-sky-600 flex items-center justify-center border border-sky-100 shrink-0">
              <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round">
                <rect x="3" y="4" width="18" height="18" rx="2" ry="2" />
                <line x1="16" y1="2" x2="16" y2="6" />
                <line x1="8" y1="2" x2="8" y2="6" />
                <line x1="3" y1="10" x2="21" y2="10" />
              </svg>
            </div>
            <div>
              <div className="flex flex-wrap items-center gap-2">
                <span className="text-xs font-bold uppercase tracking-wider text-sky-700">Tu próxima cita</span>
                <span className="inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-semibold bg-sky-100 text-sky-800">
                  {proximaCita.estado_cita?.nombre || 'Agendada'}
                </span>
              </div>
              <p className="text-base font-bold text-slate-900 mt-0.5">
                {formatearFecha(proximaCita.fecha_cita)} a las {proximaCita.hora_cita} hrs
              </p>
              <p className="text-xs text-slate-500 mt-0.5">
                {proximaCita.profesional
                  ? `${proximaCita.profesional.nombres} ${proximaCita.profesional.apellidos} (${proximaCita.profesional.especialidad || 'Matrona'})`
                  : 'Profesional por asignar'}
                {proximaCita.box ? ` • ${proximaCita.box.nombre} (${proximaCita.box.codigo})` : ''}
              </p>
            </div>
          </div>

          <Link
            to="/mi-salud?tab=citas"
            className="inline-flex items-center gap-2 px-4 py-2 rounded-xl bg-sky-600 hover:bg-sky-700 text-white text-sm font-semibold transition-colors shadow-sm"
            style={{ textDecoration: 'none' }}
          >
            <span>Gestionar mis citas</span>
            <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round">
              <line x1="5" y1="12" x2="19" y2="12" />
              <polyline points="12 5 19 12 12 19" />
            </svg>
          </Link>
        </div>
      )}

      {/* ══════════════════════════════════════════════════════
          2. TARJETAS DE ACCESO CONDICIONALES POR ROL
      ══════════════════════════════════════════════════════ */}
      <div className="home-grid">

        {/* ──────────────────────────────────────────────────────
            VISTA ROL PACIENTE: 4 Tarjetas (mismo estilo Matrona/Secretaría)
        ────────────────────────────────────────────────────── */}
        {isPaciente && (
          <>
            {/* Tarjeta 1: Mis Citas */}
            <Link to="/mi-salud?tab=citas" className="home-card card-recepcion">
              <div className="card-icon-wrapper" style={{ backgroundColor: '#e0f2fe', color: '#00a0df' }}>
                <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round">
                  <rect x="3" y="4" width="18" height="18" rx="2" ry="2" />
                  <line x1="16" y1="2" x2="16" y2="6" />
                  <line x1="8" y1="2" x2="8" y2="6" />
                  <line x1="3" y1="10" x2="21" y2="10" />
                </svg>
              </div>
              <h2 className="card-title">Mis Citas</h2>
              <p className="card-desc">
                Consulta tus próximas horas agendadas y tu historial de citas anteriores con fecha, horario,
                profesional y box. También puedes anular una cita futura si no podrás asistir.
              </p>
              <div className="card-action-text" style={{ color: '#00a0df' }}>
                <span>
                  Ver mis citas
                  {resumenPaciente ? ` (${resumenPaciente.citas_futuras_count} próxima${resumenPaciente.citas_futuras_count === 1 ? '' : 's'})` : ''}
                </span>
                <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round">
                  <line x1="5" y1="12" x2="19" y2="12" />
                  <polyline points="12 5 19 12 12 19" />
                </svg>
              </div>
            </Link>

            {/* Tarjeta 2: Mis Consultas e Indicaciones */}
            <Link to="/mi-salud?tab=consultas" className="home-card card-search">
              <div className="card-icon-wrapper" style={{ backgroundColor: '#fce7f3', color: '#db2777' }}>
                <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round">
                  <path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z" />
                  <polyline points="14 2 14 8 20 8" />
                  <line x1="16" y1="13" x2="8" y2="13" />
                  <line x1="16" y1="17" x2="8" y2="17" />
                </svg>
              </div>
              <h2 className="card-title">Consultas e Indicaciones</h2>
              <p className="card-desc">
                Accede al detalle de tus atenciones clínicas anteriores, diagnósticos principales e
                indicaciones de tratamiento y seguimiento entregadas por tu profesional.
              </p>
              <div className="card-action-text" style={{ color: '#db2777' }}>
                <span>
                  Ver mis consultas
                  {resumenPaciente ? ` (${resumenPaciente.consultas_realizadas_count})` : ''}
                </span>
                <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round">
                  <line x1="5" y1="12" x2="19" y2="12" />
                  <polyline points="12 5 19 12 12 19" />
                </svg>
              </div>
            </Link>

            {/* Tarjeta 3: Recetas, Órdenes y Derivaciones */}
            <Link to="/mi-salud?tab=documentos" className="home-card card-agendamiento">
              <div className="card-icon-wrapper" style={{ backgroundColor: '#f3e8ff', color: '#9333ea' }}>
                <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round">
                  <path d="M9 5H7a2 2 0 0 0-2 2v12a2 2 0 0 0 2 2h10a2 2 0 0 0 2-2V7a2 2 0 0 0-2-2h-2" />
                  <rect x="9" y="3" width="6" height="4" rx="1" />
                  <path d="M9 14l2 2 4-4" />
                </svg>
              </div>
              <h2 className="card-title">Recetas, Órdenes y Derivaciones</h2>
              <p className="card-desc">
                Revisa tus recetas médicas con dosis y horarios, órdenes de exámenes de laboratorio e
                interconsultas. Puedes imprimirlos o guardarlos en PDF cuando lo necesites.
              </p>
              <div className="card-action-text" style={{ color: '#9333ea' }}>
                <span>
                  Abrir documentos clínicos
                  {resumenPaciente ? ` (${totalDocumentos})` : ''}
                </span>
                <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round">
                  <line x1="5" y1="12" x2="19" y2="12" />
                  <polyline points="12 5 19 12 12 19" />
                </svg>
              </div>
            </Link>

            {/* Tarjeta 4: Mis Datos Personales */}
            <Link to="/mi-salud?tab=perfil" className="home-card card-inscripcion">
              <div className="card-icon-wrapper" style={{ backgroundColor: '#dcfce7', color: '#16a34a' }}>
                <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round">
                  <path d="M20 21v-2a4 4 0 0 0-4-4H8a4 4 0 0 0-4 4v2" />
                  <circle cx="12" cy="7" r="4" />
                </svg>
              </div>
              <h2 className="card-title">Mis Datos Personales</h2>
              <p className="card-desc">
                Revisa tu ficha de afiliación en el CESFAM (sector y previsión) y mantén actualizados tu
                teléfono de contacto, dirección, comuna y estado civil.
              </p>
              <div className="card-action-text" style={{ color: '#16a34a' }}>
                <span>Ver y actualizar mis datos</span>
                <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round">
                  <line x1="5" y1="12" x2="19" y2="12" />
                  <polyline points="12 5 19 12 12 19" />
                </svg>
              </div>
            </Link>
          </>
        )}

        {/* ──────────────────────────────────────────────────────
            VISTA ROL CLÍNICO (Matrona / Médico): 2 Tarjetas
        ────────────────────────────────────────────────────── */}
        {isClinico && (
          <>
            {/* Tarjeta 1: Pacientes Citados */}
            <Link to="/citados" className="home-card card-citados">
              <div className="card-icon-wrapper">
                <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round">
                  <path d="M17 21v-2a4 4 0 0 0-4-4H5a4 4 0 0 0-4 4v2" />
                  <circle cx="9" cy="7" r="4" />
                  <path d="M23 21v-2a4 4 0 0 0-3-3.87" />
                  <path d="M16 3.13a4 4 0 0 1 0 7.75" />
                </svg>
              </div>
              <h2 className="card-title">Pacientes Citados</h2>
              <p className="card-desc">
                Visualiza y gestiona la agenda diaria de consultas. Controla el estado de llegada, 
                realiza llamadas a viva voz e inicia el registro clínico de tus atenciones del día.
              </p>
              <div className="card-action-text">
                <span>Ver agenda de hoy</span>
                <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round">
                  <line x1="5" y1="12" x2="19" y2="12" />
                  <polyline points="12 5 19 12 12 19" />
                </svg>
              </div>
            </Link>

            {/* Tarjeta 2: Buscar Pacientes */}
            <Link to="/buscar" className="home-card card-search">
              <div className="card-icon-wrapper">
                <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round">
                  <circle cx="11" cy="11" r="8" />
                  <line x1="21" y1="21" x2="16.65" y2="16.65" />
                </svg>
              </div>
              <h2 className="card-title">Buscar Pacientes</h2>
              <p className="card-desc">
                Buscador global de fichas clínicas y registros del CESFAM. Localiza expedientes 
                históricos de pacientes mediante búsqueda por RUT, Nombre o Apellido.
              </p>
              <div className="card-action-text">
                <span>Buscar fichas clínicas</span>
                <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round">
                  <line x1="5" y1="12" x2="19" y2="12" />
                  <polyline points="12 5 19 12 12 19" />
                </svg>
              </div>
            </Link>
          </>
        )}

        {/* ──────────────────────────────────────────────────────
            VISTA ROL ADMINISTRATIVO (Secretaria / SOME): 4 Tarjetas
        ────────────────────────────────────────────────────── */}
        {isSecretaria && (
          <>
            {/* Tarjeta 1: Recepción de Pacientes (tab=recepcion) */}
            <Link to="/recepcion?tab=recepcion" className="home-card card-recepcion">
              <div className="card-icon-wrapper" style={{ backgroundColor: '#e0f2fe', color: '#00a0df' }}>
                <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round">
                  <path d="M16 21v-2a4 4 0 0 0-4-4H6a4 4 0 0 0-4 4v2" />
                  <circle cx="9" cy="7" r="4" />
                  <polyline points="16 11 18 13 22 9" />
                </svg>
              </div>
              <h2 className="card-title">Recepción de Pacientes</h2>
              <p className="card-desc">
                Agenda del día y sala de espera. Confirma la llegada de usuarias citadas a la jornada,
                controla tiempos de espera y notifica la presencia al box de atención.
              </p>
              <div className="card-action-text" style={{ color: '#00a0df' }}>
                <span>Abrir recepción de sala</span>
                <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round">
                  <line x1="5" y1="12" x2="19" y2="12" />
                  <polyline points="12 5 19 12 12 19" />
                </svg>
              </div>
            </Link>

            {/* Tarjeta 2: Inscripción de Pacientes (tab=inscripcion) */}
            <Link to="/recepcion?tab=inscripcion" className="home-card card-inscripcion">
              <div className="card-icon-wrapper" style={{ backgroundColor: '#dcfce7', color: '#16a34a' }}>
                <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round">
                  <path d="M16 21v-2a4 4 0 0 0-4-4H6a4 4 0 0 0-4 4v2" />
                  <circle cx="9" cy="7" r="4" />
                  <line x1="19" y1="8" x2="19" y2="14" />
                  <line x1="22" y1="11" x2="16" y2="11" />
                </svg>
              </div>
              <h2 className="card-title">Inscripción de Pacientes</h2>
              <p className="card-desc">
                Registro y admisión de nuevas usuarias en el CESFAM. Ingreso de RUT, datos personales,
                contacto, asignación de sector territorial y previsión de salud.
              </p>
              <div className="card-action-text" style={{ color: '#16a34a' }}>
                <span>Inscribir nueva paciente</span>
                <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round">
                  <line x1="5" y1="12" x2="19" y2="12" />
                  <polyline points="12 5 19 12 12 19" />
                </svg>
              </div>
            </Link>

            {/* Tarjeta 3: Agendamiento Clínico (tab=agendamiento) */}
            <Link to="/recepcion?tab=agendamiento" className="home-card card-agendamiento">
              <div className="card-icon-wrapper" style={{ backgroundColor: '#f3e8ff', color: '#9333ea' }}>
                <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round">
                  <rect x="3" y="4" width="18" height="18" rx="2" ry="2" />
                  <line x1="16" y1="2" x2="16" y2="6" />
                  <line x1="8" y1="2" x2="8" y2="6" />
                  <line x1="3" y1="10" x2="21" y2="10" />
                  <path d="M12 14v4" />
                  <path d="M10 16h4" />
                </svg>
              </div>
              <h2 className="card-title">Agendamiento Clínico</h2>
              <p className="card-desc">
                Reserva de citas y controles para el equipo de Matronas. Buscador predictivo de pacientes,
                selección de programa de atención y asignación por bloques horarios.
              </p>
              <div className="card-action-text" style={{ color: '#9333ea' }}>
                <span>Agendar nueva cita</span>
                <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round">
                  <line x1="5" y1="12" x2="19" y2="12" />
                  <polyline points="12 5 19 12 12 19" />
                </svg>
              </div>
            </Link>

            {/* Tarjeta 4: Buscar Pacientes */}
            <Link to="/buscar" className="home-card card-search">
              <div className="card-icon-wrapper">
                <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round">
                  <circle cx="11" cy="11" r="8" />
                  <line x1="21" y1="21" x2="16.65" y2="16.65" />
                </svg>
              </div>
              <h2 className="card-title">Buscar Pacientes</h2>
              <p className="card-desc">
                Buscador oficial de usuarias inscritas en el CESFAM por RUT o nombre. Permite consultar
                y actualizar fichas demográficas y antecedentes de contacto.
              </p>
              <div className="card-action-text">
                <span>Buscar fichas de pacientes</span>
                <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round">
                  <line x1="5" y1="12" x2="19" y2="12" />
                  <polyline points="12 5 19 12 12 19" />
                </svg>
              </div>
            </Link>
          </>
        )}

      </div>
    </div>
  );
}

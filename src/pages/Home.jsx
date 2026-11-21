import { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import { apiClient } from '../api/axiosConfig';
import { useAuth } from '../context/AuthContext';
import { citasDelProfesional } from '../utils/citasUtils';

// Catálogo estado_cita: 1 Agendada · 2 Recepcionada · 3 En consulta siguen pendientes.
// 4 Atendida · 5 No asiste · 6 Anulada ya no cuentan.
const ESTADOS_PENDIENTES = [1, 2, 3];

export default function Home() {
  const { user, isClinico, isSecretaria, switchRole } = useAuth();
  const [citasCount, setCitasCount] = useState(0);
  const [cargando, setCargando] = useState(false);
  const [error, setError] = useState(null);
  const idProfesional = user?.id_profesional;

  useEffect(() => {
    // Si el rol no es clínico (ej: Secretaria), no se realiza la consulta de citas clínicas
    if (!isClinico) return;

    const cargarDatos = async () => {
      try {
        setCargando(true);
        setError(null);
        const response = await apiClient.get('/citas/');
        // Sólo las citas de esta matrona (antes se contaban las de todos los profesionales).
        const data = citasDelProfesional(response.data, idProfesional);
        // Pendientes = las que faltan por atender. Antes se contaban todas las del día,
        // por eso el número no bajaba al finalizar una consulta.
        setCitasCount(data.filter((c) => ESTADOS_PENDIENTES.includes(c.id_estado_cita)).length);
      } catch (err) {
        console.error('[Home] Error al cargar citas clínicas:', err);
        setError('No se pudieron obtener las citas desde el servidor.');
      } finally {
        setCargando(false);
      }
    };

    cargarDatos();
  }, [isClinico, idProfesional]);

  // Nombre del usuario autenticado (AuthContext: perfil de /api/v1/me o atributos de Cognito).
  // Antes se tomaba del profesional de la primera cita del día, por eso siempre salía el mismo.
  const displayName = user?.nombre || user?.name || (isClinico ? 'Profesional' : 'Secretaría');

  return (
    <div className="home-container">

      {/* ══════════════════════════════════════════════════════
          BARRA DE CONTEXTO RBAC / SIMULADOR AWS COGNITO
      ══════════════════════════════════════════════════════ */}
      <div className="flex flex-wrap items-center justify-between gap-3 p-3.5 bg-slate-100/80 border border-slate-200 rounded-2xl text-xs text-slate-600 mb-6">
        <div className="flex items-center gap-2">
          <span className="w-2.5 h-2.5 rounded-full bg-emerald-500 animate-pulse" />
          <span className="font-semibold text-slate-700">Identidad Cognito activa:</span>
          <span className="font-bold text-sky-800 bg-sky-50 border border-sky-200 px-2.5 py-0.5 rounded-lg uppercase tracking-wide">
            {user?.rol || user?.role}
          </span>
          <span className="text-slate-400 hidden sm:inline">({user?.email})</span>
        </div>

        <div className="flex items-center gap-2">
          <span className="text-slate-500 text-[11px] font-medium hidden md:inline">Alternar rol de prueba:</span>
          <button
            type="button"
            onClick={() => switchRole('matrona')}
            className={`px-3 py-1.5 rounded-xl font-bold transition-all text-xs cursor-pointer ${
              isClinico
                ? 'bg-sky-600 text-white shadow-sm ring-2 ring-sky-600/30'
                : 'bg-white hover:bg-slate-200 text-slate-700 border border-slate-200'
            }`}
            title="Cambiar permisos a Rol Clínico (Matrona)"
          >
            🌸 Matrona (Clínico)
          </button>
          <button
            type="button"
            onClick={() => switchRole('secretaria')}
            className={`px-3 py-1.5 rounded-xl font-bold transition-all text-xs cursor-pointer ${
              isSecretaria
                ? 'bg-[#00a0df] text-white shadow-sm ring-2 ring-[#00a0df]/30'
                : 'bg-white hover:bg-slate-200 text-slate-700 border border-slate-200'
            }`}
            title="Cambiar permisos a Rol Administrativo (Secretaría / SOME)"
          >
            📋 Secretaria (SOME)
          </button>
        </div>
      </div>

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

      {error && isClinico && (
        <div style={{ padding: '0.75rem 1rem', color: '#dc2626', backgroundColor: '#fee2e2', borderRadius: '6px', marginBottom: '1rem', textAlign: 'center', fontSize: '0.9rem' }}>
          {error}
        </div>
      )}

      {/* ══════════════════════════════════════════════════════
          2. TARJETAS DE ACCESO CONDICIONALES POR ROL
      ══════════════════════════════════════════════════════ */}
      <div className="home-grid">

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

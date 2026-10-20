import { useState, useEffect, useCallback } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { apiClient } from '../api/axiosConfig';
import { calcularEdad, formatearFecha } from '../utils/dateUtils';

export default function BuscarPacientes() {
  const navigate = useNavigate();

  // Estados del Buscador
  const [searchQuery, setSearchQuery] = useState('');
  const [filterType, setFilterType] = useState('all'); // 'all' | 'activa' | 'pasiva'
  const [results, setResults] = useState([]);
  const [cargando, setCargando] = useState(false);
  const [hasSearched, setHasSearched] = useState(false);
  const [error, setError] = useState(null);

  // ── LÓGICA DE CONTROL DE ACCESO POR ROLES (RBAC) ──────────────────────────
  // Lee la sesión actual desde cesfam_auth o userRole
  const [userRole, setUserRole] = useState(() => {
    try {
      const auth = localStorage.getItem('cesfam_auth');
      if (auth) {
        const parsed = JSON.parse(auth);
        if (parsed.role) return parsed.role;
      }
    } catch {
      // ignore
    }
    return localStorage.getItem('userRole') || 'Secretaria';
  });

  // Determina si el rol tiene privilegios clínicos para ver Historial Médico
  const isClinico = userRole.toLowerCase().includes('matrona') ||
                    userRole.toLowerCase().includes('medico') ||
                    userRole.toLowerCase().includes('médico') ||
                    userRole.toLowerCase().includes('profesional');

  // Simulación de entorno de depuración / QA para pruebas de RBAC
  const isDevMode = import.meta.env.DEV ?? true;

  // Conmutador interactivo para pruebas de roles en modo desarrollo
  const handleCambiarRol = (nuevoRol) => {
    setUserRole(nuevoRol);
    localStorage.setItem('userRole', nuevoRol);
    try {
      const auth = localStorage.getItem('cesfam_auth');
      if (auth) {
        const parsed = JSON.parse(auth);
        parsed.role = nuevoRol;
        localStorage.setItem('cesfam_auth', JSON.stringify(parsed));
      }
    } catch {
      // ignore
    }
  };

  // ── Conexión a GET /pacientes/buscar?q=... ───────────────────────────────
  const fetchPacientes = useCallback(async (queryTerm = '') => {
    setCargando(true);
    setError(null);
    try {
      const response = await apiClient.get('/pacientes/buscar', {
        params: { q: queryTerm.trim() }
      });
      setResults(response.data || []);
      setHasSearched(true);
    } catch (err) {
      console.error('[BuscarPacientes] Error al consultar API:', err);
      setError('Error al conectar con el servidor de búsqueda de pacientes.');
    } finally {
      setCargando(false);
    }
  }, []);

  // Carga inicial de pacientes
  useEffect(() => {
    fetchPacientes('');
  }, [fetchPacientes]);

  const handleSearch = (e) => {
    if (e) e.preventDefault();
    fetchPacientes(searchQuery);
  };

  const handleClear = () => {
    setSearchQuery('');
    setFilterType('all');
    fetchPacientes('');
  };

  // Filtrado en memoria por estado de ficha (Activa / Pasiva)
  const filteredResults = results.filter((p) => {
    if (filterType === 'all') return true;
    const estado = p.estado_ficha || 'Activa';
    return estado.toLowerCase() === filterType.toLowerCase();
  });

  return (
    <div className="buscar-container">
      {/* ── Page Header ────────────────────────────────────────────── */}
      <div className="page-header">
        <div className="page-title-group">
          <h1 className="page-title">Buscador de Pacientes y Fichas Clínicas</h1>
          <span className="page-subtitle">
            Búsqueda en tiempo real por RUT o Nombre con control de acceso por roles (RBAC).
          </span>
        </div>

        <Link to="/" className="btn-back">
          <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round">
            <line x1="19" y1="12" x2="5" y2="12" />
            <polyline points="12 19 5 12 12 5" />
          </svg>
          <span>Volver al Inicio</span>
        </Link>
      </div>

      {/* ── 3. Aislamiento del Switch de Roles (Modo Desarrollador / Debug) ─ */}
      {isDevMode && (
        <div className="mb-4 p-3 bg-amber-50/95 border border-amber-300 rounded-2xl shadow-xs flex flex-wrap items-center justify-between gap-3 text-xs">
          <div className="flex items-center gap-2.5">
            <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-md bg-amber-200 text-amber-900 font-bold uppercase tracking-wider text-[10px] border border-amber-300">
              🛠️ QA / DEBUG TOOL
            </span>
            <span className="text-amber-900 font-medium">
              Simulador de Roles de Sesión (Herramienta local para verificar RBAC sin reiniciar sesión):
            </span>
          </div>

          <div className="flex items-center gap-2">
            <span className="text-amber-800 font-bold text-[11px]">Rol simulado:</span>
            <div className="inline-flex rounded-lg border border-amber-300 p-0.5 bg-white shadow-2xs">
              <button
                type="button"
                onClick={() => handleCambiarRol('Secretaria')}
                className={`px-3 py-1 rounded-md font-bold text-xs transition-all ${
                  !isClinico
                    ? 'bg-sky-500 text-white shadow-xs'
                    : 'text-slate-600 hover:text-slate-900'
                }`}
                title="Simular Secretaria: Solo acceso a Ficha Demográfica pública"
              >
                Secretaria
              </button>
              <button
                type="button"
                onClick={() => handleCambiarRol('Matrona')}
                className={`px-3 py-1 rounded-md font-bold text-xs transition-all ${
                  isClinico
                    ? 'bg-rose-500 text-white shadow-xs'
                    : 'text-slate-600 hover:text-slate-900'
                }`}
                title="Simular Matrona: Acceso completo a Ficha Demográfica e Historial Médico privado"
              >
                Matrona
              </button>
            </div>
          </div>
        </div>
      )}

      {/* ── Search and Filters Card ─────────────────────────────────── */}
      <div className="search-card">
        <form onSubmit={handleSearch} className="search-grid">
          <div className="form-group" style={{ gridColumn: 'span 2' }}>
            <label htmlFor="search-input" className="form-label">
              Buscar por RUT (con o sin formato) o Nombres / Apellidos
            </label>
            <div style={{ position: 'relative' }}>
              <input
                id="search-input"
                type="text"
                className="form-input"
                placeholder="Ej: Carla Pamela, 224566542, o 18.456.789-0"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
              />
            </div>
          </div>

          <div className="form-group">
            <label htmlFor="filter-select" className="form-label">
              Estado de la Ficha Clínica
            </label>
            <select
              id="filter-select"
              className="form-input"
              value={filterType}
              onChange={(e) => setFilterType(e.target.value)}
              style={{ paddingRight: '1.5rem', cursor: 'pointer' }}
            >
              <option value="all">Todos los estados</option>
              <option value="activa">Fichas Activas</option>
              <option value="pasiva">Fichas Pasivas / Sin Atenciones</option>
            </select>
          </div>

          <div className="search-buttons">
            <button
              type="submit"
              disabled={cargando}
              className="btn-search btn-search-primary"
            >
              <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round">
                <circle cx="11" cy="11" r="8" />
                <line x1="21" y1="21" x2="16.65" y2="16.65" />
              </svg>
              <span>{cargando ? 'Buscando...' : 'Buscar'}</span>
            </button>
            <button
              type="button"
              onClick={handleClear}
              className="btn-search btn-search-clear"
            >
              Limpiar
            </button>
          </div>
        </form>
      </div>

      {/* ── Banner Informativo de Roles (RBAC) ──────────────────────── */}
      <div className={`p-3 rounded-xl mb-4 text-xs flex items-center justify-between border ${
        isClinico ? 'bg-rose-50 text-rose-800 border-rose-200' : 'bg-sky-50 text-sky-800 border-sky-200'
      }`}>
        <div className="flex items-center gap-2">
          <span>{isClinico ? '🩺' : '📋'}</span>
          <span>
            <strong>Permisos de Sesión: {userRole}.</strong> {isClinico 
              ? 'Personal clínico autorizado con acceso total a Ficha Demográfica e Historial Médico privado.' 
              : 'Personal administrativo con acceso a Ficha Demográfica. (Historial Médico confidencial según Ley N° 20.584).'}
          </span>
        </div>
        <span className="font-semibold text-slate-500">
          {filteredResults.length} paciente(s) encontrado(s)
        </span>
      </div>

      {/* ── Banner de Error ─────────────────────────────────────────── */}
      {error && (
        <div className="p-4 mb-4 bg-red-50 text-red-700 border border-red-200 rounded-xl text-sm">
          {error}
        </div>
      )}

      {/* ── Table Results Container ─────────────────────────────────── */}
      <div className="table-card">
        <div className="table-responsive">
          <table className="clinical-table">
            <thead>
              <tr>
                <th>RUT</th>
                <th>Paciente</th>
                <th>Edad (Pediátrica / Cronológica)</th>
                <th>Última Atención</th>
                <th>Estado Ficha</th>
                <th style={{ textAlign: 'right' }}>Ficha Clínica (Acceso RBAC)</th>
              </tr>
            </thead>
            <tbody>
              {cargando ? (
                <tr>
                  <td colSpan="6" style={{ textAlign: 'center', padding: '3rem', color: 'var(--primary-dark)' }}>
                    Buscando pacientes en la base de datos...
                  </td>
                </tr>
              ) : filteredResults.length === 0 ? (
                <tr>
                  <td colSpan="6">
                    <div className="empty-state" style={{ padding: '3.5rem 1rem' }}>
                      <div className="empty-state-icon" style={{ backgroundColor: 'var(--danger-light)', color: 'var(--danger)' }}>⚠️</div>
                      <h3 className="empty-state-title">Sin resultados coincidentes</h3>
                      <p className="empty-state-desc">
                        No se encontraron pacientes con el criterio "{searchQuery}". Verifique el RUT o intente con términos de búsqueda diferentes.
                      </p>
                    </div>
                  </td>
                </tr>
              ) : (
                filteredResults.map((patient) => {
                  const edad = calcularEdad(patient.fecha_nacimiento);
                  const isFichaActiva = (patient.estado_ficha || 'Activa') === 'Activa';

                  return (
                    <tr key={patient.id_paciente}>
                      {/* RUT */}
                      <td style={{ fontWeight: '700', fontFamily: 'monospace', fontSize: '0.95rem' }}>
                        {patient.rut}
                      </td>

                      {/* Paciente */}
                      <td>
                        <div style={{ fontWeight: '700', color: 'var(--text-main)' }}>
                          {patient.nombres} {patient.apellidos}
                        </div>
                        <div style={{ fontSize: '0.75rem', color: 'var(--text-muted)', display: 'flex', gap: '0.5rem', marginTop: '0.15rem' }}>
                          <span>🏥 {patient.prevision?.nombre || 'FONASA'}</span>
                          {patient.sector && <span>• 📍 {patient.sector.nombre}</span>}
                        </div>
                      </td>

                      {/* 1. Edad Pediátrica / Cronológica */}
                      <td>
                        <span className="font-semibold text-slate-800">
                          {edad !== '--' ? edad : '--'}
                        </span>
                      </td>

                      {/* Última Atención */}
                      <td>
                        <span style={{ fontWeight: patient.ultima_atencion ? '600' : '400' }}>
                          {formatearFecha(patient.ultima_atencion)}
                        </span>
                        {patient.total_atenciones > 0 && (
                          <span className="block text-xs text-slate-400">
                            {patient.total_atenciones} consulta(s)
                          </span>
                        )}
                      </td>

                      {/* Estado Ficha */}
                      <td>
                        <span className={`badge ${isFichaActiva ? 'badge-success' : 'badge-warning'}`} style={{ fontSize: '0.7rem' }}>
                          {isFichaActiva ? 'Activa' : 'Pasiva'}
                        </span>
                      </td>

                      {/* Columna FICHA CLÍNICA con Control de Acceso por Roles (RBAC) */}
                      <td style={{ textAlign: 'right' }}>
                        <div className="flex justify-end items-center gap-2">
                          {/* 1. Botón "Ver Datos Personales" (Siempre visible para todo rol) */}
                          <Link
                            to={`/pacientes/${patient.id_paciente}/demografia`}
                            className="btn-action btn-action-primary text-xs"
                            style={{ padding: '0.35rem 0.75rem' }}
                            title="Acceso público a datos demográficos e identificación"
                          >
                            <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round" style={{ marginRight: '0.25rem' }}>
                              <path d="M20 21v-2a4 4 0 0 0-4-4H8a4 4 0 0 0-4 4v2" />
                              <circle cx="12" cy="7" r="4" />
                            </svg>
                            Ver Datos Personales
                          </Link>

                          {/* 2. Botón "Ver Historial Médico" (SOLO visible si rol es Matrona/Clínico) */}
                          {isClinico ? (
                            <Link
                              to={`/pacientes/${patient.id_paciente}/historial`}
                              className="btn-action text-xs"
                              style={{
                                padding: '0.35rem 0.75rem',
                                backgroundColor: '#db2777',
                                color: '#fff',
                                border: 'none'
                              }}
                              title="Acceso clínico reservado al historial médico"
                            >
                              <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round" style={{ marginRight: '0.25rem' }}>
                                <path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z" />
                                <polyline points="14 2 14 8 20 8" />
                                <line x1="16" y1="13" x2="8" y2="13" />
                                <line x1="16" y1="17" x2="8" y2="17" />
                              </svg>
                              Ver Historial Médico
                            </Link>
                          ) : (
                            <span 
                              className="text-xs text-slate-400 bg-slate-100 px-2 py-1 rounded-md border border-slate-200" 
                              title="Historial clínico confidencial según Ley N° 20.584"
                            >
                              🔒 Historial Privado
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

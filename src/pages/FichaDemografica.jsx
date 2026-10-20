import { useState, useEffect } from 'react';
import { useParams, Link, useNavigate } from 'react-router-dom';
import { apiClient } from '../api/axiosConfig';
import { calcularEdad, formatearFecha } from '../utils/dateUtils';

export default function FichaDemografica() {
  const { idPaciente } = useParams();
  const navigate = useNavigate();

  const [paciente, setPaciente] = useState(null);
  const [cargando, setCargando] = useState(true);
  const [error, setError] = useState(null);

  // Detección de Rol para botones clínicos contextuales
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

  const isClinico = userRole.toLowerCase().includes('matrona') || 
                    userRole.toLowerCase().includes('medico') || 
                    userRole.toLowerCase().includes('médico') ||
                    userRole.toLowerCase().includes('profesional');

  useEffect(() => {
    let isMounted = true;
    const fetchPaciente = async () => {
      setCargando(true);
      setError(null);
      try {
        const response = await apiClient.get(`/pacientes/${idPaciente}`);
        if (isMounted) {
          setPaciente(response.data);
        }
      } catch (err) {
        console.error('Error al cargar datos demográficos del paciente:', err);
        if (isMounted) {
          setError(
            err.response?.status === 404
              ? `No se encontró el paciente con ID ${idPaciente}.`
              : 'Error al conectar con el servidor para obtener los datos demográficos.'
          );
        }
      } finally {
        if (isMounted) setCargando(false);
      }
    };

    if (idPaciente) {
      fetchPaciente();
    }
    return () => { isMounted = false; };
  }, [idPaciente]);

  if (cargando) {
    return (
      <div className="p-8 text-center text-sky-700">
        <div className="text-xl font-semibold mb-2">Cargando Ficha Demográfica...</div>
        <p className="text-slate-500 text-sm">Obteniendo datos del registro civil y sistema de salud...</p>
      </div>
    );
  }

  if (error || !paciente) {
    return (
      <div className="p-6 max-w-xl mx-auto my-8">
        <div className="bg-red-50 border border-red-200 text-red-700 p-6 rounded-xl shadow-sm text-center">
          <h2 className="text-lg font-bold mb-2">Ficha no disponible</h2>
          <p className="text-sm mb-4">{error || 'Paciente no encontrado.'}</p>
          <Link to="/buscar" className="btn-action btn-action-primary inline-flex items-center gap-2">
            Volver al Buscador
          </Link>
        </div>
      </div>
    );
  }

  const edad = calcularEdad(paciente.fecha_nacimiento);

  return (
    <div className="buscar-container max-w-6xl mx-auto px-4 py-6">
      {/* ── Cabecera de la Ficha ────────────────────────────────────── */}
      <div className="page-header flex flex-wrap justify-between items-center gap-4 mb-6">
        <div className="page-title-group">
          <div className="flex items-center gap-3">
            <span className="inline-flex items-center justify-center w-10 h-10 rounded-full bg-sky-100 text-sky-700 font-bold text-lg">
              🪪
            </span>
            <div>
              <h1 className="page-title text-2xl font-bold text-slate-900">
                Ficha Clínica: Datos Personales y Demográficos
              </h1>
              <span className="page-subtitle text-slate-500 text-sm">
                Registro oficial de identificación comunal y cobertura de salud (Acceso Administrativo y Clínico).
              </span>
            </div>
          </div>
        </div>

        <div className="flex items-center gap-3">
          <Link to="/buscar" className="btn-back">
            <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round">
              <line x1="19" y1="12" x2="5" y2="12" />
              <polyline points="12 19 5 12 12 5" />
            </svg>
            <span>Volver al Buscador</span>
          </Link>

          {isClinico && (
            <Link
              to={`/pacientes/${idPaciente}/historial`}
              className="btn-action"
              style={{ backgroundColor: '#db2777', color: '#fff', border: 'none' }}
              title="Acceso exclusivo clínico"
            >
              <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round">
                <path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z" />
                <polyline points="14 2 14 8 20 8" />
                <line x1="16" y1="13" x2="8" y2="13" />
                <line x1="16" y1="17" x2="8" y2="17" />
              </svg>
              <span>Ver Historial Médico</span>
            </Link>
          )}
        </div>
      </div>

      {/* ── Banner de Identificación Rápida ─────────────────────────── */}
      <div className="bg-white rounded-2xl p-6 shadow-sm border border-slate-200 mb-6 flex flex-wrap justify-between items-center gap-4">
        <div className="flex items-center gap-4">
          <div className="w-16 h-16 rounded-2xl bg-sky-500 text-white flex items-center justify-center font-bold text-2xl shadow-md">
            {paciente.nombres?.charAt(0)}{paciente.apellidos?.charAt(0)}
          </div>
          <div>
            <h2 className="text-xl font-bold text-slate-800">
              {paciente.nombres} {paciente.apellidos}
            </h2>
            <div className="flex flex-wrap items-center gap-2 mt-1">
              <span className="font-mono text-xs font-semibold px-2.5 py-0.5 rounded-md bg-slate-100 text-slate-700 border border-slate-200">
                RUT: {paciente.rut}
              </span>
              <span className="text-xs font-semibold text-slate-600 bg-slate-50 px-2 py-0.5 rounded border border-slate-200">
                • {edad} (Nacimiento: {formatearFecha(paciente.fecha_nacimiento)})
              </span>
            </div>
          </div>
        </div>

        <div className="flex flex-wrap gap-2">
          {paciente.sector && (
            <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-semibold bg-sky-50 text-sky-700 border border-sky-200">
              📍 {paciente.sector.nombre}
            </span>
          )}
          <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-semibold bg-emerald-50 text-emerald-700 border border-emerald-200">
            🏥 {paciente.prevision?.nombre || 'FONASA'}
          </span>
          <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-semibold bg-purple-50 text-purple-700 border border-purple-200">
            💍 {paciente.estado_civil?.nombre || 'Soltera/o'}
          </span>
        </div>
      </div>

      {/* ── Cards con Secciones de Datos ────────────────────────────── */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        {/* Card 1: Identificación y Datos Personales */}
        <div className="bg-white rounded-2xl p-6 shadow-sm border border-slate-200">
          <h3 className="text-base font-bold text-slate-800 border-b border-slate-100 pb-3 mb-4 flex items-center gap-2">
            <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" className="text-sky-500">
              <path d="M20 21v-2a4 4 0 0 0-4-4H8a4 4 0 0 0-4 4v2" />
              <circle cx="12" cy="7" r="4" />
            </svg>
            Identificación Personal
          </h3>
          <dl className="grid grid-cols-1 sm:grid-cols-2 gap-x-4 gap-y-3 text-sm">
            <div>
              <dt className="text-xs font-semibold text-slate-400 uppercase tracking-wider">Nombres</dt>
              <dd className="font-medium text-slate-800 mt-0.5">{paciente.nombres}</dd>
            </div>
            <div>
              <dt className="text-xs font-semibold text-slate-400 uppercase tracking-wider">Apellidos</dt>
              <dd className="font-medium text-slate-800 mt-0.5">{paciente.apellidos}</dd>
            </div>
            <div>
              <dt className="text-xs font-semibold text-slate-400 uppercase tracking-wider">RUT Oficial</dt>
              <dd className="font-mono font-bold text-slate-800 mt-0.5">{paciente.rut}</dd>
            </div>
            <div>
              <dt className="text-xs font-semibold text-slate-400 uppercase tracking-wider">Fecha de Nacimiento</dt>
              <dd className="font-medium text-slate-800 mt-0.5">{formatearFecha(paciente.fecha_nacimiento)}</dd>
            </div>
            <div>
              <dt className="text-xs font-semibold text-slate-400 uppercase tracking-wider">Edad (Pediátrica/Cronológica)</dt>
              <dd className="font-bold text-sky-700 mt-0.5">{edad}</dd>
            </div>
            <div>
              <dt className="text-xs font-semibold text-slate-400 uppercase tracking-wider">Estado Civil</dt>
              <dd className="font-medium text-slate-800 mt-0.5">{paciente.estado_civil?.nombre || 'No registrado'}</dd>
            </div>
          </dl>
        </div>

        {/* Card 2: Contacto y Residencia */}
        <div className="bg-white rounded-2xl p-6 shadow-sm border border-slate-200">
          <h3 className="text-base font-bold text-slate-800 border-b border-slate-100 pb-3 mb-4 flex items-center gap-2">
            <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" className="text-sky-500">
              <path d="M21 10c0 7-9 13-9 13s-9-6-9-13a9 9 0 0 1 18 0z" />
              <circle cx="12" cy="10" r="3" />
            </svg>
            Contacto y Residencia
          </h3>
          <dl className="grid grid-cols-1 sm:grid-cols-2 gap-x-4 gap-y-3 text-sm">
            <div className="sm:col-span-2">
              <dt className="text-xs font-semibold text-slate-400 uppercase tracking-wider">Dirección Domiciliaria</dt>
              <dd className="font-medium text-slate-800 mt-0.5">{paciente.direccion || 'Sin dirección registrada'}</dd>
            </div>
            <div>
              <dt className="text-xs font-semibold text-slate-400 uppercase tracking-wider">Comuna</dt>
              <dd className="font-medium text-slate-800 mt-0.5">{paciente.comuna?.nombre || 'Santiago'}</dd>
            </div>
            <div>
              <dt className="text-xs font-semibold text-slate-400 uppercase tracking-wider">Región</dt>
              <dd className="font-medium text-slate-800 mt-0.5">Región Metropolitana</dd>
            </div>
            <div>
              <dt className="text-xs font-semibold text-slate-400 uppercase tracking-wider">Teléfono de Contacto</dt>
              <dd className="font-mono font-medium text-slate-800 mt-0.5">{paciente.telefono || 'Sin teléfono registrado'}</dd>
            </div>
            <div>
              <dt className="text-xs font-semibold text-slate-400 uppercase tracking-wider">Correo Electrónico</dt>
              <dd className="font-medium text-slate-800 mt-0.5 break-all">{paciente.email || 'Sin correo registrado'}</dd>
            </div>
          </dl>
        </div>

        {/* Card 3: Datos de Afiliación y CESFAM */}
        <div className="bg-white rounded-2xl p-6 shadow-sm border border-slate-200 md:col-span-2">
          <h3 className="text-base font-bold text-slate-800 border-b border-slate-100 pb-3 mb-4 flex items-center gap-2">
            <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" className="text-sky-500">
              <rect x="2" y="7" width="20" height="14" rx="2" ry="2" />
              <path d="M16 21V5a2 2 0 0 0-2-2h-4a2 2 0 0 0-2 2v16" />
            </svg>
            Afiliación en CESFAM y Sistema de Salud
          </h3>
          <dl className="grid grid-cols-1 sm:grid-cols-3 gap-x-4 gap-y-3 text-sm">
            <div>
              <dt className="text-xs font-semibold text-slate-400 uppercase tracking-wider">Sector Geográfico CESFAM</dt>
              <dd className="font-semibold text-sky-800 mt-0.5">{paciente.sector?.nombre || 'Sector no asignado'}</dd>
            </div>
            <div>
              <dt className="text-xs font-semibold text-slate-400 uppercase tracking-wider">Previsión de Salud</dt>
              <dd className="font-semibold text-emerald-700 mt-0.5">{paciente.prevision?.nombre || 'FONASA'}</dd>
            </div>
            <div>
              <dt className="text-xs font-semibold text-slate-400 uppercase tracking-wider">Ingreso al Programa</dt>
              <dd className="font-medium text-slate-700 mt-0.5">
                {formatearFecha(paciente.fecha_ingreso_programa) || 'Registrado'}
              </dd>
            </div>
          </dl>
        </div>
      </div>
    </div>
  );
}

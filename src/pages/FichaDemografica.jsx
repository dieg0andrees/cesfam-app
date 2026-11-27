import { useState, useEffect } from 'react';
import { useParams, Link } from 'react-router-dom';
import { Mail, KeyRound, CheckCircle2, AlertCircle, Loader2, ShieldCheck, ShieldOff } from 'lucide-react';
import { apiClient } from '../api/axiosConfig';
import { calcularEdad, formatearFecha } from '../utils/dateUtils';
import { useAuth } from '../context/AuthContext';
import { esFaltaDeDatosOffline, MENSAJE_FICHA_NO_GUARDADA } from '../offline/mensajes';
import { validarEmail } from '../utils/validators';

export default function FichaDemografica() {
  const { idPaciente } = useParams();

  const [paciente, setPaciente] = useState(null);
  const [cargando, setCargando] = useState(true);
  const [error, setError] = useState(null);

  // Gestión de cuenta de acceso al Portal de Pacientes (Secretaría / SOME)
  const [emailPortal, setEmailPortal] = useState('');
  const [procesandoPortal, setProcesandoPortal] = useState(false);
  const [mensajePortal, setMensajePortal] = useState(null); // { tipo: 'ok' | 'error', texto: string }

  // Detección de Rol para botones clínicos y gestión administrativa
  const { isClinico, isSecretaria } = useAuth();

  useEffect(() => {
    let isMounted = true;
    const fetchPaciente = async () => {
      setCargando(true);
      setError(null);
      setMensajePortal(null);
      try {
        const response = await apiClient.get(`/pacientes/${idPaciente}`);
        if (isMounted) {
          setPaciente(response.data);
          setEmailPortal(response.data?.usuario?.email || response.data?.email || '');
        }
      } catch (err) {
        console.error('Error al cargar datos demográficos del paciente:', err);
        if (isMounted) {
          // Sin conexión y la ficha no está en el equipo: no es un error del servidor.
          if (esFaltaDeDatosOffline(err)) {
            setError(MENSAJE_FICHA_NO_GUARDADA);
          } else {
            setError(
              err.response?.status === 404
                ? `No se encontró el paciente con ID ${idPaciente}.`
                : 'Error al conectar con el servidor para obtener los datos demográficos.'
            );
          }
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

  const handleHabilitarPortal = async (e) => {
    e.preventDefault();
    setMensajePortal(null);
    const correo = emailPortal.trim().toLowerCase();
    const errEmail = !correo ? 'Ingrese un correo electrónico válido.' : validarEmail(correo);
    if (errEmail) {
      setMensajePortal({ tipo: 'error', texto: errEmail });
      return;
    }

    setProcesandoPortal(true);
    try {
      const { data } = await apiClient.post(`/pacientes/${idPaciente}/acceso-portal`, { email: correo });
      setPaciente((prev) => ({ ...prev, id_usuario: data.id_usuario, email: data.email, usuario: data }));
      setEmailPortal(data.email);
      setMensajePortal({
        tipo: 'ok',
        texto: `Acceso habilitado para ${data.email}. AWS Cognito envió una contraseña temporal al correo del paciente.`,
      });
    } catch (err) {
      const detail = err?.response?.data?.detail;
      setMensajePortal({
        tipo: 'error',
        texto: typeof detail === 'string' ? detail : 'No fue posible habilitar el acceso al portal.',
      });
    } finally {
      setProcesandoPortal(false);
    }
  };

  const handleCambiarEstadoPortal = async (activo) => {
    setMensajePortal(null);
    setProcesandoPortal(true);
    try {
      const { data } = await apiClient.patch(`/pacientes/${idPaciente}/acceso-portal/estado`, { activo });
      setPaciente((prev) => ({ ...prev, usuario: data }));
      setMensajePortal({
        tipo: 'ok',
        texto: activo
          ? 'Acceso al portal habilitado nuevamente.'
          : 'Acceso al portal deshabilitado. El paciente ya no podrá iniciar sesión.',
      });
    } catch (err) {
      const detail = err?.response?.data?.detail;
      setMensajePortal({
        tipo: 'error',
        texto: typeof detail === 'string' ? detail : 'No fue posible actualizar el estado de la cuenta.',
      });
    } finally {
      setProcesandoPortal(false);
    }
  };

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

        {/* Card 4: Acceso al Portal de Pacientes */}
        <div className="bg-white rounded-2xl p-6 shadow-sm border border-slate-200 md:col-span-2">
          <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-100 pb-3 mb-4">
            <h3 className="text-base font-bold text-slate-800 flex items-center gap-2">
              <KeyRound size={18} className="text-sky-500" />
              Acceso al Portal de Pacientes
            </h3>
            {paciente.usuario ? (
              <span
                className={`inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-semibold border ${
                  paciente.usuario.activo
                    ? 'bg-emerald-50 text-emerald-700 border-emerald-200'
                    : 'bg-rose-50 text-rose-700 border-rose-200'
                }`}
              >
                {paciente.usuario.activo ? <ShieldCheck size={13} /> : <ShieldOff size={13} />}
                {paciente.usuario.activo ? 'Portal Habilitado' : 'Portal Deshabilitado'}
              </span>
            ) : (
              <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-semibold bg-slate-100 text-slate-600 border border-slate-200">
                Sin cuenta de portal
              </span>
            )}
          </div>

          {mensajePortal && (
            <div
              className={`mb-4 flex items-start gap-2.5 rounded-xl border p-3.5 text-sm ${
                mensajePortal.tipo === 'ok'
                  ? 'bg-emerald-50 border-emerald-200 text-emerald-800'
                  : 'bg-rose-50 border-rose-200 text-rose-700'
              }`}
            >
              {mensajePortal.tipo === 'ok' ? (
                <CheckCircle2 size={17} className="shrink-0 mt-0.5" />
              ) : (
                <AlertCircle size={17} className="shrink-0 mt-0.5" />
              )}
              <span>{mensajePortal.texto}</span>
            </div>
          )}

          {paciente.usuario ? (
            <div className="flex flex-wrap items-center justify-between gap-4">
              <div className="text-sm text-slate-600">
                <p>
                  Cuenta de ingreso: <strong className="text-slate-900">{paciente.usuario.email}</strong>
                </p>
                <p className="text-xs text-slate-500 mt-0.5">
                  El paciente puede iniciar sesión en el mismo login institucional para ver sus citas, consultas, recetas y órdenes.
                </p>
              </div>

              {isSecretaria && (
                <button
                  type="button"
                  disabled={procesandoPortal}
                  onClick={() => handleCambiarEstadoPortal(!paciente.usuario.activo)}
                  className={`inline-flex items-center gap-2 px-4 py-2 rounded-xl text-sm font-semibold transition-colors cursor-pointer disabled:opacity-60 ${
                    paciente.usuario.activo
                      ? 'bg-rose-50 text-rose-700 hover:bg-rose-100 border border-rose-200'
                      : 'bg-emerald-600 text-white hover:bg-emerald-700'
                  }`}
                >
                  {procesandoPortal && <Loader2 size={15} className="animate-spin" />}
                  <span>{paciente.usuario.activo ? 'Deshabilitar acceso' : 'Rehabilitar acceso'}</span>
                </button>
              )}
            </div>
          ) : isSecretaria ? (
            <form onSubmit={handleHabilitarPortal} className="space-y-4">
              <div className="flex items-start gap-2.5 rounded-xl bg-sky-50 border border-sky-200 p-3.5 text-xs text-sky-900">
                <Mail size={16} className="shrink-0 mt-0.5 text-sky-600" />
                <span>
                  Al habilitar el acceso, AWS Cognito creará la cuenta del paciente con rol <strong>Paciente</strong> y
                  enviará una <strong>contraseña temporal</strong> (válida por 7 días) al correo indicado.
                </span>
              </div>

              <div className="flex flex-col sm:flex-row gap-3 items-stretch sm:items-end">
                <div className="flex-1">
                  <label htmlFor="portal-email" className="block text-xs font-bold text-slate-600 uppercase tracking-wider mb-1">
                    Correo electrónico del paciente
                  </label>
                  <input
                    id="portal-email"
                    type="email"
                    value={emailPortal}
                    onChange={(e) => setEmailPortal(e.target.value)}
                    placeholder="paciente@ejemplo.cl"
                    disabled={procesandoPortal}
                    required
                    className="w-full px-3.5 py-2.5 text-sm border border-slate-300 rounded-xl focus:outline-none focus:ring-2 focus:ring-sky-500 focus:border-sky-500"
                  />
                </div>

                <button
                  type="submit"
                  disabled={procesandoPortal}
                  className="inline-flex items-center justify-center gap-2 px-5 py-2.5 rounded-xl text-sm font-semibold text-white bg-[#00a0df] hover:bg-sky-700 transition-colors shadow-sm cursor-pointer disabled:opacity-60"
                >
                  {procesandoPortal ? <Loader2 size={16} className="animate-spin" /> : <KeyRound size={16} />}
                  <span>{procesandoPortal ? 'Habilitando...' : 'Habilitar acceso al portal'}</span>
                </button>
              </div>
            </form>
          ) : (
            <p className="text-sm text-slate-500">
              Este paciente aún no tiene acceso habilitado al portal. La habilitación se realiza desde Secretaría / SOME o Administración.
            </p>
          )}
        </div>
      </div>
    </div>
  );
}

import { useState, useEffect } from 'react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import {
  UserCheck, UserPlus, Calendar, Clock, ArrowLeft,
  CheckCircle, AlertCircle, X, Shield,
} from 'lucide-react';
import RecepcionSecretaria from './RecepcionSecretaria';
import InscripcionPaciente from '../components/secretaria/InscripcionPaciente';
import AgendamientoCita from '../components/secretaria/AgendamientoCita';

// Reloj en tiempo real
function useCurrentTime() {
  const [hora, setHora] = useState(() =>
    new Date().toLocaleTimeString('es-CL', { hour: '2-digit', minute: '2-digit', second: '2-digit' })
  );

  useEffect(() => {
    const timer = setInterval(() => {
      setHora(new Date().toLocaleTimeString('es-CL', { hour: '2-digit', minute: '2-digit', second: '2-digit' }));
    }, 1000);
    return () => clearInterval(timer);
  }, []);

  return hora;
}

// Componente Toast Global
function GlobalToast({ message, type = 'success', onClose }) {
  useEffect(() => {
    const t = setTimeout(onClose, 4000);
    return () => clearTimeout(t);
  }, [onClose]);

  const bg =
    type === 'success'
      ? 'bg-emerald-600'
      : type === 'warning'
      ? 'bg-amber-500'
      : 'bg-rose-600';

  return (
    <div
      className={`fixed bottom-6 right-6 z-[400] flex items-center gap-3 ${bg} text-white text-sm font-semibold px-5 py-3.5 rounded-2xl shadow-2xl transition-all`}
      style={{ animation: 'toastSlideIn .25s ease-out forwards' }}
    >
      {type === 'success' ? (
        <CheckCircle size={18} className="flex-shrink-0" />
      ) : (
        <AlertCircle size={18} className="flex-shrink-0" />
      )}
      <span className="leading-tight">{message}</span>
      <button
        onClick={onClose}
        className="ml-2 p-1 rounded-lg hover:bg-white/20 transition-colors"
        aria-label="Cerrar notificación"
      >
        <X size={15} />
      </button>
    </div>
  );
}

export default function SecretariaHome() {
  const navigate = useNavigate();
  const [searchParams, setSearchParams] = useSearchParams();
  const horaActual = useCurrentTime();

  // Pestañas disponibles: 'recepcion' | 'inscripcion' | 'agendamiento'
  const tabParam = searchParams.get('tab');
  const [internalTab, setInternalTab] = useState('recepcion');

  // Estado derivado directamente de la URL para sincronización inmediata
  const activeTab =
    tabParam && ['recepcion', 'inscripcion', 'agendamiento'].includes(tabParam)
      ? tabParam
      : internalTab;

  // Paciente transferido entre pestañas (ej: de Inscripción a Agendamiento)
  const [pacienteParaAgendar, setPacienteParaAgendar] = useState(null);

  // Toast
  const [toast, setToast] = useState(null);
  const showToast = (message, type = 'success') => setToast({ message, type });

  // Sincronizar URL con la pestaña activa
  const handleCambiarTab = (tabId) => {
    setInternalTab(tabId);
    setSearchParams({ tab: tabId }, { replace: true });
  };

  // Flujo inter-pestañas: Paciente inscrito -> Ir directo a agendar
  const handleAgendarParaPaciente = (paciente) => {
    setPacienteParaAgendar(paciente);
    handleCambiarTab('agendamiento');
    showToast(`Paciente ${paciente.nombres} ${paciente.apellidos} lista para agendar su cita.`, 'success');
  };

  // Flujo inter-pestañas: Cita agendada -> Ver en agenda diaria
  const handleCitaAgendadaExito = () => {
    setPacienteParaAgendar(null);
  };

  const tabs = [
    {
      id: 'recepcion',
      label: 'Recepción de Pacientes',
      icon: UserCheck,
      description: 'Agenda del día, confirmación de llegada y sala de espera',
    },
    {
      id: 'inscripcion',
      label: 'Inscripción de Paciente',
      icon: UserPlus,
      description: 'Registro de nuevas usuarias en el sistema del CESFAM',
    },
    {
      id: 'agendamiento',
      label: 'Agendamiento clínico',
      icon: Calendar,
      description: 'Asignación de citas y controles con Matronas',
    },
  ];

  return (
    <div className="min-h-screen bg-slate-50 py-8">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">

        {/* ══════════════════════════════════════════════════════
            1. CABECERA SUPERIOR DEL HOME DE SECRETARÍA
        ══════════════════════════════════════════════════════ */}
        <header className="bg-white rounded-2xl shadow-sm border border-slate-200 p-6 md:p-8 mb-6 flex flex-col md:flex-row md:items-center justify-between gap-4">
          <div className="space-y-1">
            <div className="flex items-center gap-2">
              <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-md text-xs font-bold uppercase tracking-wider bg-sky-50 text-[#00a0df] border border-sky-100">
                <Shield size={12} /> Rol: Secretaria / SOME
              </span>
              <span className="text-xs text-slate-400 font-medium hidden sm:inline">
                • Centro de Salud Familiar
              </span>
            </div>
            <h1 className="text-2xl font-black text-slate-900 tracking-tight">
              Gestión de SOME y Recepción
            </h1>
            <p className="text-slate-500 text-sm">
              Control centralizado de citas, admisión de pacientes y asignación de consultas.
            </p>
          </div>

          <div className="flex items-center gap-3 flex-wrap">
            {/* Reloj del sistema */}
            <div className="flex items-center gap-2 px-3.5 py-2 bg-amber-50 border border-amber-200/80 rounded-xl">
              <Clock size={16} className="text-amber-600 animate-pulse" />
              <span className="text-xs font-mono font-bold text-amber-800">
                {horaActual}
              </span>
            </div>

            {/* Botón Volver al Home Principal */}
            <button
              onClick={() => navigate('/')}
              className="flex items-center gap-2 bg-white border border-slate-300 hover:border-slate-400 text-slate-700 px-4 py-2 rounded-xl text-sm font-semibold hover:bg-slate-50 transition-colors shadow-sm"
              title="Volver a la vista principal del sistema"
            >
              <ArrowLeft size={16} />
              <span>Volver al Inicio</span>
            </button>
          </div>
        </header>

        {/* ══════════════════════════════════════════════════════
            2. SISTEMA DE NAVEGACIÓN POR PESTAÑAS (TABS)
        ══════════════════════════════════════════════════════ */}
        <nav
          className="bg-white rounded-2xl shadow-sm border border-slate-200 px-4 pt-2 overflow-x-auto mb-6"
          aria-label="Pestañas de navegación de secretaría"
        >
          <div className="flex items-center gap-2 sm:gap-4 min-w-max border-b border-slate-100">
            {tabs.map((tab) => {
              const Icon = tab.icon;
              const isActive = activeTab === tab.id;

              return (
                <button
                  key={tab.id}
                  onClick={() => handleCambiarTab(tab.id)}
                  className={`group relative flex items-center gap-2.5 px-4 sm:px-6 py-3.5 text-sm font-bold transition-all duration-200 border-b-2 rounded-t-xl outline-none ${
                    isActive
                      ? 'border-[#00a0df] text-[#00a0df] bg-sky-50/60'
                      : 'border-transparent text-slate-500 hover:text-slate-800 hover:bg-slate-50'
                  }`}
                >
                  <Icon
                    size={18}
                    className={`transition-colors ${
                      isActive
                        ? 'text-[#00a0df]'
                        : 'text-slate-400 group-hover:text-slate-600'
                    }`}
                  />
                  <span>{tab.label}</span>

                  {/* Indicador de pestaña activa */}
                  {isActive && (
                    <span className="w-1.5 h-1.5 rounded-full bg-[#00a0df] ml-1" />
                  )}
                </button>
              );
            })}
          </div>
        </nav>

        {/* ══════════════════════════════════════════════════════
            3. CONTENEDOR BLANCO TIPO TARJETA PARA EL CONTENIDO
        ══════════════════════════════════════════════════════ */}
        <div className="mt-8 bg-white rounded-2xl shadow-sm border border-slate-200 p-6 md:p-8">

          {/* TAB 1: RECEPCIÓN DE PACIENTES */}
          {activeTab === 'recepcion' && (
            <div className="animate-fade-in">
              <RecepcionSecretaria isEmbedded={true} />
            </div>
          )}

          {/* TAB 2: INSCRIPCIÓN DE PACIENTE */}
          {activeTab === 'inscripcion' && (
            <div className="animate-fade-in">
              <InscripcionPaciente
                onShowToast={showToast}
                onAgendarCita={handleAgendarParaPaciente}
              />
            </div>
          )}

          {/* TAB 3: AGENDAMIENTO CLÍNICO */}
          {activeTab === 'agendamiento' && (
            <div className="animate-fade-in">
              <AgendamientoCita
                pacienteInicial={pacienteParaAgendar}
                onCitaAgendada={handleCitaAgendadaExito}
                onIrARecepcion={() => handleCambiarTab('recepcion')}
                onIrAInscripcion={() => handleCambiarTab('inscripcion')}
                onShowToast={showToast}
              />
            </div>
          )}

        </div>

      </div>

      {/* Notificación Toast Global */}
      {toast && (
        <GlobalToast
          message={toast.message}
          type={toast.type}
          onClose={() => setToast(null)}
        />
      )}

      {/* Keyframe css para animaciones suaves */}
      <style>{`
        @keyframes toastSlideIn {
          from { opacity: 0; transform: translateY(16px) scale(0.96); }
          to   { opacity: 1; transform: translateY(0) scale(1); }
        }
        @keyframes fadeIn {
          from { opacity: 0; transform: translateY(4px); }
          to   { opacity: 1; transform: translateY(0); }
        }
        .animate-fade-in {
          animation: fadeIn 0.2s ease-out forwards;
        }
      `}</style>
    </div>
  );
}

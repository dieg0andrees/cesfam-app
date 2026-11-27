import { useState, useEffect, useCallback } from 'react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import {
  Calendar,
  Stethoscope,
  FileText,
  User,
  Clock,
  ArrowLeft,
  CheckCircle,
  AlertCircle,
  X,
  HeartPulse,
} from 'lucide-react';
import { useCesfam } from '../context/CesfamContext';
import portalPacienteService from '../services/portalPacienteService';
import MisCitasPaciente from '../components/paciente/MisCitasPaciente';
import MisConsultasPaciente from '../components/paciente/MisConsultasPaciente';
import MisDocumentosPaciente from '../components/paciente/MisDocumentosPaciente';
import MiPerfilPaciente from '../components/paciente/MiPerfilPaciente';
import DocumentosImpresion from '../components/consulta/DocumentosImpresion';

const TABS_VALIDOS = ['citas', 'consultas', 'documentos', 'perfil'];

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

function GlobalToast({ message, type = 'success', onClose }) {
  useEffect(() => {
    const t = setTimeout(onClose, 4500);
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
        className="ml-2 p-1 rounded-lg hover:bg-white/20 transition-colors cursor-pointer"
        aria-label="Cerrar notificación"
      >
        <X size={15} />
      </button>
    </div>
  );
}

function parseFechaImpresion(consulta) {
  const raw = consulta?.fecha_cita || consulta?.fecha_atencion;
  if (!raw) return new Date();
  if (typeof raw === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(raw)) {
    const [y, m, d] = raw.split('-').map(Number);
    return new Date(y, m - 1, d);
  }
  const dt = new Date(raw);
  return Number.isNaN(dt.getTime()) ? new Date() : dt;
}

export default function PortalPaciente() {
  const navigate = useNavigate();
  const [searchParams, setSearchParams] = useSearchParams();
  const { parametros } = useCesfam();
  const horaActual = useCurrentTime();

  const tabParam = searchParams.get('tab');
  const [internalTab, setInternalTab] = useState('citas');
  const activeTab = tabParam && TABS_VALIDOS.includes(tabParam) ? tabParam : internalTab;

  const [perfil, setPerfil] = useState(null);
  const [catalogos, setCatalogos] = useState({ comunas: [], estados_civiles: [] });
  const [citas, setCitas] = useState({ proximas: [], anteriores: [] });
  const [consultas, setConsultas] = useState([]);
  const [cargando, setCargando] = useState(true);
  const [errorCarga, setErrorCarga] = useState('');
  const [toast, setToast] = useState(null);
  const [impresion, setImpresion] = useState(null);

  const showToast = useCallback((message, type = 'success') => {
    setToast({ message, type });
  }, []);

  const obtenerDatosPortal = useCallback(async () => {
    const [perfilData, catalogosData, citasData, consultasData] = await Promise.all([
      portalPacienteService.obtenerPerfil(),
      portalPacienteService.obtenerCatalogosPerfil(),
      portalPacienteService.obtenerCitas(),
      portalPacienteService.obtenerConsultas(),
    ]);
    return { perfilData, catalogosData, citasData, consultasData };
  }, []);

  const recargarTodo = useCallback(async () => {
    setCargando(true);
    setErrorCarga('');
    try {
      const { perfilData, catalogosData, citasData, consultasData } = await obtenerDatosPortal();
      setPerfil(perfilData);
      setCatalogos(catalogosData);
      setCitas(citasData);
      setConsultas(consultasData);
    } catch (err) {
      console.error('[PortalPaciente] Error cargando datos:', err);
      const detalle = err?.response?.data?.detail;
      setErrorCarga(
        typeof detalle === 'string'
          ? detalle
          : 'No fue posible cargar la información de tu portal. Intenta nuevamente.'
      );
    } finally {
      setCargando(false);
    }
  }, [obtenerDatosPortal]);

  useEffect(() => {
    let vigente = true;
    obtenerDatosPortal()
      .then(({ perfilData, catalogosData, citasData, consultasData }) => {
        if (!vigente) return;
        setPerfil(perfilData);
        setCatalogos(catalogosData);
        setCitas(citasData);
        setConsultas(consultasData);
        setErrorCarga('');
      })
      .catch((err) => {
        if (!vigente) return;
        console.error('[PortalPaciente] Error cargando datos:', err);
        const detalle = err?.response?.data?.detail;
        setErrorCarga(
          typeof detalle === 'string'
            ? detalle
            : 'No fue posible cargar la información de tu portal. Intenta nuevamente.'
        );
      })
      .finally(() => {
        if (vigente) setCargando(false);
      });

    return () => {
      vigente = false;
    };
  }, [obtenerDatosPortal]);

  // Al cargar un trabajo de impresión en el portal del DOM, abrir diálogo de impresión del navegador
  useEffect(() => {
    if (!impresion) return undefined;
    const limpiar = () => setImpresion(null);
    window.addEventListener('afterprint', limpiar);
    const timer = setTimeout(() => {
      window.print();
    }, 80);
    return () => {
      clearTimeout(timer);
      window.removeEventListener('afterprint', limpiar);
    };
  }, [impresion]);

  const handleCambiarTab = (tabId) => {
    setInternalTab(tabId);
    setSearchParams({ tab: tabId }, { replace: true });
  };

  const handleAnularCita = async (idCita) => {
    try {
      await portalPacienteService.anularCita(idCita);
      const citasActualizadas = await portalPacienteService.obtenerCitas();
      setCitas(citasActualizadas);
      showToast('Tu cita fue anulada correctamente y la hora quedó liberada.', 'success');
      return true;
    } catch (err) {
      const detalle = err?.response?.data?.detail;
      showToast(
        typeof detalle === 'string' ? detalle : 'No fue posible anular la cita.',
        'error'
      );
      return false;
    }
  };

  const handleActualizarPerfil = async (payload) => {
    const actualizado = await portalPacienteService.actualizarPerfil(payload);
    setPerfil(actualizado);
    showToast('Tus datos de contacto fueron actualizados correctamente.', 'success');
  };

  const handleImprimirConsulta = (consulta, documentos) => {
    if (!documentos?.length) {
      showToast('Esta consulta no tiene documentos imprimibles.', 'warning');
      return;
    }
    setImpresion({ consulta, documentos });
  };

  const tabs = [
    { id: 'citas', label: 'Mis Citas', icon: Calendar },
    { id: 'consultas', label: 'Consultas e Indicaciones', icon: Stethoscope },
    { id: 'documentos', label: 'Recetas, Órdenes y Derivaciones', icon: FileText },
    { id: 'perfil', label: 'Mis Datos Personales', icon: User },
  ];

  const profesionalImpresion = impresion?.consulta?.profesional
    ? {
        nombres: impresion.consulta.profesional.nombres,
        apellidos: impresion.consulta.profesional.apellidos,
        rut: impresion.consulta.profesional.rut,
        especialidad: { nombre: impresion.consulta.profesional.especialidad || 'Matrona' },
      }
    : null;

  return (
    <div className="min-h-screen bg-slate-50 py-6">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        {/* 1. CABECERA SUPERIOR (mismo estilo que SecretariaHome.jsx) */}
        <header className="bg-white rounded-2xl shadow-sm border border-slate-200 p-6 md:p-8 mb-6 flex flex-col md:flex-row md:items-center justify-between gap-4">
          <div className="space-y-1">
            <div className="flex items-center gap-2">
              <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-md text-xs font-bold uppercase tracking-wider bg-sky-50 text-[#00a0df] border border-sky-100">
                <HeartPulse size={12} /> Portal del Paciente
              </span>
              <span className="text-xs text-slate-400 font-medium hidden sm:inline">
                • {parametros?.nombre_cesfam || 'Centro de Salud Familiar'}
              </span>
            </div>
            <h1 className="text-2xl font-black text-slate-900 tracking-tight">
              Mi Salud y Atenciones
            </h1>
            <p className="text-slate-500 text-sm">
              Revisa tus citas agendadas, historial de consultas, recetas médicas, órdenes de exámenes y datos personales.
            </p>
          </div>

          <div className="flex items-center gap-3 flex-wrap">
            <div className="flex items-center gap-2 px-3.5 py-2 bg-amber-50 border border-amber-200/80 rounded-xl">
              <Clock size={16} className="text-amber-600 animate-pulse" />
              <span className="text-xs font-mono font-bold text-amber-800">{horaActual}</span>
            </div>

            <button
              type="button"
              onClick={() => navigate('/')}
              className="flex items-center gap-2 bg-white border border-slate-300 hover:border-slate-400 text-slate-700 px-4 py-2 rounded-xl text-sm font-semibold hover:bg-slate-50 transition-colors shadow-sm cursor-pointer"
            >
              <ArrowLeft size={16} />
              <span>Volver al Inicio</span>
            </button>
          </div>
        </header>

        {/* 2. NAVEGACIÓN POR PESTAÑAS */}
        <nav
          className="bg-white rounded-2xl shadow-sm border border-slate-200 px-4 pt-2 overflow-x-auto mb-6"
          aria-label="Pestañas del portal paciente"
        >
          <div className="flex items-center gap-2 sm:gap-4 min-w-max border-b border-slate-100">
            {tabs.map((tab) => {
              const Icon = tab.icon;
              const isActive = activeTab === tab.id;
              return (
                <button
                  key={tab.id}
                  type="button"
                  onClick={() => handleCambiarTab(tab.id)}
                  className={`group relative flex items-center gap-2.5 px-4 sm:px-6 py-3.5 text-sm font-bold transition-all duration-200 border-b-2 rounded-t-xl outline-none cursor-pointer ${
                    isActive
                      ? 'border-[#00a0df] text-[#00a0df] bg-sky-50/60'
                      : 'border-transparent text-slate-500 hover:text-slate-800 hover:bg-slate-50'
                  }`}
                >
                  <Icon
                    size={18}
                    className={`transition-colors ${
                      isActive ? 'text-[#00a0df]' : 'text-slate-400 group-hover:text-slate-600'
                    }`}
                  />
                  <span>{tab.label}</span>
                  {isActive && <span className="w-1.5 h-1.5 rounded-full bg-[#00a0df] ml-1" />}
                </button>
              );
            })}
          </div>
        </nav>

        {/* 3. CONTENEDOR BLANCO TIPO TARJETA */}
        <div className="mt-6 bg-white rounded-2xl shadow-sm border border-slate-200 p-6 md:p-8">
          {errorCarga ? (
            <div className="bg-rose-50 border border-rose-200 text-rose-700 p-6 rounded-2xl text-center space-y-3">
              <p className="font-bold text-base">No se pudo cargar tu información</p>
              <p className="text-sm">{errorCarga}</p>
              <button
                type="button"
                onClick={recargarTodo}
                className="px-4 py-2 rounded-xl bg-rose-600 hover:bg-rose-700 text-white text-sm font-semibold transition-colors cursor-pointer"
              >
                Reintentar
              </button>
            </div>
          ) : (
            <>
              {activeTab === 'citas' && (
                <MisCitasPaciente
                  citas={citas}
                  cargando={cargando}
                  onAnularCita={handleAnularCita}
                  onVerConsultas={() => handleCambiarTab('consultas')}
                />
              )}

              {activeTab === 'consultas' && (
                <MisConsultasPaciente
                  consultas={consultas}
                  cargando={cargando}
                  onImprimirConsulta={handleImprimirConsulta}
                />
              )}

              {activeTab === 'documentos' && (
                <MisDocumentosPaciente
                  consultas={consultas}
                  cargando={cargando}
                  onImprimirConsulta={handleImprimirConsulta}
                />
              )}

              {activeTab === 'perfil' && (
                <MiPerfilPaciente
                  perfil={perfil}
                  catalogos={catalogos}
                  cargando={cargando}
                  onActualizarPerfil={handleActualizarPerfil}
                />
              )}
            </>
          )}
        </div>
      </div>

      {/* Zona de impresión oficial CESFAM (oculta en pantalla, visible al imprimir/PDF) */}
      {impresion && (
        <DocumentosImpresion
          documentos={impresion.documentos}
          cesfam={parametros}
          paciente={perfil}
          profesional={profesionalImpresion}
          diagnostico={impresion.consulta?.diagnostico_principal}
          fecha={parseFechaImpresion(impresion.consulta)}
          folio={impresion.consulta?.id_atencion ? String(impresion.consulta.id_atencion) : undefined}
        />
      )}

      {toast && (
        <GlobalToast
          message={toast.message}
          type={toast.type}
          onClose={() => setToast(null)}
        />
      )}

      <style>{`
        @keyframes toastSlideIn {
          from { opacity: 0; transform: translateY(16px) scale(0.96); }
          to   { opacity: 1; transform: translateY(0) scale(1); }
        }
      `}</style>
    </div>
  );
}

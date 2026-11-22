import { useState, useEffect } from 'react';
import { useParams, Link } from 'react-router-dom';
import { apiClient } from '../api/axiosConfig';
import { calcularEdad, formatearFecha, formatearHora } from '../utils/dateUtils';
import { useAuth } from '../context/AuthContext';
import { esFaltaDeDatosOffline, MENSAJE_FICHA_NO_GUARDADA } from '../offline/mensajes';

export default function HistorialMedico() {
  const { idPaciente } = useParams();

  // Control de Acceso basado en Roles (RBAC): rol del usuario autenticado (AuthContext → /api/v1/me).
  // Antes se leía de localStorage del login simulado; con Cognito no existe y se asumía "Secretaria".
  const { user, isClinico } = useAuth();
  const userRole = user?.rolNombre || user?.rol || 'Sin rol';

  const [paciente, setPaciente] = useState(null);
  const [historial, setHistorial] = useState([]);
  const [cargando, setCargando] = useState(true);
  const [error, setError] = useState(null);

  // ── ESTADO DEL ACORDEÓN ──────────────────────────────────────────────────
  // Set con los IDs de las atenciones desplegadas.
  // Por defecto, solo la primera atención (más reciente, índice 0) se abre.
  const [openAtencionIds, setOpenAtencionIds] = useState(new Set());

  useEffect(() => {
    if (!isClinico) {
      setCargando(false);
      return;
    }

    let isMounted = true;

    const cargarHistorial = async () => {
      setCargando(true);
      setError(null);
      try {
        const [pacRes, histRes] = await Promise.all([
          apiClient.get(`/pacientes/${idPaciente}`),
          apiClient.get(`/pacientes/${idPaciente}/historial`)
        ]);

        if (isMounted) {
          const listado = histRes.data || [];
          setPaciente(pacRes.data);
          setHistorial(listado);

          // Comportamiento por defecto: Abrir SOLO el primer registro (índice 0)
          if (listado.length > 0) {
            setOpenAtencionIds(new Set([listado[0].id_atencion]));
          }
        }
      } catch (err) {
        console.error('Error al cargar historial clínico:', err);
        if (isMounted) {
          // Sin conexión y el historial no está en el equipo: no es un error del servidor.
          if (esFaltaDeDatosOffline(err)) {
            setError(MENSAJE_FICHA_NO_GUARDADA);
          } else {
            setError(
              err.response?.status === 404
                ? `No se encontró información para el paciente N° ${idPaciente}.`
                : 'Error al conectar con la base de datos para cargar el historial de atenciones.'
            );
          }
        }
      } finally {
        if (isMounted) setCargando(false);
      }
    };

    if (idPaciente) {
      cargarHistorial();
    }

    return () => { isMounted = false; };
  }, [idPaciente, isClinico]);

  // Alternar apertura/cierre de un ítem del acordeón
  const toggleAtencion = (id) => {
    setOpenAtencionIds((prev) => {
      const next = new Set(prev);
      if (next.has(id)) {
        next.delete(id);
      } else {
        next.add(id);
      }
      return next;
    });
  };

  const expandirTodos = () => {
    setOpenAtencionIds(new Set(historial.map((h) => h.id_atencion)));
  };

  const colapsarTodos = () => {
    setOpenAtencionIds(new Set());
  };

  // ── PANTALLA: ACCESO DENEGADO (Para Secretaria u otros roles no clínicos) ─
  if (!isClinico) {
    return (
      <div className="buscar-container max-w-4xl mx-auto px-4 py-12">
        <div className="bg-white rounded-3xl p-8 border border-red-200 shadow-md text-center">
          <div className="w-16 h-16 mx-auto mb-4 rounded-full bg-red-100 text-red-600 flex items-center justify-center text-3xl font-bold shadow-inner">
            🔒
          </div>
          <h2 className="text-2xl font-bold text-slate-800 mb-2">
            Acceso Privado y Restringido (RBAC)
          </h2>
          <div className="inline-block bg-red-50 text-red-700 text-xs font-semibold px-3 py-1 rounded-full border border-red-200 mb-4">
            Tu rol actual: {userRole} (Sin privilegios clínicos)
          </div>
          <p className="text-slate-600 text-sm max-w-lg mx-auto leading-relaxed mb-6">
            Por normativa de confidencialidad y Ley de Derechos y Deberes de los Pacientes (Ley N° 20.584), 
            la <strong>Ficha de Atención e Historial Médico</strong> solo puede ser consultada por personal clínico autorizado (Matronas y Médicos).
          </p>
          <div className="flex flex-wrap justify-center gap-3">
            <Link to="/buscar" className="btn-back">
              Volver al Buscador
            </Link>
            <Link to={`/pacientes/${idPaciente}/demografia`} className="btn-action btn-action-primary">
              Ver Datos Demográficos Públicos
            </Link>
          </div>
        </div>
      </div>
    );
  }

  // ── PANTALLA: CARGANDO ──────────────────────────────────────────────────
  if (cargando) {
    return (
      <div className="p-10 text-center text-sky-700">
        <div className="text-xl font-semibold mb-2">Cargando Historial Médico Digital...</div>
        <p className="text-slate-500 text-sm">Compilando consultas, evoluciones y recetas clínicas...</p>
      </div>
    );
  }

  // ── PANTALLA: ERROR ─────────────────────────────────────────────────────
  if (error || !paciente) {
    return (
      <div className="p-6 max-w-xl mx-auto my-8">
        <div className="bg-red-50 border border-red-200 text-red-700 p-6 rounded-xl shadow-sm text-center">
          <h2 className="text-lg font-bold mb-2">Historial no disponible</h2>
          <p className="text-sm mb-4">{error || 'No se pudo obtener el historial del paciente.'}</p>
          <Link to="/buscar" className="btn-action btn-action-primary">
            Volver al Buscador
          </Link>
        </div>
      </div>
    );
  }

  const edad = calcularEdad(paciente.fecha_nacimiento);

  return (
    <div className="buscar-container max-w-6xl mx-auto px-4 py-6">
      {/* ── Cabecera de la Página ────────────────────────────────────── */}
      <div className="page-header flex flex-wrap justify-between items-center gap-4 mb-6">
        <div className="page-title-group">
          <div className="flex items-center gap-3">
            <span className="inline-flex items-center justify-center w-10 h-10 rounded-full bg-rose-100 text-rose-700 font-bold text-lg">
              🩺
            </span>
            <div>
              <h1 className="page-title text-2xl font-bold text-slate-900">
                Ficha de Atención: Historial Médico y Consultas
              </h1>
              <span className="page-subtitle text-slate-500 text-sm">
                Registro secuencial de consultas clínicas, hipótesis diagnósticas y prescripciones (Uso Exclusivo Clínico).
              </span>
            </div>
          </div>
        </div>

        <div className="flex items-center gap-3">
          <Link to={`/pacientes/${idPaciente}/demografia`} className="btn-back">
            <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round">
              <path d="M19 12H5M12 19l-7-7 7-7" />
            </svg>
            <span>Ver Ficha Demográfica</span>
          </Link>
          <button
            onClick={() => window.print()}
            className="btn-action btn-action-secondary flex items-center gap-2"
            title="Imprimir historial clínico completo"
          >
            <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round">
              <polyline points="6 9 6 2 18 2 18 9" />
              <path d="M6 18H4a2 2 0 0 1-2-2v-5a2 2 0 0 1 2-2h16a2 2 0 0 1 2 2v5a2 2 0 0 1-2 2h-2" />
              <rect x="6" y="14" width="12" height="8" />
            </svg>
            <span>Imprimir Historial</span>
          </button>
        </div>
      </div>

      {/* ── Resumen de la Paciente ──────────────────────────────────── */}
      <div className="bg-white rounded-2xl p-5 shadow-sm border border-slate-200 mb-6 flex flex-wrap justify-between items-center gap-4">
        <div className="flex items-center gap-4">
          <div className="w-14 h-14 rounded-2xl bg-rose-500 text-white flex items-center justify-center font-bold text-xl shadow-md">
            {paciente.nombres?.charAt(0)}{paciente.apellidos?.charAt(0)}
          </div>
          <div>
            <div className="flex items-center gap-2">
              <h2 className="text-xl font-bold text-slate-800">
                {paciente.nombres} {paciente.apellidos}
              </h2>
              <span className="text-xs bg-rose-100 text-rose-800 font-semibold px-2.5 py-0.5 rounded-full border border-rose-200">
                🔒 Confidencial
              </span>
            </div>
            <div className="flex flex-wrap items-center gap-2 mt-1 text-xs text-slate-500">
              <span className="font-mono font-semibold text-slate-700">RUT: {paciente.rut}</span>
              <span className="font-medium text-slate-700">• {edad}</span>
              <span>• Previsión: <strong>{paciente.prevision?.nombre || 'FONASA'}</strong></span>
              {paciente.sector && <span>• {paciente.sector.nombre}</span>}
            </div>
          </div>
        </div>

        <div className="text-right">
          <span className="text-xs text-slate-400 block font-medium">Total de atenciones registradas</span>
          <span className="text-2xl font-black text-rose-600">{historial.length}</span>
        </div>
      </div>

      {/* ── Controles de la Línea de Tiempo (Acordeón) ──────────────── */}
      {historial.length > 0 && (
        <div className="flex justify-between items-center mb-4 px-1">
          <span className="text-xs font-bold text-slate-500 uppercase tracking-wider">
            Cronología de Atenciones Clínicas ({historial.length})
          </span>
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={expandirTodos}
              className="text-xs font-semibold text-slate-600 hover:text-sky-700 bg-slate-100 hover:bg-sky-50 px-2.5 py-1 rounded-md transition-colors"
            >
              Expandir todo
            </button>
            <button
              type="button"
              onClick={colapsarTodos}
              className="text-xs font-semibold text-slate-600 hover:text-slate-900 bg-slate-100 hover:bg-slate-200 px-2.5 py-1 rounded-md transition-colors"
            >
              Colapsar todo
            </button>
          </div>
        </div>
      )}

      {/* ── Listado de Consultas en Acordeón ────────────────────────── */}
      {historial.length === 0 ? (
        <div className="bg-white rounded-2xl p-12 text-center border border-slate-200 shadow-sm">
          <div className="text-4xl mb-3">📋</div>
          <h3 className="text-lg font-bold text-slate-800 mb-1">Sin atenciones clínicas registradas</h3>
          <p className="text-sm text-slate-500 max-w-md mx-auto mb-6">
            La paciente aún no posee consultas finalizadas en el sistema digital.
          </p>
          <Link to="/citados" className="btn-action btn-action-primary inline-flex items-center gap-2">
            Ir a Pacientes Citados
          </Link>
        </div>
      ) : (
        <div className="space-y-4">
          {historial.map((atencion, index) => {
            const isOpen = openAtencionIds.has(atencion.id_atencion);
            const numeroAtencion = historial.length - index;

            return (
              <div 
                key={atencion.id_atencion} 
                className={`bg-white rounded-2xl shadow-sm border transition-all ${
                  isOpen ? 'border-slate-300 shadow-md ring-1 ring-slate-200' : 'border-slate-200 hover:border-slate-300'
                }`}
              >
                {/* ── VISTA CERRADA (Cabecera siempre visible y cliqueable) ─ */}
                <div 
                  onClick={() => toggleAtencion(atencion.id_atencion)}
                  className="px-6 py-4 cursor-pointer select-none transition-colors hover:bg-slate-50/80 rounded-2xl"
                  title={isOpen ? 'Haga clic para colapsar' : 'Haga clic para expandir'}
                >
                  <div className="flex flex-wrap justify-between items-center gap-3">
                    <div className="flex items-center gap-3.5">
                      <span className={`w-9 h-9 rounded-xl flex items-center justify-center font-bold text-xs shadow-xs transition-colors ${
                        isOpen ? 'bg-rose-500 text-white' : 'bg-slate-100 text-slate-700'
                      }`}>
                        #{numeroAtencion}
                      </span>
                      <div>
                        <div className="flex items-center gap-2">
                          <span className="font-bold text-slate-900 text-sm sm:text-base">
                            {atencion.motivo_consulta || 'Control Clínico Obstétrico'}
                          </span>
                          <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[11px] font-semibold bg-emerald-100 text-emerald-800">
                            ✓ {atencion.estado_cita || 'Atendida'}
                          </span>
                        </div>
                        <span className="text-xs text-slate-500 block mt-0.5">
                          {/* Fecha · hora agendada de la cita · hora en que se registró la atención */}
                          📅 {formatearFecha(atencion.fecha_atencion)}
                          {atencion.hora_cita ? ` · Cita ${atencion.hora_cita} hrs` : ''}
                          {formatearHora(atencion.fecha_atencion)
                            ? ` · Registrada ${formatearHora(atencion.fecha_atencion)}`
                            : ''}
                          {' • '}
                          <span className="text-slate-700 font-medium">
                            👨‍⚕️ {atencion.profesional_nombre} ({atencion.profesional_especialidad || 'Matrona'})
                          </span>
                        </span>
                      </div>
                    </div>

                    <div className="flex items-center gap-3">
                      {/* Botón interactivo de despliegue con Chevron */}
                      <button
                        type="button"
                        onClick={(e) => {
                          e.stopPropagation();
                          toggleAtencion(atencion.id_atencion);
                        }}
                        className="inline-flex items-center gap-1.5 text-xs font-semibold px-3 py-1.5 rounded-lg border border-slate-200 bg-white text-slate-700 hover:bg-slate-50 shadow-2xs transition-all"
                      >
                        <span>{isOpen ? 'Ocultar detalle' : 'Ver detalle'}</span>
                        <svg
                          width="14"
                          height="14"
                          viewBox="0 0 24 24"
                          fill="none"
                          stroke="currentColor"
                          strokeWidth="2.5"
                          strokeLinecap="round"
                          strokeLinejoin="round"
                          className={`transition-transform duration-200 ${isOpen ? 'rotate-180' : ''}`}
                        >
                          <polyline points="6 9 12 15 18 9" />
                        </svg>
                      </button>
                    </div>
                  </div>

                  {/* ── DIAGNÓSTICO PRINCIPAL DESTACADO EN VISTA CERRADA ── */}
                  <div className="mt-3 flex items-start gap-2 bg-amber-50/90 border border-amber-200/80 px-3.5 py-2 rounded-xl">
                    <span className="text-[11px] font-bold uppercase tracking-wider text-amber-800 shrink-0 mt-0.5">
                      Diagnóstico Principal:
                    </span>
                    <span className="text-xs sm:text-sm font-semibold text-slate-800 line-clamp-1">
                      {atencion.diagnostico_principal || 'Sin diagnóstico registrado'}
                    </span>
                  </div>
                </div>

                {/* ── VISTA ABIERTA (Detalle completo colapsable) ─────────── */}
                {isOpen && (
                  <div className="px-6 pb-6 pt-2 border-t border-slate-100 space-y-5 animate-fadeIn">
                    {/* Anamnesis y Parámetros Clínicos */}
                    <div>
                      <h4 className="text-xs font-bold text-slate-400 uppercase tracking-wider mb-2">
                        Anamnesis, Evolución y Parámetros Clínicos
                      </h4>
                      <div className="bg-slate-50 p-4 rounded-xl border border-slate-200 text-sm text-slate-700 whitespace-pre-line leading-relaxed font-sans">
                        {atencion.anamnesis_actual || 'Sin detalles de anamnesis.'}
                      </div>
                    </div>

                    {/* Grid con Receta, Exámenes y Derivaciones */}
                    <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                      {/* Receta Médica */}
                      <div className="p-4 rounded-xl border border-slate-200 bg-slate-50/50">
                        <span className="text-xs font-bold text-sky-700 uppercase tracking-wider flex items-center gap-1.5 mb-1.5">
                          💊 Receta / Farmacología
                        </span>
                        <p className="text-xs text-slate-600 whitespace-pre-line leading-relaxed">
                          {atencion.receta_medica || 'No se prescribieron medicamentos.'}
                        </p>
                      </div>

                      {/* Órdenes de Exámenes */}
                      <div className="p-4 rounded-xl border border-slate-200 bg-slate-50/50">
                        <span className="text-xs font-bold text-purple-700 uppercase tracking-wider flex items-center gap-1.5 mb-1.5">
                          🔬 Órdenes de Examen / Labs
                        </span>
                        <p className="text-xs text-slate-600 whitespace-pre-line leading-relaxed">
                          {atencion.ordenes_examen || 'Sin solicitudes de laboratorio.'}
                        </p>
                      </div>

                      {/* Derivaciones */}
                      <div className="p-4 rounded-xl border border-slate-200 bg-slate-50/50">
                        <span className="text-xs font-bold text-rose-700 uppercase tracking-wider flex items-center gap-1.5 mb-1.5">
                          🏥 Derivaciones / Interconsultas
                        </span>
                        <p className="text-xs text-slate-600 whitespace-pre-line leading-relaxed">
                          {atencion.derivaciones || 'Sin derivaciones a centro secundario.'}
                        </p>
                      </div>
                    </div>
                  </div>
                )}
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}

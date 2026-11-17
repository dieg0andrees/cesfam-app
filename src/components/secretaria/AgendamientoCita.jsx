import { useState, useEffect, useRef } from 'react';
import {
  Calendar, Clock, User, Search, CheckCircle,
  AlertCircle, X, ChevronRight, RefreshCw, Stethoscope,
  MapPin, ShieldCheck, CalendarCheck,
} from 'lucide-react';
import { apiClient } from '../../api/axiosConfig';
import { fechaHoyLocal } from '../../utils/dateUtils';

// Horarios de atención habituales para agendamiento rápido
const BLOQUES_HORARIOS = [
  '08:30', '09:00', '09:30', '10:00',
  '10:30', '11:00', '11:30', '12:00',
  '14:00', '14:30', '15:00', '15:30', '16:00', '16:30'
];

export default function AgendamientoCita({
  pacienteInicial = null,
  onCitaAgendada,
  onIrARecepcion,
  onIrAInscripcion,
  onShowToast,
}) {
  // Estado del Paciente Seleccionado
  const [selectedPaciente, setSelectedPaciente] = useState(pacienteInicial);

  // Buscador predictivo de pacientes
  const [busqueda, setBusqueda] = useState('');
  const [pacientesResultados, setPacientesResultados] = useState([]);
  const [buscandoPacientes, setBuscandoPacientes] = useState(false);
  const [dropdownAbierto, setDropdownAbierto] = useState(false);
  const searchContainerRef = useRef(null);

  // Lista de profesionales (Matronas)
  const [profesionales, setProfesionales] = useState([]);
  const [cargandoProfesionales, setCargandoProfesionales] = useState(true);

  // Boxes de atención activos (GET /catalogos/box/, administrados en el portal admin)
  const [boxes, setBoxes] = useState([]);

  // Formulario de Cita
  // Fecha local (no UTC): con toISOString() después de las ~21:00 en Chile ya era "mañana".
  const hoyStr = fechaHoyLocal();
  const [form, setForm] = useState({
    fecha_cita: hoyStr,
    hora_cita: '09:00',
    profesional_id: '',
    tipo_atencion: 'Control Maternal / Prenatal',
    id_box: '', // opcional
  });

  const [errors, setErrors] = useState({});
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [successInfo, setSuccessInfo] = useState(null);

  // Si llega un paciente inicial (ej: recién inscrito desde Tab 2)
  useEffect(() => {
    if (pacienteInicial) {
      const t = setTimeout(() => setSelectedPaciente(pacienteInicial), 0);
      return () => clearTimeout(t);
    }
  }, [pacienteInicial]);

  // Carga de profesionales desde la API
  useEffect(() => {
    let montado = true;
    const cargarProfesionales = async () => {
      try {
        setCargandoProfesionales(true);
        const res = await apiClient.get('/profesionales/');
        const data = res.data || [];
        if (montado) {
          setProfesionales(data);
          // Si hay profesionales, pre-seleccionar el primero
          if (data.length > 0) {
            setForm(prev => (prev.profesional_id ? prev : { ...prev, profesional_id: String(data[0].id_profesional) }));
          }
        }
      } catch (err) {
        console.error('[AgendamientoCita] Error al cargar profesionales:', err);
        // Fallback en caso de que la tabla esté vacía
        if (montado) {
          const fallback = [
            {
              id_profesional: 1,
              nombres: 'Paloma',
              apellidos: 'Riquelme',
              especialidad: { nombre: 'Matrona' },
            },
            {
              id_profesional: 2,
              nombres: 'Fernanda Valentina',
              apellidos: 'Muñoz Gomez',
              especialidad: { nombre: 'Matrona' },
            },
          ];
          setProfesionales(fallback);
          setForm(prev => (prev.profesional_id ? prev : { ...prev, profesional_id: '1' }));
        }
      } finally {
        if (montado) setCargandoProfesionales(false);
      }
    };

    cargarProfesionales();
    return () => { montado = false; };
  }, []);

  // Carga de boxes activos (el box es opcional: si falla, se agenda sin box)
  useEffect(() => {
    let montado = true;
    apiClient
      .get('/catalogos/box/')
      .then((res) => {
        if (montado) setBoxes(res.data || []);
      })
      .catch((err) => console.error('[AgendamientoCita] Error al cargar boxes:', err));
    return () => { montado = false; };
  }, []);

  // Cierre de dropdown predictivo al hacer clic fuera
  useEffect(() => {
    const handleClickAfuera = (e) => {
      if (searchContainerRef.current && !searchContainerRef.current.contains(e.target)) {
        setDropdownAbierto(false);
      }
    };
    document.addEventListener('mousedown', handleClickAfuera);
    return () => document.removeEventListener('mousedown', handleClickAfuera);
  }, []);

  // Búsqueda predictiva con Debounce (GET /pacientes/buscar o GET /pacientes/)
  useEffect(() => {
    if (selectedPaciente) return;

    const termino = busqueda.trim();
    if (!termino) return;

    const timer = setTimeout(async () => {
      try {
        setBuscandoPacientes(true);
        // Intentar primero búsqueda optimizada /pacientes/buscar?q=...
        let data = [];
        try {
          const res = await apiClient.get(`/pacientes/buscar?q=${encodeURIComponent(termino)}`);
          data = res.data || [];
        } catch {
          // Fallback a listado general filtrado en cliente
          const res = await apiClient.get('/pacientes/');
          const todos = res.data || [];
          const q = termino.toLowerCase();
          data = todos.filter(p =>
            (p.rut && p.rut.toLowerCase().includes(q)) ||
            (p.nombres && p.nombres.toLowerCase().includes(q)) ||
            (p.apellidos && p.apellidos.toLowerCase().includes(q))
          );
        }

        setPacientesResultados(data);
        setDropdownAbierto(true);
      } catch (err) {
        console.error('[AgendamientoCita] Error en búsqueda de pacientes:', err);
      } finally {
        setBuscandoPacientes(false);
      }
    }, 280);

    return () => clearTimeout(timer);
  }, [busqueda, selectedPaciente]);

  // Selección de un paciente de la lista predictiva
  const handleSeleccionarPaciente = (paciente) => {
    setSelectedPaciente(paciente);
    setBusqueda('');
    setPacientesResultados([]);
    setDropdownAbierto(false);
    if (errors.paciente) {
      setErrors(prev => ({ ...prev, paciente: null }));
    }
  };

  const handleDeseleccionarPaciente = () => {
    setSelectedPaciente(null);
    setBusqueda('');
  };

  // Manejo de inputs del formulario
  const handleInputChange = (e) => {
    const { name, value } = e.target;
    setForm(prev => ({ ...prev, [name]: value }));
    if (errors[name]) {
      setErrors(prev => ({ ...prev, [name]: null }));
    }
  };

  // Envío del agendamiento a POST /citas/
  const handleSubmit = async (e) => {
    e.preventDefault();
    setSuccessInfo(null);

    // Validaciones
    const nuevosErrores = {};
    if (!selectedPaciente || !selectedPaciente.id_paciente) {
      nuevosErrores.paciente = 'Debe seleccionar a un paciente para agendar la cita.';
    }
    if (!form.profesional_id) {
      nuevosErrores.profesional_id = 'Debe seleccionar a una Matrona / Profesional.';
    }
    if (!form.fecha_cita) {
      nuevosErrores.fecha_cita = 'Debe indicar la fecha de la cita.';
    }
    if (!form.hora_cita) {
      nuevosErrores.hora_cita = 'Debe indicar la hora de la cita.';
    }

    if (Object.keys(nuevosErrores).length > 0) {
      setErrors(nuevosErrores);
      onShowToast?.('Complete todos los campos requeridos para agendar.', 'warning');
      return;
    }

    setIsSubmitting(true);

    try {
      const payload = {
        paciente_id: Number(selectedPaciente.id_paciente),
        profesional_id: Number(form.profesional_id),
        fecha_cita: form.fecha_cita,
        hora_cita: form.hora_cita,
        id_estado_cita: 1, // Agendada (default obligatorio en flujo clínico)
        id_box: form.id_box ? Number(form.id_box) : null, // opcional; el backend valida que esté libre
      };

      const res = await apiClient.post('/citas/', payload);
      const citaCreada = res.data;

      // Profesional asignado para el mensaje
      const profAsignado = profesionales.find(
        p => String(p.id_profesional) === String(form.profesional_id)
      );
      const profNombre = profAsignado
        ? `${profAsignado.nombres} ${profAsignado.apellidos}`
        : 'Profesional asignado';

      const boxNombre = citaCreada?.box ? `${citaCreada.box.nombre} (${citaCreada.box.codigo})` : null;

      const mensaje = `Cita agendada para ${selectedPaciente.nombres} ${selectedPaciente.apellidos} el ${form.fecha_cita} a las ${form.hora_cita} hrs con ${profNombre}${boxNombre ? ` en ${boxNombre}` : ''}.`;
      onShowToast?.(mensaje, 'success');

      // Guardar detalle para la tarjeta de confirmación
      setSuccessInfo({
        paciente: selectedPaciente,
        fecha: form.fecha_cita,
        hora: form.hora_cita,
        profesionalNombre: profNombre,
        boxNombre,
      });

      // Notificar al componente contenedor
      onCitaAgendada?.(citaCreada);

      // Limpiar paciente y formulario (el box se limpia para no repetirlo en la próxima cita)
      setSelectedPaciente(null);
      setBusqueda('');
      setForm(prev => ({
        ...prev,
        hora_cita: '09:00',
        id_box: '',
      }));
      setErrors({});
    } catch (err) {
      console.error('[AgendamientoCita] Error al agendar cita:', err);
      const errorMsg =
        err.response?.data?.detail ||
        (typeof err.response?.data === 'string' ? err.response.data : null) ||
        'Error al conectar con el servidor para agendar la cita.';

      onShowToast?.(`Error al agendar: ${errorMsg}`, 'error');
      setErrors(prev => ({ ...prev, api: errorMsg }));
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <div className="space-y-8">

      {/* Encabezado limpio de agendamiento */}
      <div className="pb-5 border-b border-slate-100">
        <h2 className="text-xl font-bold text-slate-900 tracking-tight">
          Agendamiento Clínico
        </h2>
        <p className="text-slate-500 text-sm mt-1">
          Asignación de citas para consultas médicas, controles materno-infantiles y atención en box.
        </p>
      </div>

      {/* Tarjeta de Confirmación de Cita Exitosa */}
      {successInfo && (
        <div className="bg-emerald-50 border-2 border-emerald-200 rounded-xl p-6 md:p-8 shadow-sm animate-fade-in">
          <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
            <div className="flex items-start gap-3">
              <div className="p-2 rounded-xl bg-emerald-500 text-white flex-shrink-0 mt-0.5">
                <CheckCircle className="w-5 h-5 flex-shrink-0" />
              </div>
              <div>
                <h3 className="text-emerald-900 font-bold text-base">
                  ¡Cita agendada exitosamente en el sistema!
                </h3>
                <p className="text-emerald-700 text-sm mt-1">
                  Paciente: <strong>{successInfo.paciente.nombres} {successInfo.paciente.apellidos}</strong> (RUT: {successInfo.paciente.rut})
                </p>
                <p className="text-emerald-600 text-xs mt-0.5 font-medium">
                  Fecha: <strong>{successInfo.fecha}</strong> | Hora: <strong>{successInfo.hora} hrs</strong> | Con: <strong>{successInfo.profesionalNombre}</strong>
                  {successInfo.boxNombre && <> | Box: <strong>{successInfo.boxNombre}</strong></>}
                </p>
              </div>
            </div>

            <div className="flex items-center gap-3 flex-wrap">
              <button
                type="button"
                onClick={() => setSuccessInfo(null)}
                className="px-4 py-2.5 text-xs font-semibold text-emerald-800 bg-emerald-100 hover:bg-emerald-200 rounded-lg transition-colors"
              >
                Agendar otra cita
              </button>
              {onIrARecepcion && (
                <button
                  type="button"
                  onClick={onIrARecepcion}
                  className="flex items-center gap-2 px-4 py-2.5 text-xs font-bold text-white bg-emerald-600 hover:bg-emerald-700 active:bg-emerald-800 rounded-lg shadow-sm transition-all"
                >
                  <span>Ver en Agenda de Recepción</span>
                  <ChevronRight className="w-4 h-4 flex-shrink-0" />
                </button>
              )}
            </div>
          </div>
        </div>
      )}

      {/* Formulario Principal de Agendamiento */}
      <form onSubmit={handleSubmit} className="space-y-8">

        {/* ══════════════════════════════════════════════════════
            PASO 1 (UX CRUCIAL): BÚSQUEDA Y SELECCIÓN DE PACIENTE
        ══════════════════════════════════════════════════════ */}
        <div>
          <div className="flex items-center justify-between gap-3 mb-6 pb-2.5 border-b border-slate-100">
            <div className="flex items-center gap-2.5">
              <User className="w-5 h-5 text-[#00a0df] flex-shrink-0" />
              <h3 className="text-sm font-bold text-slate-800 uppercase tracking-wider">
                1. Selección de la Paciente <span className="text-rose-500">*</span>
              </h3>
            </div>

            {selectedPaciente && (
              <span className="text-xs font-semibold text-emerald-600 bg-emerald-50 px-3 py-1 rounded-full border border-emerald-200 flex items-center gap-1.5 flex-shrink-0">
                <CheckCircle className="w-3.5 h-3.5 text-emerald-500 flex-shrink-0" /> Paciente seleccionada
              </span>
            )}
          </div>

          {!selectedPaciente ? (
            /* Buscador predictivo interactivo */
            <div ref={searchContainerRef}>
              <label htmlFor="busqueda-paciente" className="block text-xs font-bold text-slate-700 uppercase tracking-wider mb-2">
                Buscar Paciente por RUT, Nombre o Apellido
              </label>

              <div className="relative flex items-center">
                <Search className="absolute left-4 w-5 h-5 text-slate-400 pointer-events-none" />
                <input
                  id="busqueda-paciente"
                  type="text"
                  value={busqueda}
                  onChange={(e) => {
                    const val = e.target.value;
                    setBusqueda(val);
                    if (!val.trim()) {
                      setPacientesResultados([]);
                      setDropdownAbierto(false);
                    } else {
                      setDropdownAbierto(true);
                    }
                  }}
                  onFocus={() => {
                    if (pacientesResultados.length > 0) setDropdownAbierto(true);
                  }}
                  placeholder="Ej: 22.456 o Carla o Barrera..."
                  className={`w-full pl-12 pr-10 py-3 bg-slate-50 border rounded-xl text-sm focus:bg-white focus:ring-2 focus:ring-[#00a0df] outline-none transition-all ${
                    errors.paciente
                      ? 'border-rose-400 text-rose-900 bg-rose-50/30'
                      : 'border-slate-200 text-slate-800'
                  }`}
                />
                {buscandoPacientes && (
                  <RefreshCw className="w-5 h-5 absolute right-4 text-[#00a0df] animate-spin flex-shrink-0" />
                )}
                {busqueda && !buscandoPacientes && (
                  <button
                    type="button"
                    onClick={() => { setBusqueda(''); setPacientesResultados([]); }}
                    className="absolute right-4 text-slate-400 hover:text-slate-600 p-1"
                  >
                    <X className="w-4 h-4 flex-shrink-0" />
                  </button>
                )}
              </div>

              {errors.paciente && (
                <p className="mt-2 text-xs text-rose-600 font-semibold flex items-center gap-1.5">
                  <AlertCircle className="w-4 h-4 text-rose-500 flex-shrink-0" /> {errors.paciente}
                </p>
              )}

              {/* Menú predictivo desplegable */}
              {dropdownAbierto && busqueda.trim().length > 0 && (
                <div className="absolute z-50 left-0 right-0 mt-2 bg-white rounded-xl shadow-2xl border border-slate-200 overflow-hidden max-h-80 overflow-y-auto divide-y divide-slate-100">
                  {buscandoPacientes ? (
                    <div className="p-6 text-center text-slate-500 text-sm">
                      <RefreshCw className="w-5 h-5 animate-spin mx-auto text-sky-600 mb-2" />
                      Buscando en la base de datos del CESFAM...
                    </div>
                  ) : pacientesResultados.length > 0 ? (
                    pacientesResultados.map(pac => (
                      <div
                        key={pac.id_paciente}
                        onClick={() => handleSeleccionarPaciente(pac)}
                        className="p-4 hover:bg-sky-50/70 cursor-pointer transition-colors flex items-center justify-between gap-3"
                      >
                        <div className="flex items-center gap-3">
                          <div className="w-10 h-10 rounded-full bg-sky-100 text-sky-700 font-bold text-sm flex items-center justify-center flex-shrink-0">
                            {pac.nombres ? pac.nombres.charAt(0) : 'P'}
                            {pac.apellidos ? pac.apellidos.charAt(0) : ''}
                          </div>
                          <div>
                            <p className="font-bold text-slate-800 text-sm">
                              {pac.nombres} {pac.apellidos}
                            </p>
                            <p className="text-xs text-slate-500 font-mono mt-0.5">
                              RUT: {pac.rut}
                            </p>
                          </div>
                        </div>

                        <div className="flex items-center gap-2">
                          {pac.sector && (
                            <span className="hidden sm:inline-block text-[11px] font-medium px-2 py-0.5 rounded-full bg-slate-100 text-slate-600">
                              {pac.sector.nombre || `Sector ${pac.id_sector}`}
                            </span>
                          )}
                          {pac.prevision && (
                            <span className="text-[11px] font-bold px-2 py-0.5 rounded-full bg-blue-50 text-blue-700">
                              {pac.prevision.nombre}
                            </span>
                          )}
                          <div className="text-xs font-semibold text-sky-600 pl-2">
                            Seleccionar
                          </div>
                        </div>
                      </div>
                    ))
                  ) : (
                    <div className="p-6 text-center">
                      <AlertCircle className="w-7 h-7 mx-auto text-amber-500 mb-2 flex-shrink-0" />
                      <p className="text-slate-700 font-semibold text-sm">
                        No se encontró ningún paciente con el término &ldquo;{busqueda}&rdquo;
                      </p>
                      <p className="text-slate-400 text-xs mt-1">
                        ¿Es una paciente nueva que no está registrada en el CESFAM?
                      </p>
                      {onIrAInscripcion && (
                        <button
                          type="button"
                          onClick={onIrAInscripcion}
                          className="mt-3 inline-flex items-center gap-1.5 px-4 py-2 bg-sky-50 text-sky-600 font-bold text-xs rounded-lg hover:bg-sky-100 transition-colors"
                        >
                          <span>Inscribir Paciente en Tab 2</span>
                          <ChevronRight className="w-4 h-4 flex-shrink-0" />
                        </button>
                      )}
                    </div>
                  )}
                </div>
              )}
            </div>
          ) : (
            /* Tarjeta de Paciente Seleccionado */
            <div className="bg-sky-50/60 border-2 border-sky-200 rounded-xl p-5 sm:p-6 transition-all">
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                <div className="flex items-start gap-4">
                  <div className="w-12 h-12 rounded-xl bg-sky-600 text-white font-bold text-base flex items-center justify-center flex-shrink-0 shadow-sm">
                    {selectedPaciente.nombres ? selectedPaciente.nombres.charAt(0) : 'P'}
                    {selectedPaciente.apellidos ? selectedPaciente.apellidos.charAt(0) : ''}
                  </div>
                  <div>
                    <div className="flex items-center gap-2 flex-wrap">
                      <h4 className="text-base font-bold text-slate-800">
                        {selectedPaciente.nombres} {selectedPaciente.apellidos}
                      </h4>
                      <span className="text-xs font-mono font-bold bg-white text-slate-700 px-2.5 py-0.5 rounded-lg border border-slate-200">
                        {selectedPaciente.rut}
                      </span>
                    </div>

                    <div className="flex items-center gap-3 mt-2 text-xs text-slate-600 flex-wrap">
                      {selectedPaciente.fecha_nacimiento && (
                        <span className="flex items-center gap-1">
                          <Calendar className="w-3.5 h-3.5 text-slate-400 flex-shrink-0" />
                          Nacimiento: {selectedPaciente.fecha_nacimiento}
                        </span>
                      )}
                      {(selectedPaciente.sector?.nombre || selectedPaciente.id_sector) && (
                        <span className="flex items-center gap-1">
                          <MapPin className="w-3.5 h-3.5 text-slate-400 flex-shrink-0" />
                          {selectedPaciente.sector?.nombre || `Sector ${selectedPaciente.id_sector}`}
                        </span>
                      )}
                      {(selectedPaciente.prevision?.nombre || selectedPaciente.id_prevision) && (
                        <span className="font-bold text-blue-700 bg-blue-100/60 px-2 py-0.5 rounded">
                          {selectedPaciente.prevision?.nombre || 'FONASA'}
                        </span>
                      )}
                    </div>
                  </div>
                </div>

                <button
                  type="button"
                  onClick={handleDeseleccionarPaciente}
                  className="flex items-center gap-1.5 self-start sm:self-center px-4 py-2 text-xs font-semibold text-rose-600 bg-white hover:bg-rose-50 border border-rose-200 rounded-xl transition-colors shadow-sm"
                >
                  <X className="w-4 h-4 flex-shrink-0" />
                  <span>Cambiar paciente</span>
                </button>
              </div>
            </div>
          )}
        </div>

        {/* ══════════════════════════════════════════════════════
            PASO 2: PROFESIONAL RESPONSABLE (MATRONA)
        ══════════════════════════════════════════════════════ */}
        <div>
          <div className="flex items-center gap-3 mb-6 pb-3 border-b border-slate-100">
            <Stethoscope className="w-6 h-6 text-sky-600 flex-shrink-0" />
            <h3 className="text-base font-bold text-slate-800">
              2. Profesional Responsable (Matrona) <span className="text-rose-500">*</span>
            </h3>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            <div>
              <label htmlFor="profesional_id" className="block text-xs font-bold text-slate-700 uppercase tracking-wider mb-2">
                Seleccionar Matrona
              </label>
              <div className="relative flex items-center">
                <Stethoscope className="absolute left-4 w-5 h-5 text-slate-400 pointer-events-none flex-shrink-0" />
                <select
                  id="profesional_id"
                  name="profesional_id"
                  value={form.profesional_id}
                  onChange={handleInputChange}
                  disabled={cargandoProfesionales}
                  className={`w-full pl-12 pr-8 py-3 bg-slate-50 border rounded-xl text-sm font-medium text-slate-800 transition-all focus:bg-white focus:outline-none focus:ring-2 cursor-pointer ${
                    errors.profesional_id
                      ? 'border-rose-400 focus:ring-rose-400'
                      : 'border-slate-200 focus:ring-[#00a0df] focus:border-[#00a0df]'
                  }`}
                >
                  <option value="">Seleccione a la profesional...</option>
                  {profesionales.map(prof => (
                    <option key={prof.id_profesional} value={prof.id_profesional}>
                      Mat. {prof.nombres} {prof.apellidos} {prof.especialidad?.nombre ? `(${prof.especialidad.nombre})` : ''}
                    </option>
                  ))}
                </select>
              </div>
              {errors.profesional_id && (
                <p className="mt-2 text-xs text-rose-600 font-medium flex items-center gap-1.5">
                  <AlertCircle className="w-4 h-4 text-rose-500 flex-shrink-0" /> {errors.profesional_id}
                </p>
              )}
            </div>

            {/* Tipo de Atención Clínica */}
            <div>
              <label htmlFor="tipo_atencion" className="block text-xs font-bold text-slate-700 uppercase tracking-wider mb-2">
                Motivo / Programa de Atención
              </label>
              <div className="relative flex items-center">
                <CalendarCheck className="absolute left-4 w-5 h-5 text-slate-400 pointer-events-none flex-shrink-0" />
                <select
                  id="tipo_atencion"
                  name="tipo_atencion"
                  value={form.tipo_atencion}
                  onChange={handleInputChange}
                  className="w-full pl-12 pr-8 py-3 bg-slate-50 border border-slate-200 rounded-xl text-sm font-medium text-slate-800 transition-all focus:bg-white focus:outline-none focus:ring-2 focus:ring-[#00a0df] focus:border-[#00a0df] cursor-pointer"
                >
                  <option value="Control Maternal / Prenatal">Control Maternal / Prenatal</option>
                  <option value="Control Ginecológico Preventivo">Control Ginecológico Preventivo</option>
                  <option value="Planificación Familiar">Planificación Familiar</option>
                  <option value="Toma de PAP / Examen Preventivo">Toma de PAP / Examen Preventivo</option>
                  <option value="Revisión de Exámenes Clínicos">Revisión de Exámenes Clínicos</option>
                  <option value="Consulta de Urgencia Materna">Consulta de Urgencia Materna</option>
                </select>
              </div>
            </div>
          </div>
        </div>

        {/* ══════════════════════════════════════════════════════
            PASO 3: FECHA Y HORA DE LA CITA
        ══════════════════════════════════════════════════════ */}
        <div>
          <div className="flex items-center gap-3 mb-6 pb-3 border-b border-slate-100">
            <Clock className="w-6 h-6 text-sky-600 flex-shrink-0" />
            <h3 className="text-base font-bold text-slate-800">
              3. Fecha y Hora de la Atención <span className="text-rose-500">*</span>
            </h3>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">

            {/* Fecha */}
            <div>
              <label htmlFor="fecha_cita" className="block text-xs font-bold text-slate-700 uppercase tracking-wider mb-2">
                Fecha de la Cita <span className="text-rose-500">*</span>
              </label>
              <div className="relative flex items-center">
                <Calendar className="absolute left-4 w-5 h-5 text-slate-400 pointer-events-none flex-shrink-0" />
                <input
                  id="fecha_cita"
                  type="date"
                  name="fecha_cita"
                  min={hoyStr}
                  value={form.fecha_cita}
                  onChange={handleInputChange}
                  className={`w-full pl-12 pr-4 py-3 bg-slate-50 border rounded-xl text-sm font-medium text-slate-800 transition-all focus:bg-white focus:outline-none focus:ring-2 ${
                    errors.fecha_cita
                      ? 'border-rose-400 focus:ring-rose-400'
                      : 'border-slate-200 focus:ring-[#00a0df] focus:border-[#00a0df]'
                  }`}
                />
              </div>
              {errors.fecha_cita && (
                <p className="mt-2 text-xs text-rose-600 font-medium flex items-center gap-1.5">
                  <AlertCircle className="w-4 h-4 text-rose-500 flex-shrink-0" /> {errors.fecha_cita}
                </p>
              )}
            </div>

            {/* Hora Input */}
            <div>
              <label htmlFor="hora_cita" className="block text-xs font-bold text-slate-700 uppercase tracking-wider mb-2">
                Hora de la Cita (HH:MM) <span className="text-rose-500">*</span>
              </label>
              <div className="relative flex items-center">
                <Clock className="absolute left-4 w-5 h-5 text-slate-400 pointer-events-none flex-shrink-0" />
                <input
                  id="hora_cita"
                  type="time"
                  name="hora_cita"
                  value={form.hora_cita}
                  onChange={handleInputChange}
                  className={`w-full pl-12 pr-4 py-3 bg-slate-50 border rounded-xl text-sm font-medium text-slate-800 transition-all focus:bg-white focus:outline-none focus:ring-2 ${
                    errors.hora_cita
                      ? 'border-rose-400 focus:ring-rose-400'
                      : 'border-slate-200 focus:ring-[#00a0df] focus:border-[#00a0df]'
                  }`}
                />
              </div>
              {errors.hora_cita && (
                <p className="mt-2 text-xs text-rose-600 font-medium flex items-center gap-1.5">
                  <AlertCircle className="w-4 h-4 text-rose-500 flex-shrink-0" /> {errors.hora_cita}
                </p>
              )}
            </div>

            {/* Bloques de horarios rápidos (15/30 mins) */}
            <div className="md:col-span-2">
              <label className="block text-xs font-semibold text-slate-500 mb-2.5">
                Selección Rápida de Bloques Horarios Disponibles:
              </label>
              <div className="flex flex-wrap gap-2.5">
                {BLOQUES_HORARIOS.map(bloque => {
                  const activo = form.hora_cita === bloque;
                  return (
                    <button
                      key={bloque}
                      type="button"
                      onClick={() => setForm(prev => ({ ...prev, hora_cita: bloque }))}
                      className={`px-3.5 py-2 rounded-xl text-xs font-bold transition-all ${
                        activo
                          ? 'bg-sky-600 text-white shadow-sm ring-2 ring-sky-600/30'
                          : 'bg-slate-100 hover:bg-slate-200 text-slate-700'
                      }`}
                    >
                      {bloque}
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Box de atención (opcional): el backend rechaza un box ya ocupado a esa fecha y hora */}
            <div className="md:col-span-2">
              <label htmlFor="id_box" className="block text-xs font-bold text-slate-700 uppercase tracking-wider mb-2">
                Box de Atención (opcional)
              </label>
              <div className="relative flex items-center">
                <MapPin className="absolute left-4 w-5 h-5 text-slate-400 pointer-events-none flex-shrink-0" />
                <select
                  id="id_box"
                  name="id_box"
                  value={form.id_box}
                  onChange={handleInputChange}
                  className="w-full pl-12 pr-8 py-3 bg-slate-50 border border-slate-200 rounded-xl text-sm font-medium text-slate-800 transition-all focus:bg-white focus:outline-none focus:ring-2 focus:ring-[#00a0df] focus:border-[#00a0df] cursor-pointer"
                >
                  <option value="">Sin box asignado</option>
                  {boxes.map(box => (
                    <option key={box.id_box} value={box.id_box}>
                      {box.codigo} · {box.nombre} — {box.ubicacion}
                    </option>
                  ))}
                </select>
              </div>
              <p className="mt-2 text-xs text-slate-500">
                Si el box ya tiene una cita a esa hora, el sistema avisará al agendar.
              </p>
            </div>

          </div>
        </div>

        {/* ══════════════════════════════════════════════════════
            ACCIONES Y SUBMIT
        ══════════════════════════════════════════════════════ */}
        <div className="flex flex-col sm:flex-row items-center justify-between gap-4 pt-6 border-t border-slate-100">
          <div className="flex items-center gap-2 text-xs text-slate-500 order-2 sm:order-1">
            <ShieldCheck className="w-4 h-4 text-sky-600 flex-shrink-0" />
            <span>La cita se creará automáticamente con <strong>Estado: Agendada</strong></span>
          </div>

          <div className="flex items-center gap-3 w-full sm:w-auto order-1 sm:order-2">
            <button
              type="button"
              onClick={() => {
                setSelectedPaciente(null);
                setBusqueda('');
                setForm(prev => ({ ...prev, hora_cita: '09:00' }));
                setErrors({});
              }}
              disabled={isSubmitting}
              className="flex-1 sm:flex-none px-6 py-3 text-sm font-semibold text-slate-600 bg-slate-100 hover:bg-slate-200 rounded-xl transition-colors disabled:opacity-50"
            >
              Restablecer
            </button>

            <button
              type="submit"
              disabled={isSubmitting}
              className="flex-1 sm:flex-none flex items-center justify-center gap-2.5 px-7 py-3 text-sm font-bold text-white bg-sky-600 hover:bg-sky-700 active:bg-sky-800 rounded-xl shadow-sm transition-all disabled:opacity-50"
            >
              {isSubmitting ? (
                <>
                  <RefreshCw className="w-5 h-5 animate-spin flex-shrink-0" />
                  <span>Agendando...</span>
                </>
              ) : (
                <>
                  <CalendarCheck className="w-5 h-5 flex-shrink-0" />
                  <span>Confirmar y Agendar Cita</span>
                </>
              )}
            </button>
          </div>
        </div>

      </form>
    </div>
  );
}

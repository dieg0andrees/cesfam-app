import { useState, useEffect, useCallback, useMemo, useRef } from 'react';
import {
  Calendar, Clock, User, Search, CheckCircle,
  AlertCircle, X, ChevronRight, RefreshCw, Stethoscope,
  MapPin, ShieldCheck, CalendarCheck,
} from 'lucide-react';
import { apiClient } from '../../api/axiosConfig';
import { formatearFechaLocal } from '../../utils/dateUtils';
import { useCesfam } from '../../context/CesfamContext';

// Respaldo de horario mientras cargan los parámetros del CESFAM (/catalogos/cesfam/).
const HORARIO_DEFECTO = {
  hora_inicio: '08:00',
  hora_termino: '17:00',
  duracion_cita_minutos: 30,
};

const aMinutos = (hhmm) => {
  if (!hhmm || typeof hhmm !== 'string') return null;
  const [h, m] = hhmm.split(':').map(Number);
  if (!Number.isInteger(h) || !Number.isInteger(m)) return null;
  return h * 60 + m;
};

const formatearMinutos = (total) =>
  `${String(Math.floor(total / 60)).padStart(2, '0')}:${String(total % 60).padStart(2, '0')}`;

const generarBloquesHorarios = (inicioStr, terminoStr, duracion) => {
  const inicio = aMinutos(inicioStr);
  const termino = aMinutos(terminoStr);
  const paso = Number(duracion);
  if (inicio === null || termino === null || !Number.isFinite(paso) || paso <= 0 || inicio >= termino) {
    return [];
  }
  const bloques = [];
  for (let t = inicio; t + paso <= termino; t += paso) {
    bloques.push(formatearMinutos(t));
  }
  return bloques;
};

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

  // Disponibilidad real de la matrona seleccionada en la fecha elegida (GET /citas/disponibilidad)
  const [disponibilidad, setDisponibilidad] = useState({
    horas_ocupadas: [],
    boxes_ocupados: {},
    hora_inicio: null,
    hora_termino: null,
    duracion_cita_minutos: null,
  });
  const [cargandoDisponibilidad, setCargandoDisponibilidad] = useState(false);

  // Horario y duración por defecto desde Parámetros del CESFAM (/catalogos/cesfam/)
  const { parametros, recargarParametros } = useCesfam();
  const horario = {
    hora_inicio: disponibilidad.hora_inicio || parametros?.hora_inicio || HORARIO_DEFECTO.hora_inicio,
    hora_termino: disponibilidad.hora_termino || parametros?.hora_termino || HORARIO_DEFECTO.hora_termino,
    duracion_cita_minutos:
      disponibilidad.duracion_cita_minutos || parametros?.duracion_cita_minutos || HORARIO_DEFECTO.duracion_cita_minutos,
  };
  const bloquesHorarios = useMemo(
    () => generarBloquesHorarios(horario.hora_inicio, horario.hora_termino, horario.duracion_cita_minutos),
    [horario.hora_inicio, horario.hora_termino, horario.duracion_cita_minutos]
  );

  // Reloj actual (actualizado cada 30s) para deshabilitar bloques anteriores a la hora actual.
  const [ahora, setAhora] = useState(() => new Date());

  // Formulario de Cita
  // Fecha local (no UTC): con toISOString() después de las ~21:00 en Chile ya era "mañana".
  const hoyStr = formatearFechaLocal(ahora);
  const [form, setForm] = useState(() => ({
    fecha_cita: formatearFechaLocal(new Date()),
    hora_cita: '',
    profesional_id: '',
    tipo_atencion: 'Control Maternal / Prenatal',
    id_box: '', // opcional
  }));

  const actualizarHora = useCallback(() => {
    const nuevaHora = new Date();
    setAhora(nuevaHora);
    setForm((prev) => {
      if (!prev.hora_cita || !prev.fecha_cita) return prev;
      const hoyActual = formatearFechaLocal(nuevaHora);
      const minsBloque = aMinutos(prev.hora_cita);
      const minsActual = nuevaHora.getHours() * 60 + nuevaHora.getMinutes();
      const yaPaso =
        prev.fecha_cita < hoyActual ||
        (prev.fecha_cita === hoyActual && minsBloque !== null && minsBloque < minsActual);
      return yaPaso ? { ...prev, hora_cita: '', id_box: '' } : prev;
    });
  }, []);

  useEffect(() => {
    const intervalo = setInterval(actualizarHora, 30000);
    const alVolver = () => {
      if (document.visibilityState === 'visible') actualizarHora();
    };
    document.addEventListener('visibilitychange', alVolver);
    return () => {
      clearInterval(intervalo);
      document.removeEventListener('visibilitychange', alVolver);
    };
  }, [actualizarHora]);

  const esFechaPasada = Boolean(form.fecha_cita && form.fecha_cita < hoyStr);
  const esHoy = form.fecha_cita === hoyStr;
  const ahoraMinutos = ahora.getHours() * 60 + ahora.getMinutes();

  const esBloquePasado = useCallback(
    (bloque) => {
      if (esFechaPasada) return true;
      if (!esHoy) return false;
      const mins = aMinutos(bloque);
      return mins !== null && mins < ahoraMinutos;
    },
    [esFechaPasada, esHoy, ahoraMinutos]
  );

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

  // Refresca parámetros del CESFAM al abrir la pestaña para reflejar cambios del admin.
  useEffect(() => {
    recargarParametros();
  }, [recargarParametros]);

  // Consulta disponibilidad de bloques y boxes para la matrona + fecha elegidas.
  const consultaDisponibilidadSeq = useRef(0);
  const cargarDisponibilidad = useCallback(async (fecha, profesionalId) => {
    if (!fecha || !profesionalId) return null;
    const seq = ++consultaDisponibilidadSeq.current;
    setCargandoDisponibilidad(true);
    try {
      const res = await apiClient.get('/citas/disponibilidad', {
        params: { fecha, profesional_id: profesionalId },
      });
      if (seq !== consultaDisponibilidadSeq.current) return null;
      const data = res.data || {};
      const horasOcupadas = data.horas_ocupadas || [];
      const boxesOcupados = data.boxes_ocupados || {};
      setDisponibilidad({
        horas_ocupadas: horasOcupadas,
        boxes_ocupados: boxesOcupados,
        hora_inicio: data.hora_inicio || null,
        hora_termino: data.hora_termino || null,
        duracion_cita_minutos: data.duracion_cita_minutos || null,
      });

      // Si el bloque o box seleccionado acaba de ocuparse, limpiar la selección.
      const ocupadasSet = new Set(horasOcupadas);
      setForm((prev) => {
        const horaSiguiente = prev.hora_cita && ocupadasSet.has(prev.hora_cita) ? '' : prev.hora_cita;
        const boxesEnHora = horaSiguiente ? (boxesOcupados[horaSiguiente] || []) : [];
        const boxSiguiente =
          prev.id_box && boxesEnHora.includes(Number(prev.id_box)) ? '' : prev.id_box;
        if (horaSiguiente === prev.hora_cita && boxSiguiente === prev.id_box) return prev;
        return { ...prev, hora_cita: horaSiguiente, id_box: boxSiguiente };
      });
      return data;
    } catch (err) {
      if (seq === consultaDisponibilidadSeq.current) {
        console.error('[AgendamientoCita] Error al consultar disponibilidad:', err);
      }
      return null;
    } finally {
      if (seq === consultaDisponibilidadSeq.current) {
        setCargandoDisponibilidad(false);
      }
    }
  }, []);

  // Recarga disponibilidad cuando cambia la matrona o la fecha.
  useEffect(() => {
    if (!form.fecha_cita || !form.profesional_id) return;
    const t = setTimeout(() => {
      cargarDisponibilidad(form.fecha_cita, form.profesional_id);
    }, 0);
    return () => clearTimeout(t);
  }, [form.fecha_cita, form.profesional_id, cargarDisponibilidad]);

  // Al volver a la pestaña del navegador, refresca la disponibilidad (multi-secretaria).
  useEffect(() => {
    const alVolver = () => {
      if (document.visibilityState === 'visible' && form.fecha_cita && form.profesional_id) {
        cargarDisponibilidad(form.fecha_cita, form.profesional_id);
      }
    };
    document.addEventListener('visibilitychange', alVolver);
    return () => document.removeEventListener('visibilitychange', alVolver);
  }, [form.fecha_cita, form.profesional_id, cargarDisponibilidad]);

  const horasOcupadasSet = useMemo(
    () => new Set(disponibilidad.horas_ocupadas),
    [disponibilidad.horas_ocupadas]
  );

  const boxesOcupadosEnHora = useMemo(
    () => new Set(form.hora_cita ? (disponibilidad.boxes_ocupados[form.hora_cita] || []) : []),
    [form.hora_cita, disponibilidad.boxes_ocupados]
  );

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
    setForm((prev) => ({
      ...prev,
      [name]: value,
      // Al cambiar de matrona o de fecha, se limpia el bloque elegido hasta consultar la nueva agenda.
      ...((name === 'profesional_id' || name === 'fecha_cita') && { hora_cita: '', id_box: '' }),
    }));
    if (errors[name] || errors.api || ((name === 'profesional_id' || name === 'fecha_cita') && errors.hora_cita)) {
      setErrors((prev) => ({
        ...prev,
        [name]: null,
        api: null,
        ...((name === 'profesional_id' || name === 'fecha_cita') && { hora_cita: null }),
      }));
    }
  };

  const seleccionarBloque = (bloque) => {
    if (horasOcupadasSet.has(bloque) || esBloquePasado(bloque)) return;
    const boxesOcupados = disponibilidad.boxes_ocupados[bloque] || [];
    setForm((prev) => ({
      ...prev,
      hora_cita: bloque,
      id_box: prev.id_box && boxesOcupados.includes(Number(prev.id_box)) ? '' : prev.id_box,
    }));
    if (errors.hora_cita || errors.api) {
      setErrors((prev) => ({ ...prev, hora_cita: null, api: null }));
    }
  };

  // Envío del agendamiento a POST /citas/
  const handleSubmit = async (e) => {
    e.preventDefault();
    setSuccessInfo(null);

    // Validaciones (recalculando con la hora actual exacta al momento de confirmar)
    const ahoraEnvio = new Date();
    setAhora(ahoraEnvio);
    const hoyEnvio = formatearFechaLocal(ahoraEnvio);
    const minsActualEnvio = ahoraEnvio.getHours() * 60 + ahoraEnvio.getMinutes();
    const minsBloqueEnvio = aMinutos(form.hora_cita);
    const bloqueYaPaso =
      Boolean(form.fecha_cita && form.fecha_cita < hoyEnvio) ||
      (form.fecha_cita === hoyEnvio && minsBloqueEnvio !== null && minsBloqueEnvio < minsActualEnvio);

    const nuevosErrores = {};
    if (!selectedPaciente || !selectedPaciente.id_paciente) {
      nuevosErrores.paciente = 'Debe seleccionar a un paciente para agendar la cita.';
    }
    if (!form.profesional_id) {
      nuevosErrores.profesional_id = 'Debe seleccionar a una Matrona / Profesional.';
    }
    if (!form.fecha_cita) {
      nuevosErrores.fecha_cita = 'Debe indicar la fecha de la cita.';
    } else if (form.fecha_cita < hoyEnvio) {
      nuevosErrores.fecha_cita = 'No es posible agendar citas en fechas anteriores a hoy.';
    }
    if (!form.hora_cita) {
      nuevosErrores.hora_cita = 'Debe seleccionar un bloque horario disponible.';
    } else if (horasOcupadasSet.has(form.hora_cita)) {
      nuevosErrores.hora_cita = 'El bloque seleccionado ya se encuentra ocupado. Elija otro horario en verde.';
    } else if (bloqueYaPaso) {
      setForm((prev) => ({ ...prev, hora_cita: '', id_box: '' }));
      nuevosErrores.hora_cita = 'No es posible agendar en un horario anterior a la hora actual. Elija un bloque disponible en verde.';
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

      // Limpiar selección y refrescar disponibilidad para que el bloque recién tomado pase a rojo.
      const fechaAgendada = form.fecha_cita;
      const profAgendado = form.profesional_id;
      setSelectedPaciente(null);
      setBusqueda('');
      setForm(prev => ({
        ...prev,
        hora_cita: '',
        id_box: '',
      }));
      setErrors({});
      cargarDisponibilidad(fechaAgendada, profAgendado);
    } catch (err) {
      console.error('[AgendamientoCita] Error al agendar cita:', err);
      const errorMsg =
        err.response?.data?.detail ||
        (typeof err.response?.data === 'string' ? err.response.data : null) ||
        'Error al conectar con el servidor para agendar la cita.';

      // Ante conflicto o bloque vencido, refrescar bloques y hora actual al instante.
      if (err.response?.status === 409) {
        cargarDisponibilidad(form.fecha_cita, form.profesional_id);
      } else if (err.response?.status === 422) {
        actualizarHora();
      }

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

            {/* Resumen del bloque elegido + botón actualizar disponibilidad */}
            <div>
              <span className="block text-xs font-bold text-slate-700 uppercase tracking-wider mb-2">
                Bloque Horario Seleccionado <span className="text-rose-500">*</span>
              </span>
              <div className="flex items-center justify-between gap-3 px-4 py-2.5 bg-slate-50 border border-slate-200 rounded-xl min-h-[46px]">
                <div className="flex items-center gap-2 text-sm">
                  <Clock className="w-4 h-4 text-sky-600 flex-shrink-0" />
                  {form.hora_cita ? (
                    <span className="font-bold text-sky-700">{form.hora_cita} hrs</span>
                  ) : (
                    <span className="text-slate-400 font-medium">Seleccione un bloque en verde</span>
                  )}
                </div>
                <button
                  type="button"
                  onClick={() => {
                    actualizarHora();
                    cargarDisponibilidad(form.fecha_cita, form.profesional_id);
                  }}
                  disabled={cargandoDisponibilidad || !form.fecha_cita || !form.profesional_id}
                  title="Consultar disponibilidad actualizada"
                  className="inline-flex items-center gap-1.5 px-2.5 py-1 text-xs font-semibold text-slate-600 hover:text-sky-700 bg-white border border-slate-200 hover:border-sky-300 rounded-lg transition-colors disabled:opacity-50"
                >
                  <RefreshCw className={`w-3.5 h-3.5 ${cargandoDisponibilidad ? 'animate-spin' : ''}`} />
                  <span>Actualizar</span>
                </button>
              </div>
            </div>

            {/* Grilla de bloques horarios según disponibilidad real de la matrona */}
            <div className="md:col-span-2">
              {(() => {
                const ocupados = bloquesHorarios.filter((b) => horasOcupadasSet.has(b)).length;
                const pasados = bloquesHorarios.filter((b) => !horasOcupadasSet.has(b) && esBloquePasado(b)).length;
                const disponibles = bloquesHorarios.length - ocupados - pasados;

                return (
                  <>
                    <div className="flex flex-wrap items-center justify-between gap-2 mb-3">
                      <label className="block text-xs font-semibold text-slate-600">
                        Disponibilidad de Bloques ({horario.hora_inicio} a {horario.hora_termino} · cada {horario.duracion_cita_minutos} min)
                        {form.profesional_id && form.fecha_cita && (
                          <span className="ml-2 font-normal text-slate-500">
                            · {disponibles} disponible{disponibles === 1 ? '' : 's'}, {ocupados} ocupado{ocupados === 1 ? '' : 's'}
                            {pasados > 0 && `, ${pasados} pasado${pasados === 1 ? '' : 's'}`}
                          </span>
                        )}
                      </label>
                      <div className="flex items-center gap-3 text-[11px] font-semibold text-slate-600 flex-wrap">
                        <span className="inline-flex items-center gap-1.5">
                          <span className="w-2.5 h-2.5 rounded-full bg-emerald-500 inline-block" /> Disponible
                        </span>
                        <span className="inline-flex items-center gap-1.5">
                          <span className="w-2.5 h-2.5 rounded-full bg-sky-600 inline-block" /> Seleccionado
                        </span>
                        <span className="inline-flex items-center gap-1.5">
                          <span className="w-2.5 h-2.5 rounded-full bg-rose-500 inline-block" /> Ocupado
                        </span>
                        {pasados > 0 && (
                          <span className="inline-flex items-center gap-1.5">
                            <span className="w-2.5 h-2.5 rounded-full bg-slate-300 inline-block" /> Pasado
                          </span>
                        )}
                      </div>
                    </div>

                    {!form.profesional_id || !form.fecha_cita ? (
                      <div className="p-4 rounded-xl bg-slate-50 border border-dashed border-slate-200 text-xs text-slate-500 text-center">
                        Seleccione una matrona y una fecha para ver los bloques horarios disponibles.
                      </div>
                    ) : (
                      <>
                        <div className="flex flex-wrap gap-2.5">
                          {bloquesHorarios.map((bloque) => {
                            const ocupado = horasOcupadasSet.has(bloque);
                            const pasado = !ocupado && esBloquePasado(bloque);
                            const activo = !ocupado && !pasado && form.hora_cita === bloque;
                            return (
                              <button
                                key={bloque}
                                type="button"
                                disabled={ocupado || pasado || cargandoDisponibilidad}
                                onClick={() => seleccionarBloque(bloque)}
                                title={
                                  ocupado
                                    ? 'Horario ya agendado para esta matrona'
                                    : pasado
                                      ? 'Horario anterior a la hora actual'
                                      : `Seleccionar ${bloque} hrs`
                                }
                                className={`px-3.5 py-2 rounded-xl text-xs font-bold transition-all border ${
                                  ocupado
                                    ? 'bg-rose-50 text-rose-600 border-rose-200 line-through cursor-not-allowed opacity-85'
                                    : pasado
                                      ? 'bg-slate-100 text-slate-400 border-slate-200 cursor-not-allowed opacity-75'
                                      : activo
                                        ? 'bg-sky-600 text-white border-sky-700 shadow-sm ring-2 ring-sky-600/30'
                                        : 'bg-emerald-50 hover:bg-emerald-100 text-emerald-800 border-emerald-300 cursor-pointer'
                                }`}
                              >
                                {bloque}
                              </button>
                            );
                          })}
                        </div>

                        {!cargandoDisponibilidad && bloquesHorarios.length > 0 && disponibles === 0 && (
                          <p className="mt-3 text-xs text-amber-700 bg-amber-50 border border-amber-200 rounded-xl px-3.5 py-2.5 font-medium">
                            {esHoy && pasados > 0
                              ? 'No quedan bloques horarios disponibles para el resto del día de hoy. Pruebe otra fecha u otra profesional.'
                              : 'Esta matrona no tiene bloques disponibles para la fecha seleccionada. Pruebe otra fecha u otra profesional.'}
                          </p>
                        )}
                      </>
                    )}

                    {errors.hora_cita && (
                      <p className="mt-2.5 text-xs text-rose-600 font-medium flex items-center gap-1.5">
                        <AlertCircle className="w-4 h-4 text-rose-500 flex-shrink-0" /> {errors.hora_cita}
                      </p>
                    )}
                  </>
                );
              })()}
            </div>

            {/* Box de atención (opcional): marca ocupados en el bloque elegido y el backend lo revalida */}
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
                  {boxes.map((box) => {
                    const boxOcupado = boxesOcupadosEnHora.has(box.id_box);
                    return (
                      <option key={box.id_box} value={box.id_box} disabled={boxOcupado}>
                        {box.codigo} · {box.nombre} — {box.ubicacion}
                        {boxOcupado ? ` (Ocupado a las ${form.hora_cita})` : ''}
                      </option>
                    );
                  })}
                </select>
              </div>
              <p className="mt-2 text-xs text-slate-500">
                {form.hora_cita && boxesOcupadosEnHora.size > 0
                  ? `${boxesOcupadosEnHora.size} box(es) ya ocupado(s) a las ${form.hora_cita} hrs (deshabilitados en la lista).`
                  : 'Los boxes ya tomados a la hora elegida se deshabilitan automáticamente.'}
              </p>
            </div>

          </div>
        </div>

        {errors.api && (
          <div className="flex items-start gap-2.5 p-4 rounded-xl bg-rose-50 border border-rose-200 text-rose-700 text-xs font-medium" role="alert">
            <AlertCircle className="w-4 h-4 text-rose-500 flex-shrink-0 mt-0.5" />
            <span>{errors.api}</span>
          </div>
        )}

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
                setForm(prev => ({ ...prev, hora_cita: '', id_box: '' }));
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

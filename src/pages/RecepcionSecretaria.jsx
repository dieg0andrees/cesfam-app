import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  Search, UserPlus, Clock, MapPin, User,
  CheckCircle, XCircle, AlertCircle, X,
  ArrowLeft, Trash2,
} from 'lucide-react';
import { apiClient } from '../api/axiosConfig';

// ─────────────────────────────────────────────────────────────
// CONSTANTES
// ─────────────────────────────────────────────────────────────

// Reloj real del sistema (hora local en formato HH:MM)
const HORA_ACTUAL = new Date().toLocaleTimeString('es-CL', { hour: '2-digit', minute: '2-digit', hour12: false });

// IDs de estado_cita según la tabla de catálogo en la BD real:
// 1: Agendada, 2: Recepcionada/En Sala, 3: En consulta, 4: Atendida, 5: No asiste, 6: Anulada
const ESTADO_ID = {
  AGENDADA:     1,
  RECEPCIONADA: 2,
  EN_SALA:      2,
  EN_CONSULTA:  3,
  ATENDIDA:     4,
  NO_ASISTE:    5,
  AUSENTE:      5,
  ANULADA:      6,
};

const ESTADO_NOMBRE = {
  1: 'Agendada',
  2: 'En sala',
  3: 'En consulta',
  4: 'Atendida',
  5: 'Ausente',
  6: 'Anulada',
};

const SECTORES_OPTS = ['Todos los sectores', 'Sector Azul', 'Sector Verde', 'Sector Naranja', 'Sector Rojo'];
const MATRONAS_OPTS = ['Todas las matronas', 'Ana Silva', 'Carmen López', 'Rosa Fuentes'];
const PREVISIONES   = ['FONASA', 'ISAPRE', 'PRAIS', 'Particular'];

/**
 * Mapea un objeto Cita devuelto por la API al formato que usa la tabla del componente.
 * Estandariza id_estado_cita numérico y normaliza 'Recepcionada' como 'En sala' en UI.
 */
function mapearCita(c) {
  const idEstado = c.id_estado_cita ?? c.estado_cita?.id_estado_cita ?? 1;
  const nombreRaw = c.estado_cita?.nombre;
  const estadoVisual =
    idEstado === 2 || nombreRaw === 'Recepcionada' || nombreRaw === 'En sala'
      ? 'En sala'
      : idEstado === 5 || nombreRaw === 'No asiste' || nombreRaw === 'Ausente'
      ? 'Ausente'
      : nombreRaw ?? ESTADO_NOMBRE[idEstado] ?? 'Agendada';

  return {
    id:             c.id_cita,
    hora:           c.hora_cita,
    rut:            c.paciente?.rut       ?? '—',
    nombre:         c.paciente?.nombres   ?? '—',
    apellidos:      c.paciente?.apellidos ?? '—',
    sector:         c.paciente?.sector?.nombre ?? `Sector ${c.paciente?.id_sector ?? '?'}`,
    matrona:        c.profesional
      ? `${c.profesional.nombres} ${c.profesional.apellidos}`
      : '—',
    id_estado_cita: idEstado,
    estado:         estadoVisual,
  };
}

// ─────────────────────────────────────────────────────────────
// HELPERS
// ─────────────────────────────────────────────────────────────

function toMinutes(t) {
  const [h, m] = t.split(':').map(Number);
  return h * 60 + m;
}

function isExpirada(horaCita, estado, idEstado) {
  if (idEstado !== undefined && idEstado !== 1) return false;
  if (estado !== 'Agendada') return false;
  return toMinutes(HORA_ACTUAL) - toMinutes(horaCita) > 10;
}

function minutosAtraso(horaCita) {
  return toMinutes(HORA_ACTUAL) - toMinutes(horaCita);
}

// ─────────────────────────────────────────────────────────────
// TOAST
// ─────────────────────────────────────────────────────────────

function Toast({ message, type = 'success', onClose }) {
  useEffect(() => {
    const t = setTimeout(onClose, 3800);
    return () => clearTimeout(t);
  }, [onClose]);

  const bg = type === 'success' ? 'bg-emerald-600' : type === 'warning' ? 'bg-amber-500' : 'bg-red-600';

  return (
    <div
      className={`fixed bottom-6 right-6 z-[300] flex items-center gap-3 ${bg} text-white text-sm font-medium px-5 py-3.5 rounded-2xl shadow-2xl`}
      style={{ animation: 'fadeSlideUp .25s ease-out forwards' }}
    >
      {type === 'success' ? <CheckCircle size={17} /> : <AlertCircle size={17} />}
      <span>{message}</span>
      <button onClick={onClose} className="ml-2 opacity-70 hover:opacity-100">
        <X size={15} />
      </button>
    </div>
  );
}

// ─────────────────────────────────────────────────────────────
// BADGE DE ESTADO
// ─────────────────────────────────────────────────────────────

function EstadoBadge({ estado, idEstado, expirada }) {
  // Expirada: Agendada cuya hora ya pasó → rojo
  if (expirada) {
    return (
      <span className="inline-flex items-center gap-1 bg-red-100 text-red-700 font-bold text-xs px-3 py-1 rounded-full uppercase tracking-wide">
        <AlertCircle size={11} /> Expirada
      </span>
    );
  }
  // En sala / Recepcionada (ID 2) → azul cielo
  if (idEstado === 2 || estado === 'En sala' || estado === 'Recepcionada') {
    return (
      <span className="inline-flex items-center gap-1 bg-sky-100 text-sky-700 font-bold text-xs px-3 py-1 rounded-full uppercase tracking-wide">
        <CheckCircle size={11} /> En sala
      </span>
    );
  }
  // En consulta (ID 3) → violeta / índigo
  if (idEstado === 3 || estado === 'En consulta') {
    return (
      <span className="inline-flex items-center gap-1 bg-violet-100 text-violet-700 font-bold text-xs px-3 py-1 rounded-full uppercase tracking-wide">
        <CheckCircle size={11} /> En consulta
      </span>
    );
  }
  // Atendida / Finalizada (ID 4) → verde esmeralda
  if (idEstado === 4 || estado === 'Atendida' || estado === 'Atendido' || estado === 'Finalizada') {
    return (
      <span className="inline-flex items-center gap-1 bg-emerald-100 text-emerald-700 font-bold text-xs px-3 py-1 rounded-full uppercase tracking-wide">
        <CheckCircle size={11} /> Atendida
      </span>
    );
  }
  // Ausente / No asiste (ID 5) → gris
  if (idEstado === 5 || estado === 'Ausente' || estado === 'No asiste') {
    return (
      <span className="inline-flex items-center gap-1 bg-slate-100 text-slate-500 font-bold text-xs px-3 py-1 rounded-full uppercase tracking-wide">
        <XCircle size={11} /> Ausente
      </span>
    );
  }
  // Anulada (ID 6) → rosado
  if (idEstado === 6 || estado === 'Anulada') {
    return (
      <span className="inline-flex items-center gap-1 bg-rose-100 text-rose-700 font-bold text-xs px-3 py-1 rounded-full uppercase tracking-wide">
        <XCircle size={11} /> Anulada
      </span>
    );
  }
  // Agendada (ID 1 default) → amarillo
  return (
    <span className="inline-flex items-center gap-1 bg-yellow-100 text-yellow-800 font-bold text-xs px-3 py-1 rounded-full uppercase tracking-wide">
      <Clock size={11} /> Agendada
    </span>
  );
}

// ─────────────────────────────────────────────────────────────
// MODAL REGISTRAR PACIENTE
// ─────────────────────────────────────────────────────────────

const FORM_VACIO = {
  nombres: '', apellidos: '', rut: '',
  fechaNacimiento: '', sector: 'Sector Azul', prevision: 'FONASA',
};

function ModalRegistrarPaciente({ onClose, onGuardar }) {
  const [form, setForm]     = useState(FORM_VACIO);
  const [errors, setErrors] = useState({});

  const change = (e) => {
    const { name, value } = e.target;
    setForm(f  => ({ ...f, [name]: value }));
    setErrors(er => ({ ...er, [name]: '' }));
  };

  const validate = () => {
    const e = {};
    if (!form.nombres.trim())      e.nombres        = 'Campo requerido';
    if (!form.apellidos.trim())    e.apellidos      = 'Campo requerido';
    if (!form.rut.trim())          e.rut            = 'Campo requerido';
    if (!form.fechaNacimiento)     e.fechaNacimiento = 'Campo requerido';
    return e;
  };

  const submit = (e) => {
    e.preventDefault();
    const errs = validate();
    if (Object.keys(errs).length) { setErrors(errs); return; }
    onGuardar(form);
  };

  const inputCls = (field) =>
    `w-full border rounded-lg py-2.5 px-4 text-sm bg-white focus:outline-none focus:ring-2 focus:ring-[#00a0df] transition-all ${
      errors[field] ? 'border-red-400' : 'border-slate-300'
    }`;

  return (
    /* Overlay */
    <div className="fixed inset-0 z-[200] flex items-center justify-center p-4 bg-slate-900/50 backdrop-blur-sm">
      <div className="absolute inset-0" onClick={onClose} />

      {/* Dialog */}
      <div
        className="relative bg-white w-full max-w-lg rounded-2xl shadow-2xl overflow-hidden"
        style={{ animation: 'modalIn .22s ease-out forwards' }}
      >
        {/* Header modal */}
        <div className="flex items-center justify-between px-6 py-5 border-b border-slate-100">
          <div className="flex items-center gap-3">
            <div className="p-2 rounded-xl" style={{ backgroundColor: '#e6f5fc' }}>
              <UserPlus size={20} style={{ color: '#00a0df' }} />
            </div>
            <div>
              <h2 className="text-sm font-bold text-slate-800">Registrar Nueva Paciente</h2>
              <p className="text-xs text-slate-400 mt-0.5">Programa Materno-Infantil · CESFAM</p>
            </div>
          </div>
          <button
            onClick={onClose}
            className="p-1.5 rounded-lg hover:bg-slate-100 text-slate-400 hover:text-slate-600 transition-colors"
          >
            <X size={18} />
          </button>
        </div>

        {/* Form */}
        <form onSubmit={submit} className="px-6 py-5 space-y-4">

          {/* RUT */}
          <div>
            <label className="block text-xs font-semibold text-slate-600 mb-1.5">
              RUT <span className="text-red-400">*</span>
            </label>
            <input
              type="text" name="rut" value={form.rut} onChange={change}
              placeholder="Ej: 12.345.678-9" className={inputCls('rut')}
            />
            {errors.rut && <p className="mt-1 text-xs text-red-500">{errors.rut}</p>}
          </div>

          {/* Nombres / Apellidos */}
          <div className="grid grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-semibold text-slate-600 mb-1.5">
                Nombres <span className="text-red-400">*</span>
              </label>
              <input
                type="text" name="nombres" value={form.nombres} onChange={change}
                placeholder="Ej: María Valentina" className={inputCls('nombres')}
              />
              {errors.nombres && <p className="mt-1 text-xs text-red-500">{errors.nombres}</p>}
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-600 mb-1.5">
                Apellidos <span className="text-red-400">*</span>
              </label>
              <input
                type="text" name="apellidos" value={form.apellidos} onChange={change}
                placeholder="Ej: Morales Ríos" className={inputCls('apellidos')}
              />
              {errors.apellidos && <p className="mt-1 text-xs text-red-500">{errors.apellidos}</p>}
            </div>
          </div>

          {/* Fecha nacimiento */}
          <div>
            <label className="block text-xs font-semibold text-slate-600 mb-1.5">
              Fecha de Nacimiento <span className="text-red-400">*</span>
            </label>
            <input
              type="date" name="fechaNacimiento" value={form.fechaNacimiento} onChange={change}
              className={inputCls('fechaNacimiento')}
            />
            {errors.fechaNacimiento && <p className="mt-1 text-xs text-red-500">{errors.fechaNacimiento}</p>}
          </div>

          {/* Sector / Previsión */}
          <div className="grid grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-semibold text-slate-600 mb-1.5">Sector</label>
              <select
                name="sector" value={form.sector} onChange={change}
                className="w-full border border-slate-300 rounded-lg py-2.5 px-4 text-sm bg-white focus:outline-none focus:ring-2 focus:ring-[#00a0df] transition-all"
              >
                {SECTORES_OPTS.slice(1).map(s => <option key={s}>{s}</option>)}
              </select>
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-600 mb-1.5">Previsión</label>
              <select
                name="prevision" value={form.prevision} onChange={change}
                className="w-full border border-slate-300 rounded-lg py-2.5 px-4 text-sm bg-white focus:outline-none focus:ring-2 focus:ring-[#00a0df] transition-all"
              >
                {PREVISIONES.map(p => <option key={p}>{p}</option>)}
              </select>
            </div>
          </div>

          {/* Footer */}
          <div className="flex items-center justify-end gap-3 pt-3 border-t border-slate-100">
            <button
              type="button" onClick={onClose}
              className="px-4 py-2.5 text-sm font-medium text-slate-600 bg-slate-100 hover:bg-slate-200 rounded-lg transition-colors"
            >
              Cancelar
            </button>
            <button
              type="submit"
              className="flex items-center gap-2 px-5 py-2.5 text-sm font-semibold text-white rounded-lg transition-colors"
              style={{ backgroundColor: '#00a0df' }}
              onMouseEnter={e => e.currentTarget.style.backgroundColor = '#0091cc'}
              onMouseLeave={e => e.currentTarget.style.backgroundColor = '#00a0df'}
            >
              <CheckCircle size={15} />
              Guardar Paciente
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}

// ─────────────────────────────────────────────────────────────
// COMPONENTE PRINCIPAL
// ─────────────────────────────────────────────────────────────

export default function RecepcionSecretaria() {
  const navigate = useNavigate();

  const [citas, setCitas]               = useState([]);
  const [cargando, setCargando]         = useState(true);
  const [errorApi, setErrorApi]         = useState(null);
  const [busqueda, setBusqueda]         = useState('');
  const [filtroSector, setFiltroSector] = useState('Todos los sectores');
  const [filtroMatrona, setFiltroMatrona] = useState('Todas las matronas');
  const [modalOpen, setModalOpen]       = useState(false);
  const [toast, setToast]               = useState(null);

  const showToast = (message, type = 'success') => setToast({ message, type });

  // ── Carga inicial + polling de citas desde la API ──────────
  useEffect(() => {
    const cargarCitas = async () => {
      try {
        // Solo mostramos spinner en la carga inicial (cuando no hay datos aún)
        if (citas.length === 0) setCargando(true);
        setErrorApi(null);
        const res = await apiClient.get('/citas/');
        const data = res.data;
        setCitas(data.map(mapearCita));
      } catch (err) {
        console.error('[RecepcionSecretaria] Error al cargar citas:', err);
        setErrorApi(err.response?.data?.detail || err.message || 'No se pudo conectar con el servidor.');
      } finally {
        setCargando(false);
      }
    };
    cargarCitas();

    // Polling: refresca silenciosamente cada 10 s para reflejar
    // los cambios de estado que realiza la Matrona en tiempo real
    const intervalo = setInterval(cargarCitas, 10000);
    return () => clearInterval(intervalo);
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // ── Acciones Clínicas con UI Optimista y Rollback ──────────

  /**
   * Confirma la llegada de la paciente a la sala de espera.
   * Aplica actualización optimista inmediata en la UI y persiste en FastAPI (PATCH /citas/{id}/estado).
   * Si la llamada al backend falla, revierte inmediatamente el estado y notifica al usuario.
   */
  const handleConfirmarAsistencia = async (id) => {
    const citaPrev = citas.find(x => x.id === id);
    if (!citaPrev) return;

    // Snapshot para Rollback
    const estadoAnterior = citaPrev.estado;
    const idEstadoAnterior = citaPrev.id_estado_cita;

    // 1. Actualización Optimista inmediata en la UI
    setCitas(prev =>
      prev.map(x =>
        x.id === id
          ? { ...x, estado: 'En sala', id_estado_cita: ESTADO_ID.EN_SALA }
          : x
      )
    );

    // 2. Persistencia en Backend
    try {
      const response = await apiClient.patch(`/citas/${id}/estado`, {
        nuevo_estado_id: ESTADO_ID.EN_SALA, // 2 (numérico)
        id_estado_cita: ESTADO_ID.EN_SALA,
      });

      showToast(`${citaPrev.nombre} ${citaPrev.apellidos} confirmada en sala.`, 'success');

      // Si el backend responde con la entidad completa, sincronizar
      if (response?.data) {
        setCitas(prev =>
          prev.map(x => (x.id === id ? mapearCita(response.data) : x))
        );
      }
    } catch (err) {
      console.error('[handleConfirmarAsistencia] Error al confirmar asistencia:', err);

      // ROLLBACK INMEDIATO: revertir visualmente al estado anterior
      setCitas(prev =>
        prev.map(x =>
          x.id === id
            ? { ...x, estado: estadoAnterior, id_estado_cita: idEstadoAnterior }
            : x
        )
      );

      const errorMsg =
        err.response?.data?.detail ||
        err.message ||
        'Error de comunicación con el servidor.';
      showToast(`Error al confirmar asistencia: ${errorMsg}`, 'error');
      alert(`⚠️ No se pudo confirmar la asistencia en el servidor.\nEl estado ha sido revertido a "${estadoAnterior}".\nDetalle: ${errorMsg}`);
    }
  };

  const confirmarLlegada = handleConfirmarAsistencia;

  /**
   * Registra la inasistencia (No asiste - ID 5) de una cita expirada.
   * Cuenta con UI optimista y rollback automático ante error.
   */
  const handleMarcarInasistencia = async (id) => {
    const citaPrev = citas.find(x => x.id === id);
    if (!citaPrev) return;

    const estadoAnterior = citaPrev.estado;
    const idEstadoAnterior = citaPrev.id_estado_cita;

    // Actualización optimista inmediata
    setCitas(prev =>
      prev.map(x =>
        x.id === id
          ? { ...x, estado: 'Ausente', id_estado_cita: ESTADO_ID.NO_ASISTE }
          : x
      )
    );

    try {
      const response = await apiClient.patch(`/citas/${id}/estado`, {
        nuevo_estado_id: ESTADO_ID.NO_ASISTE, // 5 (numérico, real de la BD)
        id_estado_cita: ESTADO_ID.NO_ASISTE,
      });

      showToast(`Inasistencia registrada: ${citaPrev.nombre} ${citaPrev.apellidos}.`, 'warning');

      if (response?.data) {
        setCitas(prev =>
          prev.map(x => (x.id === id ? mapearCita(response.data) : x))
        );
      }
    } catch (err) {
      console.error('[handleMarcarInasistencia] Error al marcar inasistencia:', err);

      // Rollback
      setCitas(prev =>
        prev.map(x =>
          x.id === id
            ? { ...x, estado: estadoAnterior, id_estado_cita: idEstadoAnterior }
            : x
        )
      );

      const errorMsg =
        err.response?.data?.detail ||
        err.message ||
        'Error de comunicación con el servidor.';
      showToast(`Error al marcar inasistencia: ${errorMsg}`, 'error');
      alert(`⚠️ No se pudo registrar la inasistencia en el servidor.\nEl estado ha sido revertido.\nDetalle: ${errorMsg}`);
    }
  };

  const marcarInasistencia = handleMarcarInasistencia;

  const guardarPaciente = (form) => {
    setModalOpen(false);
    showToast(`Paciente ${form.nombres} ${form.apellidos} registrada exitosamente.`, 'success');
  };

  // Filtros ──────────────────────────────────────────────────

  const citasFiltradas = citas.filter(c => {
    const q = busqueda.trim().toLowerCase();
    const matchQ = !q
      || c.rut.toLowerCase().includes(q)
      || c.nombre.toLowerCase().includes(q)
      || c.apellidos.toLowerCase().includes(q);
    const matchS = filtroSector  === 'Todos los sectores'  || c.sector  === filtroSector;
    const matchM = filtroMatrona === 'Todas las matronas'  || c.matrona === filtroMatrona;
    return matchQ && matchS && matchM;
  });

  const limpiarFiltros = () => {
    setBusqueda('');
    setFiltroSector('Todos los sectores');
    setFiltroMatrona('Todas las matronas');
  };

  const hayFiltros = busqueda || filtroSector !== 'Todos los sectores' || filtroMatrona !== 'Todas las matronas';

  // ──────────────────────────────────────────────────────────
  return (
    <div className="min-h-screen bg-[#f8fafc] px-6 py-8">
      <div className="max-w-7xl mx-auto space-y-6">

        {/* ═══════════════════════════════════════════════════
            BANNER: Cargando / Error de API
        ═══════════════════════════════════════════════════ */}
        {cargando && (
          <div className="flex items-center gap-3 bg-sky-50 border border-sky-200 text-sky-700 text-sm font-medium px-5 py-3 rounded-xl">
            <svg className="animate-spin h-4 w-4 text-sky-500" viewBox="0 0 24 24" fill="none">
              <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4"/>
              <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8v8H4z"/>
            </svg>
            Cargando agenda del día…
          </div>
        )}
        {errorApi && !cargando && (
          <div className="flex items-center gap-3 bg-red-50 border border-red-200 text-red-700 text-sm font-medium px-5 py-3 rounded-xl">
            <AlertCircle size={16} className="flex-shrink-0" />
            <span>Error al conectar con la API: <strong>{errorApi}</strong>. Verifica que el backend esté en línea.</span>
          </div>
        )}

        {/* ═══════════════════════════════════════════════════
            1. CABECERA
        ═══════════════════════════════════════════════════ */}
        <div className="flex items-start justify-between gap-4 flex-wrap">
          <div>
            <h1 className="text-2xl font-bold text-slate-800">
              Recepción de Pacientes y Agenda del Día
            </h1>
            <p className="text-slate-500 text-sm mt-1">
              Listado oficial de atenciones médicas y controles citados para la jornada de hoy.
            </p>
          </div>

          {/* Reloj real + Botón volver */}
          <div className="flex items-center gap-3">
            {/* Reloj */}
            <div className="flex items-center gap-1.5 px-3 py-2 bg-amber-50 border border-amber-200 rounded-lg">
              <Clock size={14} className="text-amber-500" />
              <span className="text-xs font-bold text-amber-700">Hora: {HORA_ACTUAL}</span>
            </div>

            {/* Volver */}
            <button
              onClick={() => navigate('/')}
              className="flex items-center gap-2 bg-white border border-slate-300 text-slate-700 rounded-lg px-4 py-2 text-sm font-medium hover:bg-slate-50 transition-colors"
            >
              <ArrowLeft size={15} />
              Volver al Inicio
            </button>
          </div>
        </div>

        {/* ═══════════════════════════════════════════════════
            2. MÓDULO BUSCADOR
        ═══════════════════════════════════════════════════ */}
        <div className="bg-white rounded-2xl border border-slate-200 shadow-sm p-6">

          {/* Fila 1 – Campos de filtro */}
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 mb-4">

            {/* Buscador */}
            <div className="relative">
              <Search size={15} className="absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-400 pointer-events-none" />
              <input
                type="text"
                placeholder="Buscar por RUT o Nombre"
                value={busqueda}
                onChange={e => setBusqueda(e.target.value)}
                className="w-full border border-slate-300 rounded-lg py-2.5 pl-9 pr-4 text-sm focus:outline-none focus:ring-2 focus:ring-[#00a0df] focus:border-transparent transition-all"
              />
              {busqueda && (
                <button
                  onClick={() => setBusqueda('')}
                  className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600"
                >
                  <X size={13} />
                </button>
              )}
            </div>

            {/* Dropdown Sector */}
            <div className="relative">
              <MapPin size={15} className="absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-400 pointer-events-none" />
              <select
                value={filtroSector}
                onChange={e => setFiltroSector(e.target.value)}
                className="w-full border border-slate-300 rounded-lg py-2.5 pl-9 pr-4 text-sm appearance-none bg-white focus:outline-none focus:ring-2 focus:ring-[#00a0df] focus:border-transparent transition-all cursor-pointer"
              >
                {SECTORES_OPTS.map(s => <option key={s}>{s}</option>)}
              </select>
            </div>

            {/* Dropdown Matrona */}
            <div className="relative">
              <User size={15} className="absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-400 pointer-events-none" />
              <select
                value={filtroMatrona}
                onChange={e => setFiltroMatrona(e.target.value)}
                className="w-full border border-slate-300 rounded-lg py-2.5 pl-9 pr-4 text-sm appearance-none bg-white focus:outline-none focus:ring-2 focus:ring-[#00a0df] focus:border-transparent transition-all cursor-pointer"
              >
                {MATRONAS_OPTS.map(m => <option key={m}>{m}</option>)}
              </select>
            </div>
          </div>

          {/* Fila 2 – Botones de acción */}
          <div className="flex items-center justify-end gap-3 flex-wrap">
            {/* Limpiar filtros */}
            <button
              onClick={limpiarFiltros}
              disabled={!hayFiltros}
              className="flex items-center gap-1.5 bg-slate-100 text-slate-700 px-5 py-2.5 rounded-lg font-medium text-sm hover:bg-slate-200 disabled:opacity-40 disabled:cursor-not-allowed transition-colors"
            >
              <Trash2 size={14} />
              Limpiar filtros
            </button>

            {/* Buscar */}
            <button
              className="flex items-center gap-1.5 text-white px-6 py-2.5 rounded-lg font-medium text-sm transition-colors"
              style={{ backgroundColor: '#00a0df' }}
              onMouseEnter={e => e.currentTarget.style.backgroundColor = '#0091cc'}
              onMouseLeave={e => e.currentTarget.style.backgroundColor = '#00a0df'}
            >
              <Search size={14} />
              Buscar
            </button>

            {/* Registrar Nueva Paciente */}
            <button
              onClick={() => setModalOpen(true)}
              className="flex items-center gap-1.5 text-white px-5 py-2.5 rounded-lg font-medium text-sm transition-colors bg-emerald-500 hover:bg-emerald-600 active:bg-emerald-700 shadow-sm"
            >
              <UserPlus size={14} />
              Registrar Nueva Paciente
            </button>
          </div>
        </div>

        {/* ═══════════════════════════════════════════════════
            3. TABLA DE CITAS
        ═══════════════════════════════════════════════════ */}
        <div className="bg-white rounded-2xl border border-slate-200 shadow-sm overflow-hidden">

          {/* Sub-encabezado */}
          <div className="px-6 py-4 border-b border-slate-100 flex items-center justify-between">
            <p className="text-sm font-semibold text-slate-700">
              Agenda del día
              <span className="ml-2 text-slate-400 font-normal">
                — {citasFiltradas.length} {citasFiltradas.length === 1 ? 'cita' : 'citas'}
              </span>
            </p>
            {hayFiltros && (
              <span className="text-xs font-medium px-2.5 py-1 rounded-full border"
                style={{ color: '#00a0df', borderColor: '#b3e4f7', backgroundColor: '#e6f5fc' }}>
                Filtros activos
              </span>
            )}
          </div>

          {citasFiltradas.length === 0 ? (
            <div className="py-20 text-center">
              <Search size={36} className="mx-auto text-slate-200 mb-3" />
              <p className="text-slate-500 font-medium text-sm">Sin resultados</p>
              <p className="text-slate-400 text-xs mt-1">Prueba con otros filtros o términos de búsqueda.</p>
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full">

                {/* THEAD */}
                <thead>
                  <tr className="border-b border-slate-100">
                    {['Estado', 'Nombre Paciente', 'Hora Cita', 'Sector / Matrona', 'Acciones Clínicas'].map(col => (
                      <th
                        key={col}
                        className="text-left py-4 px-5 text-[11px] font-bold text-slate-400 uppercase tracking-wider"
                      >
                        {col}
                      </th>
                    ))}
                  </tr>
                </thead>

                {/* TBODY */}
                <tbody className="divide-y divide-slate-100">
                  {citasFiltradas.map(cita => {
                    const expirada     = isExpirada(cita.hora, cita.estado, cita.id_estado_cita);
                    const atraso       = minutosAtraso(cita.hora);
                    const idEst        = cita.id_estado_cita;
                    const est          = cita.estado;
                    const esAgendada   = idEst === ESTADO_ID.AGENDADA || est === 'Agendada';
                    const esEnSala     = idEst === ESTADO_ID.EN_SALA || est === 'En sala' || est === 'Recepcionada';
                    const esEnConsulta = idEst === ESTADO_ID.EN_CONSULTA || est === 'En consulta';
                    const esAtendida   = idEst === ESTADO_ID.ATENDIDA || est === 'Atendida' || est === 'Atendido' || est === 'Finalizada';
                    const esAusente    = idEst === ESTADO_ID.NO_ASISTE || est === 'Ausente' || est === 'No asiste';
                    const esAnulada    = idEst === ESTADO_ID.ANULADA || est === 'Anulada';

                    return (
                      <tr
                        key={cita.id}
                        className={`transition-colors hover:bg-slate-50/60 ${expirada ? 'bg-red-50/20' : ''}`}
                      >
                        {/* ESTADO */}
                        <td className="py-4 px-5 align-middle">
                          <EstadoBadge estado={cita.estado} idEstado={cita.id_estado_cita} expirada={expirada} />
                        </td>

                        {/* NOMBRE PACIENTE */}
                        <td className="py-4 px-5 align-middle">
                          <p className="font-bold text-slate-800 text-sm leading-tight">
                            {cita.nombre} {cita.apellidos}
                          </p>
                          <p className="text-slate-500 text-xs mt-0.5 font-mono">{cita.rut}</p>
                        </td>

                        {/* HORA CITA */}
                        <td className="py-4 px-5 align-middle">
                          <p className="font-bold text-sm" style={{ color: '#00a0df' }}>
                            {cita.hora}
                          </p>
                          {expirada && (
                            <p className="text-xs text-red-500 font-semibold mt-0.5">
                              +{atraso} min (Expirada)
                            </p>
                          )}
                        </td>

                        {/* SECTOR / MATRONA */}
                        <td className="py-4 px-5 align-middle">
                          <div className="flex items-center gap-1.5 text-sm text-slate-600">
                            <MapPin size={12} className="text-slate-300 flex-shrink-0" />
                            {cita.sector}
                          </div>
                          <div className="flex items-center gap-1.5 text-xs text-slate-400 mt-0.5">
                            <User size={11} className="text-slate-300 flex-shrink-0" />
                            Mat. {cita.matrona}
                          </div>
                        </td>

                        {/* ACCIONES CLÍNICAS */}
                        <td className="py-4 px-5 align-middle">

                          {/* Agendada en tiempo → Confirmar Asistencia */}
                          {esAgendada && !expirada && (
                            <button
                              onClick={() => handleConfirmarAsistencia(cita.id)}
                              className="flex items-center gap-1.5 text-white px-4 py-2 rounded-lg text-sm font-semibold transition-colors"
                              style={{ backgroundColor: '#00a0df' }}
                              onMouseEnter={e => e.currentTarget.style.backgroundColor = '#0091cc'}
                              onMouseLeave={e => e.currentTarget.style.backgroundColor = '#00a0df'}
                            >
                              <CheckCircle size={14} />
                              Confirmar Llegada
                            </button>
                          )}

                          {/* Expirada → Marcar Inasistencia */}
                          {esAgendada && expirada && (
                            <button
                              onClick={() => handleMarcarInasistencia(cita.id)}
                              className="flex items-center gap-1.5 border border-red-200 text-red-500 bg-white hover:bg-red-50 px-4 py-2 rounded-lg text-sm font-semibold transition-colors"
                            >
                              <XCircle size={14} />
                              Marcar Inasistencia
                            </button>
                          )}

                          {/* En sala → paciente espera que la Matrona la llame */}
                          {esEnSala && (
                            <div className="flex items-center gap-1.5 text-sky-500 text-sm font-semibold">
                              <CheckCircle size={14} />
                              Esperando llamado…
                            </div>
                          )}

                          {/* En consulta → Matrona inició la atención */}
                          {esEnConsulta && (
                            <div className="flex items-center gap-1.5 text-violet-600 text-sm font-semibold">
                              <CheckCircle size={14} />
                              En consulta
                            </div>
                          )}

                          {/* Atendida / Finalizada → atención terminada */}
                          {esAtendida && (
                            <div className="flex items-center gap-1.5 text-slate-400 text-sm">
                              <CheckCircle size={14} />
                              Atención finalizada
                            </div>
                          )}

                          {/* Ausente / No asiste → inasistencia registrada */}
                          {esAusente && (
                            <div className="flex items-center gap-1.5 text-slate-400 text-sm">
                              <XCircle size={14} />
                              Inasistencia registrada
                            </div>
                          )}

                          {/* Anulada */}
                          {esAnulada && (
                            <div className="flex items-center gap-1.5 text-rose-500 text-sm">
                              <XCircle size={14} />
                              Cita anulada
                            </div>
                          )}
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          )}
        </div>

      </div>{/* /max-w-7xl */}

      {/* MODAL */}
      {modalOpen && (
        <ModalRegistrarPaciente
          onClose={() => setModalOpen(false)}
          onGuardar={guardarPaciente}
        />
      )}

      {/* TOAST */}
      {toast && (
        <Toast message={toast.message} type={toast.type} onClose={() => setToast(null)} />
      )}

      {/* Animaciones */}
      <style>{`
        @keyframes fadeSlideUp {
          from { opacity: 0; transform: translateY(10px); }
          to   { opacity: 1; transform: translateY(0); }
        }
        @keyframes modalIn {
          from { opacity: 0; transform: scale(.96) translateY(10px); }
          to   { opacity: 1; transform: scale(1)   translateY(0); }
        }
      `}</style>
    </div>
  );
}

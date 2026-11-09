import { useState, useEffect } from 'react';
import {
  CheckCircle, AlertCircle, RefreshCw,
  Phone, Mail, MapPin, CreditCard,
  User, Check, ChevronRight, Calendar,
} from 'lucide-react';
import { apiClient } from '../../api/axiosConfig';
import { validarRut, formatearRut, validarEmail, validarRequerido } from '../../utils/validators';
import { fechaHoyLocal } from '../../utils/dateUtils';

const FORM_INICIAL = {
  rut: '',
  nombres: '',
  apellidos: '',
  fecha_nacimiento: '',
  telefono: '',
  email: '',
  direccion: '',
  id_sector: '',
  id_prevision: '',
};

export default function InscripcionPaciente({ onPacienteCreado, onAgendarCita, onShowToast }) {
  const [form, setForm] = useState(FORM_INICIAL);
  const [errors, setErrors] = useState({});
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [successData, setSuccessData] = useState(null);

  // Catálogos desde API con fallback seguro
  const [sectores, setSectores] = useState([
    { id_sector: 1, nombre: 'Sector Azul' },
    { id_sector: 2, nombre: 'Sector Verde' },
    { id_sector: 3, nombre: 'Sector Naranja' },
    { id_sector: 4, nombre: 'Sector Rojo' },
  ]);
  const [previsiones, setPrevisiones] = useState([
    { id_prevision: 1, nombre: 'FONASA' },
    { id_prevision: 2, nombre: 'ISAPRE' },
    { id_prevision: 3, nombre: 'PRAIS' },
    { id_prevision: 4, nombre: 'Particular' },
  ]);

  // Carga de catálogos
  useEffect(() => {
    let montado = true;
    const cargarCatalogos = async () => {
      try {
        const [resSec, resPrev] = await Promise.allSettled([
          apiClient.get('/catalogos/sectores/'),
          apiClient.get('/catalogos/previsiones/'),
        ]);

        if (montado && resSec.status === 'fulfilled' && Array.isArray(resSec.value.data) && resSec.value.data.length > 0) {
          setSectores(resSec.value.data);
        }
        if (montado && resPrev.status === 'fulfilled' && Array.isArray(resPrev.value.data) && resPrev.value.data.length > 0) {
          setPrevisiones(resPrev.value.data);
        }
      } catch (e) {
        console.warn('[InscripcionPaciente] Usando catálogos predeterminados:', e);
      }
    };

    cargarCatalogos();
    return () => { montado = false; };
  }, []);

  // Manejo de cambios en los inputs
  const handleChange = (e) => {
    const { name, value } = e.target;
    setForm(prev => ({ ...prev, [name]: value }));

    // Limpia error específico del campo al tipear
    if (errors[name]) {
      setErrors(prev => ({ ...prev, [name]: null }));
    }
  };

  // Formateo dinámico del RUT en blur o cambio
  const handleRutChange = (e) => {
    const raw = e.target.value;
    setForm(prev => ({ ...prev, rut: raw }));
    if (errors.rut) {
      setErrors(prev => ({ ...prev, rut: null }));
    }
  };

  const handleRutBlur = () => {
    if (!form.rut.trim()) return;
    const formateado = formatearRut(form.rut);
    setForm(prev => ({ ...prev, rut: formateado }));

    const errorRut = validarRut(form.rut);
    if (errorRut) {
      setErrors(prev => ({ ...prev, rut: errorRut }));
    }
  };

  // Cálculo de edad estimada en tiempo real
  const calcularEdad = (fechaStr) => {
    if (!fechaStr) return null;
    const hoy = new Date();
    const nacimiento = new Date(fechaStr);
    if (isNaN(nacimiento.getTime())) return null;

    let edad = hoy.getFullYear() - nacimiento.getFullYear();
    const m = hoy.getMonth() - nacimiento.getMonth();
    if (m < 0 || (m === 0 && hoy.getDate() < nacimiento.getDate())) {
      edad--;
    }
    return edad >= 0 ? edad : null;
  };

  const edadEstimada = calcularEdad(form.fecha_nacimiento);

  // Validación completa antes del envío
  const validarFormulario = () => {
    const nuevosErrores = {};

    // RUT
    const errRutReq = validarRequerido(form.rut);
    if (errRutReq) {
      nuevosErrores.rut = 'El RUT es obligatorio.';
    } else {
      const errRutVal = validarRut(form.rut);
      if (errRutVal) nuevosErrores.rut = errRutVal;
    }

    // Nombres y Apellidos
    if (validarRequerido(form.nombres)) {
      nuevosErrores.nombres = 'Los nombres son obligatorios.';
    }
    if (validarRequerido(form.apellidos)) {
      nuevosErrores.apellidos = 'Los apellidos son obligatorios.';
    }

    // Fecha de Nacimiento
    if (validarRequerido(form.fecha_nacimiento)) {
      nuevosErrores.fecha_nacimiento = 'La fecha de nacimiento es obligatoria.';
    } else {
      const d = new Date(form.fecha_nacimiento);
      const hoy = new Date();
      if (d > hoy) {
        nuevosErrores.fecha_nacimiento = 'La fecha no puede ser futura.';
      }
    }

    // Email (opcional pero validado si se ingresa)
    if (form.email && form.email.trim()) {
      const errEmail = validarEmail(form.email);
      if (errEmail) nuevosErrores.email = errEmail;
    }

    return nuevosErrores;
  };

  // Envío del formulario (POST /pacientes/)
  const handleSubmit = async (e) => {
    e.preventDefault();
    setSuccessData(null);

    const validationErrors = validarFormulario();
    if (Object.keys(validationErrors).length > 0) {
      setErrors(validationErrors);
      onShowToast?.('Por favor, corrija los campos destacados en rojo.', 'warning');
      return;
    }

    setIsSubmitting(true);

    try {
      // Normalización del RUT (elimina puntos y guiones para estandarizar en BD o mantener formato)
      const payload = {
        rut: form.rut.trim(),
        nombres: form.nombres.trim(),
        apellidos: form.apellidos.trim(),
        fecha_nacimiento: form.fecha_nacimiento,
        telefono: form.telefono.trim() || null,
        email: form.email.trim() || null,
        direccion: form.direccion.trim() || null,
        id_sector: form.id_sector ? Number(form.id_sector) : null,
        id_prevision: form.id_prevision ? Number(form.id_prevision) : null,
      };

      const res = await apiClient.post('/pacientes/', payload);
      const pacienteCreado = res.data;

      // Notificación de éxito
      const mensajeExito = `Paciente "${pacienteCreado.nombres} ${pacienteCreado.apellidos}" inscrito(a) con éxito en el CESFAM.`;
      onShowToast?.(mensajeExito, 'success');

      // Guardamos snapshot para tarjeta de confirmación rápida
      setSuccessData(pacienteCreado);

      // Notificar al componente contenedor
      onPacienteCreado?.(pacienteCreado);

      // Limpiar formulario
      setForm(FORM_INICIAL);
      setErrors({});
    } catch (err) {
      console.error('[InscripcionPaciente] Error al registrar paciente:', err);

      const detalleError =
        err.response?.data?.detail ||
        (typeof err.response?.data === 'string' ? err.response.data : null) ||
        'No se pudo registrar la paciente. Verifique la conexión con el servidor.';

      // Si el backend indica que el RUT ya existe, asignamos el error al campo
      if (detalleError.toLowerCase().includes('ya existe') || detalleError.toLowerCase().includes('rut')) {
        setErrors(prev => ({
          ...prev,
          rut: detalleError,
        }));
      }

      onShowToast?.(detalleError, 'error');
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleLimpiar = () => {
    if (window.confirm('¿Desea restablecer todos los campos del formulario?')) {
      setForm(FORM_INICIAL);
      setErrors({});
      setSuccessData(null);
    }
  };

  return (
    <div className="space-y-8">

      {/* Encabezado limpio de formulario */}
      <div className="pb-5 border-b border-slate-100">
        <h2 className="text-xl font-bold text-slate-900 tracking-tight">
          Inscripción de Paciente
        </h2>
        <p className="text-slate-500 text-sm mt-1">
          Registro de nueva usuaria en el sistema clínico del CESFAM. Los datos quedarán vinculados a su Ficha Demográfica oficial.
        </p>
      </div>

      {/* Tarjeta de Éxito Inmediato con opción de agendamiento directo */}
      {successData && (
        <div className="bg-emerald-50 border-2 border-emerald-200 rounded-xl p-6 md:p-8 shadow-sm animate-fade-in">
          <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
            <div className="flex items-start gap-3">
              <div className="p-2 rounded-xl bg-emerald-500 text-white flex-shrink-0 mt-0.5">
                <Check className="w-5 h-5 flex-shrink-0" />
              </div>
              <div>
                <h3 className="text-emerald-900 font-bold text-base">
                  ¡Inscripción completada exitosamente!
                </h3>
                <p className="text-emerald-700 text-sm mt-0.5">
                  <strong>{successData.nombres} {successData.apellidos}</strong> (RUT: {successData.rut}) ha sido registrada en el sistema.
                </p>
              </div>
            </div>

            <div className="flex items-center gap-3 flex-wrap">
              <button
                type="button"
                onClick={() => setSuccessData(null)}
                className="px-4 py-2.5 text-xs font-semibold text-emerald-800 bg-emerald-100 hover:bg-emerald-200 rounded-lg transition-colors"
              >
                Inscribir otra paciente
              </button>
              {onAgendarCita && (
                <button
                  type="button"
                  onClick={() => onAgendarCita(successData)}
                  className="flex items-center gap-2 px-4 py-2.5 text-xs font-bold text-white bg-emerald-600 hover:bg-emerald-700 active:bg-emerald-800 rounded-lg shadow-sm transition-all"
                >
                  <span>Agendar cita para esta paciente</span>
                  <ChevronRight className="w-4 h-4 flex-shrink-0" />
                </button>
              )}
            </div>
          </div>
        </div>
      )}

      {/* Formulario Principal de Inscripción */}
      <form onSubmit={handleSubmit} className="space-y-8">

        {/* SECCIÓN 1: Identificación y Datos Personales */}
        <div>
          <div className="flex items-center gap-2.5 mb-6 pb-2.5 border-b border-slate-100">
            <User className="w-5 h-5 text-[#00a0df] flex-shrink-0" />
            <h3 className="text-sm font-bold text-slate-800 uppercase tracking-wider">
              1. Identificación y Datos Personales
            </h3>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">

            {/* RUT */}
            <div>
              <label htmlFor="rut" className="block text-xs font-bold text-slate-700 uppercase tracking-wider mb-2">
                RUT <span className="text-rose-500">*</span>
              </label>
              <div className="relative flex items-center">
                <CreditCard className="absolute left-4 w-5 h-5 text-slate-400 pointer-events-none" />
                <input
                  id="rut"
                  type="text"
                  name="rut"
                  value={form.rut}
                  onChange={handleRutChange}
                  onBlur={handleRutBlur}
                  placeholder="Ej: 12.345.678-5 o 12345678-5"
                  className={`w-full pl-12 pr-4 py-3 bg-slate-50 border rounded-xl text-sm focus:bg-white focus:ring-2 focus:ring-[#00a0df] outline-none transition-all ${
                    errors.rut
                      ? 'border-rose-400 text-rose-900 bg-rose-50/30'
                      : 'border-slate-200 text-slate-800'
                  }`}
                />
              </div>
              {errors.rut ? (
                <p className="mt-2 text-xs text-rose-600 font-medium flex items-center gap-1.5">
                  <AlertCircle className="w-4 h-4 text-rose-500 flex-shrink-0" /> {errors.rut}
                </p>
              ) : (
                <p className="mt-1.5 text-xs text-slate-400">
                  Formato chileno con o sin puntos (ej: 12.345.678-9).
                </p>
              )}
            </div>

            {/* Fecha de Nacimiento */}
            <div>
              <div className="flex items-center justify-between mb-2">
                <label htmlFor="fecha_nacimiento" className="block text-xs font-bold text-slate-700 uppercase tracking-wider">
                  Fecha de Nacimiento <span className="text-rose-500">*</span>
                </label>
                {edadEstimada !== null && (
                  <span className="text-xs font-bold text-sky-600 bg-sky-50 px-2.5 py-0.5 rounded-full border border-sky-100">
                    {edadEstimada} {edadEstimada === 1 ? 'año' : 'años'}
                  </span>
                )}
              </div>
              <div className="relative flex items-center">
                <Calendar className="absolute left-4 w-5 h-5 text-slate-400 pointer-events-none" />
                <input
                  id="fecha_nacimiento"
                  type="date"
                  name="fecha_nacimiento"
                  value={form.fecha_nacimiento}
                  onChange={handleChange}
                  max={fechaHoyLocal()}
                  className={`w-full pl-12 pr-4 py-3 bg-slate-50 border rounded-xl text-sm focus:bg-white focus:ring-2 focus:ring-[#00a0df] outline-none transition-all ${
                    errors.fecha_nacimiento
                      ? 'border-rose-400 text-rose-900 bg-rose-50/30'
                      : 'border-slate-200 text-slate-800'
                  }`}
                />
              </div>
              {errors.fecha_nacimiento && (
                <p className="mt-2 text-xs text-rose-600 font-medium flex items-center gap-1.5">
                  <AlertCircle className="w-4 h-4 text-rose-500 flex-shrink-0" /> {errors.fecha_nacimiento}
                </p>
              )}
            </div>

            {/* Nombres */}
            <div>
              <label htmlFor="nombres" className="block text-xs font-bold text-slate-700 uppercase tracking-wider mb-2">
                Nombres <span className="text-rose-500">*</span>
              </label>
              <div className="relative flex items-center">
                <User className="absolute left-4 w-5 h-5 text-slate-400 pointer-events-none" />
                <input
                  id="nombres"
                  type="text"
                  name="nombres"
                  value={form.nombres}
                  onChange={handleChange}
                  placeholder="Ej: Carla Sofía"
                  className={`w-full pl-12 pr-4 py-3 bg-slate-50 border rounded-xl text-sm focus:bg-white focus:ring-2 focus:ring-[#00a0df] outline-none transition-all ${
                    errors.nombres
                      ? 'border-rose-400 text-rose-900 bg-rose-50/30'
                      : 'border-slate-200 text-slate-800'
                  }`}
                />
              </div>
              {errors.nombres && (
                <p className="mt-2 text-xs text-rose-600 font-medium flex items-center gap-1.5">
                  <AlertCircle className="w-4 h-4 text-rose-500 flex-shrink-0" /> {errors.nombres}
                </p>
              )}
            </div>

            {/* Apellidos */}
            <div>
              <label htmlFor="apellidos" className="block text-xs font-bold text-slate-700 uppercase tracking-wider mb-2">
                Apellidos <span className="text-rose-500">*</span>
              </label>
              <div className="relative flex items-center">
                <User className="absolute left-4 w-5 h-5 text-slate-400 pointer-events-none" />
                <input
                  id="apellidos"
                  type="text"
                  name="apellidos"
                  value={form.apellidos}
                  onChange={handleChange}
                  placeholder="Ej: González Herrera"
                  className={`w-full pl-12 pr-4 py-3 bg-slate-50 border rounded-xl text-sm focus:bg-white focus:ring-2 focus:ring-[#00a0df] outline-none transition-all ${
                    errors.apellidos
                      ? 'border-rose-400 text-rose-900 bg-rose-50/30'
                      : 'border-slate-200 text-slate-800'
                  }`}
                />
              </div>
              {errors.apellidos && (
                <p className="mt-2 text-xs text-rose-600 font-medium flex items-center gap-1.5">
                  <AlertCircle className="w-4 h-4 text-rose-500 flex-shrink-0" /> {errors.apellidos}
                </p>
              )}
            </div>

          </div>
        </div>

        {/* SECCIÓN 2: Contacto y Residencia */}
        <div>
          <div className="flex items-center gap-2.5 mb-6 pb-2.5 border-b border-slate-100">
            <Phone className="w-5 h-5 text-[#00a0df] flex-shrink-0" />
            <h3 className="text-sm font-bold text-slate-800 uppercase tracking-wider">
              2. Información de Contacto y Ubicación
            </h3>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">

            {/* Teléfono */}
            <div>
              <label htmlFor="telefono" className="block text-xs font-bold text-slate-700 uppercase tracking-wider mb-2">
                Teléfono de Contacto
              </label>
              <div className="relative flex items-center">
                <Phone className="absolute left-4 w-5 h-5 text-slate-400 pointer-events-none" />
                <input
                  id="telefono"
                  type="tel"
                  name="telefono"
                  value={form.telefono}
                  onChange={handleChange}
                  placeholder="Ej: +56 9 8765 4321"
                  className="w-full pl-12 pr-4 py-3 bg-slate-50 border border-slate-200 rounded-xl text-sm text-slate-800 focus:bg-white focus:ring-2 focus:ring-[#00a0df] outline-none transition-all"
                />
              </div>
            </div>

            {/* Email */}
            <div>
              <label htmlFor="email" className="block text-xs font-bold text-slate-700 uppercase tracking-wider mb-2">
                Correo Electrónico
              </label>
              <div className="relative flex items-center">
                <Mail className="absolute left-4 w-5 h-5 text-slate-400 pointer-events-none" />
                <input
                  id="email"
                  type="email"
                  name="email"
                  value={form.email}
                  onChange={handleChange}
                  placeholder="Ej: paciente@correo.cl"
                  className={`w-full pl-12 pr-4 py-3 bg-slate-50 border rounded-xl text-sm focus:bg-white focus:ring-2 focus:ring-[#00a0df] outline-none transition-all ${
                    errors.email
                      ? 'border-rose-400 text-rose-900 bg-rose-50/30'
                      : 'border-slate-200 text-slate-800'
                  }`}
                />
              </div>
              {errors.email && (
                <p className="mt-2 text-xs text-rose-600 font-medium flex items-center gap-1.5">
                  <AlertCircle className="w-4 h-4 text-rose-500 flex-shrink-0" /> {errors.email}
                </p>
              )}
            </div>

            {/* Dirección (ocupa las 2 columnas) */}
            <div className="md:col-span-2">
              <label htmlFor="direccion" className="block text-xs font-bold text-slate-700 uppercase tracking-wider mb-2">
                Dirección Particular / Domicilio
              </label>
              <div className="relative flex items-center">
                <MapPin className="absolute left-4 w-5 h-5 text-slate-400 pointer-events-none" />
                <input
                  id="direccion"
                  type="text"
                  name="direccion"
                  value={form.direccion}
                  onChange={handleChange}
                  placeholder="Ej: Av. Las Araucarias 1420, Block B, Depto 302"
                  className="w-full pl-12 pr-4 py-3 bg-slate-50 border border-slate-200 rounded-xl text-sm text-slate-800 focus:bg-white focus:ring-2 focus:ring-[#00a0df] outline-none transition-all"
                />
              </div>
            </div>

          </div>
        </div>

        {/* SECCIÓN 3: Clasificación en el CESFAM */}
        <div>
          <div className="flex items-center gap-2.5 mb-6 pb-2.5 border-b border-slate-100">
            <CreditCard className="w-5 h-5 text-[#00a0df] flex-shrink-0" />
            <h3 className="text-sm font-bold text-slate-800 uppercase tracking-wider">
              3. Clasificación Territorial y Cobertura
            </h3>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">

            {/* Sector */}
            <div>
              <label htmlFor="id_sector" className="block text-xs font-bold text-slate-700 uppercase tracking-wider mb-2">
                Sector Territorial Asignado
              </label>
              <div className="relative flex items-center">
                <MapPin className="absolute left-4 w-5 h-5 text-slate-400 pointer-events-none" />
                <select
                  id="id_sector"
                  name="id_sector"
                  value={form.id_sector}
                  onChange={handleChange}
                  className="w-full pl-12 pr-8 py-3 bg-slate-50 border border-slate-200 rounded-xl text-sm text-slate-800 focus:bg-white focus:ring-2 focus:ring-[#00a0df] outline-none transition-all cursor-pointer"
                >
                  <option value="">Seleccione sector (opcional)</option>
                  {sectores.map(s => (
                    <option key={s.id_sector} value={s.id_sector}>
                      {s.nombre}
                    </option>
                  ))}
                </select>
              </div>
              <p className="mt-1.5 text-xs text-slate-400">
                Sector administrativo correspondiente a la unidad vecinal de la paciente.
              </p>
            </div>

            {/* Previsión */}
            <div>
              <label htmlFor="id_prevision" className="block text-xs font-bold text-slate-700 uppercase tracking-wider mb-2">
                Previsión de Salud
              </label>
              <div className="relative flex items-center">
                <CreditCard className="absolute left-4 w-5 h-5 text-slate-400 pointer-events-none" />
                <select
                  id="id_prevision"
                  name="id_prevision"
                  value={form.id_prevision}
                  onChange={handleChange}
                  className="w-full pl-12 pr-8 py-3 bg-slate-50 border border-slate-200 rounded-xl text-sm text-slate-800 focus:bg-white focus:ring-2 focus:ring-[#00a0df] outline-none transition-all cursor-pointer"
                >
                  <option value="">Seleccione previsión (opcional)</option>
                  {previsiones.map(p => (
                    <option key={p.id_prevision} value={p.id_prevision}>
                      {p.nombre}
                    </option>
                  ))}
                </select>
              </div>
              <p className="mt-1.5 text-xs text-slate-400">
                Sistema de aseguramiento en salud (FONASA, ISAPRE, etc.).
              </p>
            </div>

          </div>
        </div>

        {/* Barra de Acciones del Formulario */}
        <div className="flex flex-col sm:flex-row items-center justify-between gap-4 pt-6 border-t border-slate-100">
          <p className="text-xs text-slate-400 order-2 sm:order-1">
            Los campos marcados con <span className="text-rose-500 font-bold">*</span> son de llenado obligatorio.
          </p>

          <div className="flex items-center gap-3 w-full sm:w-auto order-1 sm:order-2">
            <button
              type="button"
              onClick={handleLimpiar}
              disabled={isSubmitting}
              className="flex-1 sm:flex-none px-6 py-3 text-sm font-semibold text-slate-600 bg-slate-100 hover:bg-slate-200 rounded-xl transition-colors disabled:opacity-50"
            >
              Limpiar
            </button>

            <button
              type="submit"
              disabled={isSubmitting}
              className="flex-1 sm:flex-none flex items-center justify-center gap-2.5 px-7 py-3 text-sm font-bold text-white bg-sky-600 hover:bg-sky-700 active:bg-sky-800 rounded-xl shadow-sm transition-all disabled:opacity-50"
            >
              {isSubmitting ? (
                <>
                  <RefreshCw className="w-5 h-5 animate-spin flex-shrink-0" />
                  <span>Guardando...</span>
                </>
              ) : (
                <>
                  <CheckCircle className="w-5 h-5 flex-shrink-0" />
                  <span>Inscribir Paciente</span>
                </>
              )}
            </button>
          </div>
        </div>

      </form>
    </div>
  );
}

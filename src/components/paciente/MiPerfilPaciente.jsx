import { useState } from 'react';
import { Save, Loader2, ShieldAlert, CheckCircle2 } from 'lucide-react';
import { calcularEdad, formatearFecha } from '../../utils/dateUtils';

const RE_TELEFONO = /^(\+?56)?\d{8,9}$/;

export default function MiPerfilPaciente({ perfil, catalogos, cargando, onActualizarPerfil }) {
  const [borrador, setBorrador] = useState({});
  const [guardando, setGuardando] = useState(false);
  const [errorForm, setErrorForm] = useState('');

  if (cargando || !perfil) {
    return (
      <div className="py-12 text-center text-sky-700">
        <Loader2 className="w-8 h-8 animate-spin mx-auto mb-3 text-[#00a0df]" />
        <p className="text-sm font-medium text-slate-500">Cargando tus datos personales...</p>
      </div>
    );
  }

  const telefono = borrador.telefono !== undefined ? borrador.telefono : perfil.telefono || '';
  const direccion = borrador.direccion !== undefined ? borrador.direccion : perfil.direccion || '';
  const idComuna =
    borrador.idComuna !== undefined
      ? borrador.idComuna
      : perfil.id_comuna
      ? String(perfil.id_comuna)
      : '';
  const idEstadoCivil =
    borrador.idEstadoCivil !== undefined
      ? borrador.idEstadoCivil
      : perfil.id_estado_civil
      ? String(perfil.id_estado_civil)
      : '';

  const setCampo = (campo, valor) => {
    setBorrador((prev) => ({ ...prev, [campo]: valor }));
  };

  const edad = calcularEdad(perfil.fecha_nacimiento);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setErrorForm('');

    const telTrim = telefono.trim();
    if (telTrim) {
      const limpio = telTrim.replace(/[\s\-()]/g, '');
      if (!RE_TELEFONO.test(limpio)) {
        setErrorForm('Ingrese un teléfono válido de 8 o 9 dígitos (ej: +56 9 1234 5678).');
        return;
      }
    }

    setGuardando(true);
    try {
      await onActualizarPerfil({
        telefono: telTrim || null,
        direccion: direccion.trim() || null,
        id_comuna: idComuna ? Number(idComuna) : null,
        id_estado_civil: idEstadoCivil ? Number(idEstadoCivil) : null,
      });
      setBorrador({});
    } catch (err) {
      const detalle = err?.response?.data?.detail;
      setErrorForm(
        typeof detalle === 'string'
          ? detalle
          : 'No fue posible guardar los cambios. Revise los datos e intente nuevamente.'
      );
    } finally {
      setGuardando(false);
    }
  };

  const hayCambios =
    (telefono.trim() || '') !== (perfil.telefono || '') ||
    (direccion.trim() || '') !== (perfil.direccion || '') ||
    idComuna !== (perfil.id_comuna ? String(perfil.id_comuna) : '') ||
    idEstadoCivil !== (perfil.id_estado_civil ? String(perfil.id_estado_civil) : '');

  return (
    <div className="space-y-6">
      {/* Banner de identificación (mismo estilo que FichaDemografica.jsx) */}
      <div className="bg-slate-50/80 rounded-2xl p-5 border border-slate-200 flex flex-wrap justify-between items-center gap-4">
        <div className="flex items-center gap-4">
          <div className="w-14 h-14 rounded-2xl bg-sky-500 text-white flex items-center justify-center font-bold text-xl shadow-sm">
            {perfil.nombres?.charAt(0)}
            {perfil.apellidos?.charAt(0)}
          </div>
          <div>
            <h2 className="text-lg font-bold text-slate-900">
              {perfil.nombres} {perfil.apellidos}
            </h2>
            <div className="flex flex-wrap items-center gap-2 mt-1">
              <span className="font-mono text-xs font-semibold px-2.5 py-0.5 rounded-md bg-white text-slate-700 border border-slate-200">
                RUT: {perfil.rut}
              </span>
              <span className="text-xs font-medium text-slate-600">
                • {edad} (Nacimiento: {formatearFecha(perfil.fecha_nacimiento)})
              </span>
            </div>
          </div>
        </div>

        <div className="flex flex-wrap gap-2">
          {perfil.sector && (
            <span className="inline-flex items-center gap-1 px-3 py-1 rounded-full text-xs font-semibold bg-sky-50 text-sky-700 border border-sky-200">
              📍 {perfil.sector.nombre}
            </span>
          )}
          <span className="inline-flex items-center gap-1 px-3 py-1 rounded-full text-xs font-semibold bg-emerald-50 text-emerald-700 border border-emerald-200">
            🏥 {perfil.prevision?.nombre || 'FONASA'}
          </span>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Formulario editable de Contacto y Residencia */}
        <form
          onSubmit={handleSubmit}
          className="bg-white rounded-2xl p-6 border border-slate-200 shadow-xs space-y-4"
        >
          <div className="border-b border-slate-100 pb-3">
            <h3 className="text-base font-bold text-slate-800">Actualizar Datos de Contacto</h3>
            <p className="text-xs text-slate-500 mt-0.5">
              Mantén tu teléfono y dirección al día para que el CESFAM pueda contactarte ante cambios de hora.
            </p>
          </div>

          {errorForm && (
            <div className="flex items-start gap-2 rounded-xl border border-rose-200 bg-rose-50 p-3 text-xs font-medium text-rose-700">
              <ShieldAlert size={16} className="shrink-0 mt-0.5" />
              <span>{errorForm}</span>
            </div>
          )}

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div className="sm:col-span-2">
              <label htmlFor="perfil-telefono" className="block text-xs font-bold text-slate-600 uppercase tracking-wider mb-1">
                Teléfono de Contacto
              </label>
              <input
                id="perfil-telefono"
                type="tel"
                value={telefono}
                onChange={(e) => setCampo('telefono', e.target.value)}
                maxLength={20}
                placeholder="Ej: +56 9 1234 5678"
                className="w-full px-3.5 py-2.5 text-sm border border-slate-300 rounded-xl focus:outline-none focus:ring-2 focus:ring-sky-500 focus:border-sky-500"
              />
            </div>

            <div className="sm:col-span-2">
              <label htmlFor="perfil-direccion" className="block text-xs font-bold text-slate-600 uppercase tracking-wider mb-1">
                Dirección Domiciliaria
              </label>
              <input
                id="perfil-direccion"
                type="text"
                value={direccion}
                onChange={(e) => setCampo('direccion', e.target.value)}
                maxLength={255}
                placeholder="Ej: Av. Principal 1234, Depto 202"
                className="w-full px-3.5 py-2.5 text-sm border border-slate-300 rounded-xl focus:outline-none focus:ring-2 focus:ring-sky-500 focus:border-sky-500"
              />
            </div>

            <div>
              <label htmlFor="perfil-comuna" className="block text-xs font-bold text-slate-600 uppercase tracking-wider mb-1">
                Comuna
              </label>
              <select
                id="perfil-comuna"
                value={idComuna}
                onChange={(e) => setCampo('idComuna', e.target.value)}
                className="w-full px-3.5 py-2.5 text-sm border border-slate-300 rounded-xl bg-white focus:outline-none focus:ring-2 focus:ring-sky-500 focus:border-sky-500"
              >
                <option value="">Seleccione una comuna</option>
                {(catalogos?.comunas || []).map((c) => (
                  <option key={c.id_comuna} value={String(c.id_comuna)}>
                    {c.nombre}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label htmlFor="perfil-estado-civil" className="block text-xs font-bold text-slate-600 uppercase tracking-wider mb-1">
                Estado Civil
              </label>
              <select
                id="perfil-estado-civil"
                value={idEstadoCivil}
                onChange={(e) => setCampo('idEstadoCivil', e.target.value)}
                className="w-full px-3.5 py-2.5 text-sm border border-slate-300 rounded-xl bg-white focus:outline-none focus:ring-2 focus:ring-sky-500 focus:border-sky-500"
              >
                <option value="">Seleccione estado civil</option>
                {(catalogos?.estados_civiles || []).map((ec) => (
                  <option key={ec.id_estado_civil} value={String(ec.id_estado_civil)}>
                    {ec.nombre}
                  </option>
                ))}
              </select>
            </div>
          </div>

          <div className="pt-2 flex items-center justify-between gap-3">
            <span className="text-xs text-slate-400">
              {hayCambios ? 'Hay cambios sin guardar.' : (
                <span className="inline-flex items-center gap-1 text-emerald-600">
                  <CheckCircle2 size={13} /> Datos sincronizados
                </span>
              )}
            </span>
            <button
              type="submit"
              disabled={guardando || !hayCambios}
              className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl text-sm font-semibold text-white bg-[#00a0df] hover:bg-sky-700 transition-colors shadow-sm cursor-pointer disabled:opacity-50 disabled:cursor-not-allowed"
            >
              {guardando ? <Loader2 size={15} className="animate-spin" /> : <Save size={15} />}
              <span>{guardando ? 'Guardando...' : 'Guardar cambios'}</span>
            </button>
          </div>
        </form>

        {/* Tarjeta de Identificación y Afiliación (sólo lectura) */}
        <div className="bg-white rounded-2xl p-6 border border-slate-200 shadow-xs space-y-5">
          <div className="border-b border-slate-100 pb-3">
            <h3 className="text-base font-bold text-slate-800">Identificación y Afiliación CESFAM</h3>
            <p className="text-xs text-slate-500 mt-0.5">
              Estos datos oficiales sólo pueden ser modificados presencialmente en SOME.
            </p>
          </div>

          <dl className="grid grid-cols-1 sm:grid-cols-2 gap-x-4 gap-y-4 text-sm">
            <div>
              <dt className="text-xs font-semibold text-slate-400 uppercase tracking-wider">Correo de Acceso</dt>
              <dd className="font-medium text-slate-800 mt-0.5 break-all">{perfil.email || '—'}</dd>
            </div>
            <div>
              <dt className="text-xs font-semibold text-slate-400 uppercase tracking-wider">RUT</dt>
              <dd className="font-mono font-semibold text-slate-800 mt-0.5">{perfil.rut}</dd>
            </div>
            <div>
              <dt className="text-xs font-semibold text-slate-400 uppercase tracking-wider">Sector CESFAM</dt>
              <dd className="font-semibold text-sky-800 mt-0.5">{perfil.sector?.nombre || 'No asignado'}</dd>
            </div>
            <div>
              <dt className="text-xs font-semibold text-slate-400 uppercase tracking-wider">Previsión</dt>
              <dd className="font-semibold text-emerald-700 mt-0.5">{perfil.prevision?.nombre || 'FONASA'}</dd>
            </div>
            <div>
              <dt className="text-xs font-semibold text-slate-400 uppercase tracking-wider">Región</dt>
              <dd className="font-medium text-slate-800 mt-0.5">
                {perfil.comuna?.region?.nombre || 'Región Metropolitana'}
              </dd>
            </div>
            <div>
              <dt className="text-xs font-semibold text-slate-400 uppercase tracking-wider">Ingreso al Programa</dt>
              <dd className="font-medium text-slate-700 mt-0.5">
                {formatearFecha(perfil.fecha_ingreso_programa) || 'Registrado'}
              </dd>
            </div>
          </dl>
        </div>
      </div>
    </div>
  );
}

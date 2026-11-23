import { useCallback, useEffect, useState } from 'react';
import { Clock, LoaderCircle, RotateCcw, Save, TriangleAlert } from 'lucide-react';
import parametrosCesfamService from '../../services/admin/parametrosCesfamService';
import { obtenerMensajeError } from '../../services/admin/errores';
import { useToast } from '../../components/admin/toastContext';
import { useCesfam } from '../../context/CesfamContext';
import PageHeader from '../../components/admin/PageHeader';
import FormField from '../../components/admin/FormField';
import { propsDeCampo } from '../../components/admin/propsDeCampo';
import {
  LARGO_MAXIMO,
  limpiarErrores,
  validarEmail,
  validarEnteroEnRango,
  validarLargoMaximo,
  validarRangoHorario,
  validarRequerido,
  validarTelefono,
} from '../../utils/validators';

const DURACION_MINIMA = 5;
const DURACION_MAXIMA = 120;

const minutosEntre = (inicio, termino) => {
  const [hi, mi] = inicio.split(':').map(Number);
  const [ht, mt] = termino.split(':').map(Number);
  return ht * 60 + mt - (hi * 60 + mi);
};

const validar = (v) => {
  const errorDuracion =
    validarRequerido(v.duracion_cita_minutos) ||
    validarEnteroEnRango(v.duracion_cita_minutos, DURACION_MINIMA, DURACION_MAXIMA);
  const errorTermino = validarRequerido(v.hora_termino) || validarRangoHorario(v.hora_inicio, v.hora_termino);

  return {
    nombre_cesfam: validarRequerido(v.nombre_cesfam) || validarLargoMaximo(v.nombre_cesfam, LARGO_MAXIMO.nombreCesfam),
    direccion: validarRequerido(v.direccion) || validarLargoMaximo(v.direccion, LARGO_MAXIMO.direccion),
    telefono: validarRequerido(v.telefono) || validarTelefono(v.telefono),
    correo_contacto: validarRequerido(v.correo_contacto) || validarEmail(v.correo_contacto),
    hora_inicio: validarRequerido(v.hora_inicio),
    hora_termino: errorTermino,
    duracion_cita_minutos:
      errorDuracion ||
      (!errorTermino && v.hora_inicio && Number(v.duracion_cita_minutos) > minutosEntre(v.hora_inicio, v.hora_termino)
        ? 'La duración no puede superar el horario de atención.'
        : null),
  };
};

// Valores del formulario (texto) ↔ datos del servicio (duración numérica).
const aFormulario = (datos) => ({ ...datos, duracion_cita_minutos: String(datos.duracion_cita_minutos) });

const prepararDatos = (v) => ({
  nombre_cesfam: v.nombre_cesfam.trim(),
  direccion: v.direccion.trim(),
  telefono: v.telefono.trim(),
  correo_contacto: v.correo_contacto.trim().toLowerCase(),
  hora_inicio: v.hora_inicio,
  hora_termino: v.hora_termino,
  duracion_cita_minutos: Number(v.duracion_cita_minutos),
});

const hayDiferencias = (valores, guardados) =>
  JSON.stringify(prepararDatos(valores)) !== JSON.stringify(prepararDatos(aFormulario(guardados)));

export default function ParametrosCesfamPage() {
  const { mostrarExito } = useToast();
  const { setParametros } = useCesfam();

  const [guardados, setGuardados] = useState(null);
  const [valores, setValores] = useState(null);
  const [cargando, setCargando] = useState(true);
  const [errorCarga, setErrorCarga] = useState('');
  const [errores, setErrores] = useState({});
  const [intentoEnviar, setIntentoEnviar] = useState(false);
  const [guardando, setGuardando] = useState(false);
  const [errorGeneral, setErrorGeneral] = useState('');

  const obtenerDatos = useCallback(
    () =>
      parametrosCesfamService
        .obtener()
        .then((datos) => {
          setGuardados(datos);
          setValores(aFormulario(datos));
          setErrorCarga('');
        })
        .catch((error) => setErrorCarga(obtenerMensajeError(error, 'No fue posible cargar los parámetros.')))
        .finally(() => setCargando(false)),
    []
  );

  useEffect(() => {
    obtenerDatos();
  }, [obtenerDatos]);

  const reintentar = () => {
    setCargando(true);
    obtenerDatos();
  };

  const setValor = (campo, valor) => {
    const nuevos = { ...valores, [campo]: valor };
    setValores(nuevos);
    if (intentoEnviar) setErrores(limpiarErrores(validar(nuevos)));
  };

  const descartar = () => {
    setValores(aFormulario(guardados));
    setErrores({});
    setIntentoEnviar(false);
    setErrorGeneral('');
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setIntentoEnviar(true);
    setErrorGeneral('');

    const encontrados = limpiarErrores(validar(valores));
    setErrores(encontrados);
    if (Object.keys(encontrados).length > 0) return;

    setGuardando(true);
    try {
      const actualizados = await parametrosCesfamService.actualizar(prepararDatos(valores));
      setGuardados(actualizados);
      setValores(aFormulario(actualizados));
      setParametros(actualizados);
      setIntentoEnviar(false);
      mostrarExito('Parámetros del CESFAM actualizados correctamente.');
    } catch (error) {
      setErrorGeneral(obtenerMensajeError(error, 'No fue posible guardar los parámetros.'));
    } finally {
      setGuardando(false);
    }
  };

  const encabezado = (
    <PageHeader
      titulo="Parámetros del CESFAM"
      subtitulo="Datos del establecimiento y horario de atención usados en todo el sistema."
      etiqueta="CONFIGURACIÓN"
    />
  );

  if (cargando) {
    return (
      <>
        {encabezado}
        <div className="table-card">
          <div className="admin-loading-row" role="status">
            <LoaderCircle size={20} className="admin-spin" />
            <span>Cargando parámetros...</span>
          </div>
        </div>
      </>
    );
  }

  if (errorCarga) {
    return (
      <>
        {encabezado}
        <div className="table-card">
          <div className="empty-state" role="alert" style={{ padding: '3rem 1rem' }}>
            <div className="empty-state-icon" style={{ color: 'var(--danger)' }}>
              <TriangleAlert size={28} />
            </div>
            <h3 className="empty-state-title">No fue posible cargar los parámetros</h3>
            <p className="empty-state-desc">{errorCarga}</p>
            <button type="button" onClick={reintentar} className="btn-action btn-action-primary" style={{ marginTop: '1rem' }}>
              Reintentar
            </button>
          </div>
        </div>
      </>
    );
  }

  const modificado = hayDiferencias(valores, guardados);
  const cantidadErrores = Object.keys(errores).length;

  return (
    <>
      {encabezado}

      <form onSubmit={handleSubmit} noValidate className="table-card">
        <div style={{ padding: '1.5rem', display: 'flex', flexDirection: 'column', gap: '1.75rem' }}>
          {errorGeneral && (
            <div className="admin-form-error" role="alert">
              <TriangleAlert size={18} style={{ flexShrink: 0 }} />
              <span>{errorGeneral}</span>
            </div>
          )}
          {cantidadErrores > 0 && (
            <div className="admin-form-error" role="alert">
              <TriangleAlert size={18} style={{ flexShrink: 0 }} />
              <span>
                Revise {cantidadErrores === 1 ? 'el campo marcado' : `los ${cantidadErrores} campos marcados`} antes de guardar.
              </span>
            </div>
          )}

          <fieldset disabled={guardando} style={{ border: 'none', padding: 0, margin: 0, minWidth: 0, display: 'flex', flexDirection: 'column', gap: '1.75rem' }}>
            <section style={{ display: 'flex', flexDirection: 'column', gap: '1rem' }}>
              <h2 className="admin-section-title">Datos del establecimiento</h2>
              <div className="admin-form-grid">
                <FormField
                  etiqueta="Nombre del CESFAM"
                  htmlFor="param-nombre"
                  requerido
                  error={errores.nombre_cesfam}
                  className="admin-span-2"
                >
                  <input
                    {...propsDeCampo('param-nombre', errores.nombre_cesfam)}
                    type="text"
                    value={valores.nombre_cesfam}
                    onChange={(e) => setValor('nombre_cesfam', e.target.value)}
                    maxLength={LARGO_MAXIMO.nombreCesfam}
                    placeholder="Ej: CESFAM Villa Ejemplo"
                  />
                </FormField>

                <FormField
                  etiqueta="Dirección"
                  htmlFor="param-direccion"
                  requerido
                  error={errores.direccion}
                  className="admin-span-2"
                >
                  <input
                    {...propsDeCampo('param-direccion', errores.direccion)}
                    type="text"
                    value={valores.direccion}
                    onChange={(e) => setValor('direccion', e.target.value)}
                    maxLength={LARGO_MAXIMO.direccion}
                    placeholder="Ej: Av. Ficticia 1234, Comuna de Ejemplo"
                  />
                </FormField>

                <FormField
                  etiqueta="Teléfono"
                  htmlFor="param-telefono"
                  requerido
                  error={errores.telefono}
                  ayuda="9 dígitos, con o sin +56."
                >
                  <input
                    {...propsDeCampo('param-telefono', errores.telefono)}
                    type="tel"
                    value={valores.telefono}
                    onChange={(e) => setValor('telefono', e.target.value)}
                    maxLength={20}
                    placeholder="Ej: +56 2 2345 6789"
                  />
                </FormField>

                <FormField
                  etiqueta="Correo de contacto"
                  htmlFor="param-correo"
                  requerido
                  error={errores.correo_contacto}
                >
                  <input
                    {...propsDeCampo('param-correo', errores.correo_contacto)}
                    type="email"
                    value={valores.correo_contacto}
                    onChange={(e) => setValor('correo_contacto', e.target.value)}
                    maxLength={150}
                    placeholder="Ej: contacto@cesfam.cl"
                  />
                </FormField>
              </div>
            </section>

            <section style={{ display: 'flex', flexDirection: 'column', gap: '1rem' }}>
              <h2 className="admin-section-title">
                <Clock size={18} />
                Horario de atención
              </h2>
              <div className="admin-form-grid admin-form-grid-3">
                <FormField etiqueta="Hora de inicio" htmlFor="param-inicio" requerido error={errores.hora_inicio}>
                  <input
                    {...propsDeCampo('param-inicio', errores.hora_inicio)}
                    type="time"
                    value={valores.hora_inicio}
                    onChange={(e) => setValor('hora_inicio', e.target.value)}
                  />
                </FormField>

                <FormField etiqueta="Hora de término" htmlFor="param-termino" requerido error={errores.hora_termino}>
                  <input
                    {...propsDeCampo('param-termino', errores.hora_termino)}
                    type="time"
                    value={valores.hora_termino}
                    onChange={(e) => setValor('hora_termino', e.target.value)}
                  />
                </FormField>

                <FormField
                  etiqueta="Duración por defecto de la cita"
                  htmlFor="param-duracion"
                  requerido
                  error={errores.duracion_cita_minutos}
                  ayuda={`En minutos, entre ${DURACION_MINIMA} y ${DURACION_MAXIMA}.`}
                >
                  <input
                    {...propsDeCampo('param-duracion', errores.duracion_cita_minutos)}
                    type="number"
                    inputMode="numeric"
                    min={DURACION_MINIMA}
                    max={DURACION_MAXIMA}
                    step={5}
                    value={valores.duracion_cita_minutos}
                    onChange={(e) => setValor('duracion_cita_minutos', e.target.value)}
                  />
                </FormField>
              </div>
            </section>
          </fieldset>
        </div>

        <div className="modal-footer" style={{ alignItems: 'center' }}>
          {modificado && !guardando && (
            <span style={{ marginRight: 'auto', fontSize: '0.85rem', color: '#92400e', fontWeight: 600 }}>
              Hay cambios sin guardar
            </span>
          )}
          <button type="button" className="btn-action btn-action-secondary" onClick={descartar} disabled={!modificado || guardando}>
            <RotateCcw size={14} />
            <span>Descartar cambios</span>
          </button>
          <button
            type="submit"
            className="btn-action btn-action-primary"
            style={{ padding: '0.5rem 1.25rem' }}
            disabled={!modificado || guardando}
          >
            {guardando ? <LoaderCircle size={15} className="admin-spin" /> : <Save size={15} />}
            <span>{guardando ? 'Guardando...' : 'Guardar cambios'}</span>
          </button>
        </div>
      </form>
    </>
  );
}

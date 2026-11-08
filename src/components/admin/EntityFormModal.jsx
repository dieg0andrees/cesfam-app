import { useEffect, useState } from 'react';
import { LoaderCircle, Pencil, Plus, TriangleAlert, X } from 'lucide-react';
import { obtenerMensajeError } from '../../services/admin/errores';
import { limpiarErrores } from '../../utils/validators';

/**
 * EntityFormModal — Modal de formulario para registrar o modificar un registro.
 *
 * Maneja el estado del formulario de forma local: los valores (incluidas
 * contraseñas) solo viven mientras el modal está montado y se descartan al cerrarlo.
 * Para reiniciarlo entre aperturas, el padre lo monta de forma condicional.
 *
 * @param {object}   props
 * @param {'crear'|'editar'} props.modo
 * @param {string}   props.titulo
 * @param {object}   props.valoresIniciales
 * @param {(valores) => object} props.validar          Retorna { campo: 'mensaje' | null }.
 * @param {(valores) => Promise<void>} props.onGuardar Si lanza un error, se muestra en el modal.
 * @param {Function} props.onCerrar
 * @param {(ctx: {valores, errores, setValor, setCampos, guardando}) => any} props.renderCampos
 * @param {string}   [props.textoGuardar]
 */
export default function EntityFormModal({
  modo,
  titulo,
  valoresIniciales,
  validar,
  onGuardar,
  onCerrar,
  renderCampos,
  textoGuardar,
}) {
  const [valores, setValores] = useState(valoresIniciales);
  const [errores, setErrores] = useState({});
  const [intentoEnviar, setIntentoEnviar] = useState(false);
  const [guardando, setGuardando] = useState(false);
  const [errorGeneral, setErrorGeneral] = useState('');

  // Cerrar con Escape (salvo mientras se guarda).
  useEffect(() => {
    const alPresionar = (e) => {
      if (e.key === 'Escape' && !guardando) onCerrar();
    };
    document.addEventListener('keydown', alPresionar);
    return () => document.removeEventListener('keydown', alPresionar);
  }, [guardando, onCerrar]);

  // Cambia uno o varios campos a la vez (ej. al elegir un profesional se completan sus nombres).
  const setCampos = (cambios) => {
    const nuevos = { ...valores, ...cambios };
    setValores(nuevos);
    // Tras el primer intento de envío, la validación se actualiza mientras se corrige.
    if (intentoEnviar) setErrores(limpiarErrores(validar(nuevos)));
  };

  const setValor = (campo, valor) => setCampos({ [campo]: valor });

  const handleSubmit = async (e) => {
    e.preventDefault();
    setIntentoEnviar(true);
    setErrorGeneral('');

    const encontrados = limpiarErrores(validar(valores));
    setErrores(encontrados);
    if (Object.keys(encontrados).length > 0) return;

    setGuardando(true);
    try {
      await onGuardar(valores);
    } catch (error) {
      setErrorGeneral(obtenerMensajeError(error, 'No fue posible guardar los cambios.'));
      setGuardando(false);
    }
  };

  const cantidadErrores = Object.keys(errores).length;

  return (
    <div className="modal-overlay admin-modal">
      <div className="modal-container" style={{ width: '640px' }} role="dialog" aria-modal="true" aria-labelledby="entity-form-title">
        <div className="modal-header">
          <div style={{ display: 'flex', alignItems: 'center', gap: '0.6rem' }}>
            <div
              style={{
                width: '2rem',
                height: '2rem',
                borderRadius: 'var(--radius-sm)',
                backgroundColor: 'var(--primary-light)',
                color: 'var(--primary-dark)',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
              }}
            >
              {modo === 'crear' ? <Plus size={18} /> : <Pencil size={16} />}
            </div>
            <h3 className="modal-title" id="entity-form-title">
              {titulo}
            </h3>
          </div>
          <button type="button" className="btn-modal-close" onClick={onCerrar} disabled={guardando} aria-label="Cerrar">
            <X size={20} />
          </button>
        </div>

        <form onSubmit={handleSubmit} noValidate>
          <div className="modal-body" style={{ display: 'flex', flexDirection: 'column', gap: '1.25rem' }}>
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
            <fieldset disabled={guardando} style={{ border: 'none', padding: 0, margin: 0, minWidth: 0 }}>
              {renderCampos({ valores, errores, setValor, setCampos, guardando })}
            </fieldset>
          </div>

          <div className="modal-footer">
            <button type="button" className="btn-action btn-action-secondary" onClick={onCerrar} disabled={guardando}>
              Cancelar
            </button>
            <button type="submit" className="btn-action btn-action-primary" style={{ padding: '0.5rem 1.25rem' }} disabled={guardando}>
              {guardando && <LoaderCircle size={15} className="admin-spin" />}
              <span>{guardando ? 'Guardando...' : textoGuardar ?? (modo === 'crear' ? 'Registrar' : 'Guardar cambios')}</span>
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}

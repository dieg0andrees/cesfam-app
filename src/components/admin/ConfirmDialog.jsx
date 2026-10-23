import { useEffect } from 'react';
import { CircleCheck, LoaderCircle, TriangleAlert } from 'lucide-react';

/**
 * ConfirmDialog — Confirmación antes de una acción sensible (ej. deshabilitar un registro).
 *
 * @param {object}   props
 * @param {string}   props.titulo
 * @param {any}      props.mensaje
 * @param {string}   props.textoConfirmar
 * @param {'peligro'|'normal'} [props.tono]
 * @param {boolean}  [props.procesando]
 * @param {Function} props.onConfirmar
 * @param {Function} props.onCancelar
 */
export default function ConfirmDialog({
  titulo,
  mensaje,
  textoConfirmar,
  tono = 'peligro',
  procesando = false,
  onConfirmar,
  onCancelar,
}) {
  useEffect(() => {
    const alPresionar = (e) => {
      if (e.key === 'Escape' && !procesando) onCancelar();
    };
    document.addEventListener('keydown', alPresionar);
    return () => document.removeEventListener('keydown', alPresionar);
  }, [procesando, onCancelar]);

  const esPeligro = tono === 'peligro';

  return (
    <div className="modal-overlay admin-modal" onClick={() => !procesando && onCancelar()}>
      <div
        className="modal-container"
        style={{ width: '460px' }}
        role="alertdialog"
        aria-modal="true"
        aria-labelledby="confirm-dialog-title"
        aria-describedby="confirm-dialog-message"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="modal-body" style={{ display: 'flex', gap: '1rem', alignItems: 'flex-start', padding: '1.75rem 1.5rem' }}>
          <div
            style={{
              width: '2.5rem',
              height: '2.5rem',
              minWidth: '2.5rem',
              borderRadius: '50%',
              backgroundColor: esPeligro ? 'var(--danger-light)' : 'var(--success-light)',
              color: esPeligro ? 'var(--danger)' : 'var(--success)',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
            }}
          >
            {esPeligro ? <TriangleAlert size={20} /> : <CircleCheck size={20} />}
          </div>
          <div style={{ display: 'flex', flexDirection: 'column', gap: '0.4rem' }}>
            <h3 className="modal-title" id="confirm-dialog-title">
              {titulo}
            </h3>
            <div id="confirm-dialog-message" style={{ fontSize: '0.9rem', color: 'var(--text-muted)', lineHeight: 1.5 }}>
              {mensaje}
            </div>
          </div>
        </div>
        <div className="modal-footer">
          <button type="button" className="btn-action btn-action-secondary" onClick={onCancelar} disabled={procesando}>
            Cancelar
          </button>
          <button
            type="button"
            className={`btn-action ${esPeligro ? 'btn-action-danger' : 'btn-action-primary'}`}
            onClick={onConfirmar}
            disabled={procesando}
            autoFocus
            style={{ padding: '0.5rem 1.25rem' }}
          >
            {procesando && <LoaderCircle size={15} className="admin-spin" />}
            <span>{procesando ? 'Procesando...' : textoConfirmar}</span>
          </button>
        </div>
      </div>
    </div>
  );
}

import { Pencil, Power, PowerOff } from 'lucide-react';

/**
 * RowActions — Botones Editar y Deshabilitar/Habilitar de una fila del listado.
 */
/**
 * @param {string} [bloqueoDeshabilitar] Si se indica, el botón Deshabilitar queda inactivo y
 *   el texto se muestra como explicación (ej. un administrador no puede deshabilitarse a sí mismo).
 */
export default function RowActions({ nombre, activo, procesando, onEditar, onDeshabilitar, onHabilitar, bloqueoDeshabilitar }) {
  return (
    <div className="action-group" style={{ justifyContent: 'center' }}>
      <button
        type="button"
        className="btn-action btn-action-secondary"
        onClick={onEditar}
        disabled={procesando}
        title={`Modificar "${nombre}"`}
      >
        <Pencil size={14} />
        <span>Editar</span>
      </button>
      {activo ? (
        <button
          type="button"
          className="btn-action btn-action-danger"
          onClick={onDeshabilitar}
          disabled={procesando || Boolean(bloqueoDeshabilitar)}
          title={bloqueoDeshabilitar || `Deshabilitar "${nombre}"`}
        >
          <PowerOff size={14} />
          <span>Deshabilitar</span>
        </button>
      ) : (
        <button
          type="button"
          className="btn-action btn-action-primary"
          onClick={onHabilitar}
          disabled={procesando}
          title={`Habilitar "${nombre}"`}
        >
          <Power size={14} />
          <span>{procesando ? 'Habilitando...' : 'Habilitar'}</span>
        </button>
      )}
    </div>
  );
}

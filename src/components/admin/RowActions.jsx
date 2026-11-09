import { Pencil, Power, PowerOff, Trash2 } from 'lucide-react';

/**
 * RowActions — Botones Editar, Deshabilitar/Habilitar y (opcional) Eliminar de una fila del listado.
 *
 * @param {string}   [bloqueoDeshabilitar] Si se indica, el botón Deshabilitar queda inactivo y
 *   el texto se muestra como explicación (ej. un administrador no puede deshabilitarse a sí mismo).
 * @param {Function} [onEliminar] Si se indica, muestra el botón Eliminar (borrado definitivo).
 * @param {string}   [bloqueoEliminar] Igual que bloqueoDeshabilitar, para el botón Eliminar.
 */
export default function RowActions({
  nombre,
  activo,
  procesando,
  onEditar,
  onDeshabilitar,
  onHabilitar,
  bloqueoDeshabilitar,
  onEliminar,
  bloqueoEliminar,
}) {
  return (
    <div className="action-group" style={{ justifyContent: 'center', flexWrap: 'wrap' }}>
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
      {onEliminar && (
        <button
          type="button"
          className="btn-action btn-action-danger"
          onClick={onEliminar}
          disabled={procesando || Boolean(bloqueoEliminar)}
          title={bloqueoEliminar || `Eliminar "${nombre}" definitivamente`}
        >
          <Trash2 size={14} />
          <span>Eliminar</span>
        </button>
      )}
    </div>
  );
}

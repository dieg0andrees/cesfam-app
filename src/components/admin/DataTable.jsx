import { LoaderCircle, Search, TriangleAlert } from 'lucide-react';

/**
 * DataTable — Tabla de listado con estados de carga, error y vacío.
 *
 * @param {object}   props
 * @param {Array<{clave: string, encabezado: string, render?: (fila) => any, ancho?: string, alineacion?: string}>} props.columnas
 * @param {object[]} props.filas
 * @param {string}   props.idField
 * @param {boolean}  props.cargando
 * @param {string}   [props.error]
 * @param {Function} [props.onReintentar]
 * @param {string}   props.titulo           Texto de la barra superior de la tabla.
 * @param {number}   props.totalFiltrados
 * @param {number}   props.totalItems
 * @param {boolean}  props.hayFiltrosActivos
 * @param {Function} props.onLimpiarFiltros
 * @param {any}      [props.pie]            Contenido bajo la tabla (paginación).
 */
export default function DataTable({
  columnas,
  filas,
  idField,
  cargando,
  error,
  onReintentar,
  titulo,
  totalFiltrados,
  totalItems,
  hayFiltrosActivos,
  onLimpiarFiltros,
  pie,
}) {
  const renderCuerpo = () => {
    if (cargando) {
      return (
        <tr>
          <td colSpan={columnas.length}>
            <div className="admin-loading-row" role="status">
              <LoaderCircle size={20} className="admin-spin" />
              <span>Cargando registros...</span>
            </div>
          </td>
        </tr>
      );
    }

    if (error) {
      return (
        <tr>
          <td colSpan={columnas.length} style={{ padding: '3rem 1rem' }}>
            <div className="empty-state" role="alert">
              <div className="empty-state-icon" style={{ color: 'var(--danger)' }}>
                <TriangleAlert size={28} />
              </div>
              <h3 className="empty-state-title">No fue posible cargar los datos</h3>
              <p className="empty-state-desc">{error}</p>
              {onReintentar && (
                <button type="button" onClick={onReintentar} className="btn-action btn-action-primary" style={{ marginTop: '1rem' }}>
                  Reintentar
                </button>
              )}
            </div>
          </td>
        </tr>
      );
    }

    if (filas.length === 0) {
      return (
        <tr>
          <td colSpan={columnas.length} style={{ padding: '3.5rem 1rem' }}>
            <div className="empty-state">
              <div className="empty-state-icon">
                <Search size={28} />
              </div>
              <h3 className="empty-state-title">
                {hayFiltrosActivos ? 'No se encontraron registros' : 'Aún no hay registros'}
              </h3>
              <p className="empty-state-desc">
                {hayFiltrosActivos
                  ? 'Ningún registro coincide con la búsqueda o los filtros aplicados.'
                  : 'Use el botón "Agregar" para registrar el primero.'}
              </p>
              {hayFiltrosActivos && (
                <button type="button" onClick={onLimpiarFiltros} className="btn-action btn-action-primary" style={{ marginTop: '1rem' }}>
                  Restablecer filtros
                </button>
              )}
            </div>
          </td>
        </tr>
      );
    }

    return filas.map((fila) => (
      <tr key={fila[idField]}>
        {columnas.map((col) => (
          <td key={col.clave} style={{ textAlign: col.alineacion }}>
            {col.render ? col.render(fila) : fila[col.clave]}
          </td>
        ))}
      </tr>
    ));
  };

  return (
    <div className="table-card">
      <div className="admin-table-toolbar">
        <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
          <span style={{ fontWeight: 700, fontSize: '0.9rem', color: 'var(--text-main)' }}>{titulo}</span>
          {!cargando && !error && (
            <span className="admin-count-pill">
              {totalFiltrados} de {totalItems}
            </span>
          )}
        </div>
      </div>

      <div className="table-responsive">
        <table className="clinical-table">
          <thead>
            <tr>
              {columnas.map((col) => (
                <th key={col.clave} style={{ width: col.ancho, textAlign: col.alineacion }}>
                  {col.encabezado}
                </th>
              ))}
            </tr>
          </thead>
          <tbody aria-busy={cargando}>{renderCuerpo()}</tbody>
        </table>
      </div>

      {!cargando && !error && pie}
    </div>
  );
}

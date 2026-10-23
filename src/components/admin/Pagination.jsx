/**
 * Pagination — Pie de tabla con rango mostrado y navegación entre páginas.
 */
export default function Pagination({ pagina, totalPaginas, totalItems, tamanoPagina, onCambiarPagina, etiquetaItems = 'registros' }) {
  const desde = totalItems === 0 ? 0 : (pagina - 1) * tamanoPagina + 1;
  const hasta = Math.min(pagina * tamanoPagina, totalItems);
  const paginas = Array.from({ length: totalPaginas }, (_, i) => i + 1);

  return (
    <nav className="admin-pagination" aria-label="Paginación">
      <span>
        Mostrando <strong>{desde}–{hasta}</strong> de <strong>{totalItems}</strong> {etiquetaItems}
      </span>
      {totalPaginas > 1 && (
        <div className="admin-pagination-buttons">
          <button
            type="button"
            className="btn-action btn-action-secondary"
            onClick={() => onCambiarPagina(pagina - 1)}
            disabled={pagina === 1}
          >
            « Anterior
          </button>
          {paginas.map((numero) => (
            <button
              key={numero}
              type="button"
              className={`btn-action ${numero === pagina ? 'btn-action-primary' : 'btn-action-secondary'}`}
              onClick={() => onCambiarPagina(numero)}
              aria-current={numero === pagina ? 'page' : undefined}
            >
              {numero}
            </button>
          ))}
          <button
            type="button"
            className="btn-action btn-action-secondary"
            onClick={() => onCambiarPagina(pagina + 1)}
            disabled={pagina === totalPaginas}
          >
            Siguiente »
          </button>
        </div>
      )}
    </nav>
  );
}

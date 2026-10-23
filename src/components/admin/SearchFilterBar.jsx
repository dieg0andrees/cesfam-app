import { RotateCcw, Search } from 'lucide-react';

/**
 * SearchFilterBar — Búsqueda de texto libre + filtros tipo select + botón Limpiar.
 *
 * @param {object}   props
 * @param {string}   props.id              Prefijo para los ids de los inputs.
 * @param {string}   props.busqueda
 * @param {Function} props.onBusquedaChange
 * @param {string}   props.etiquetaBusqueda
 * @param {string}   [props.placeholder]
 * @param {Array<{clave: string, etiqueta: string, valor: string, opciones: {valor: string, etiqueta: string}[]}>} [props.filtros]
 * @param {Function} props.onFiltroChange  (clave, valor) => void
 * @param {Function} props.onLimpiar
 */
export default function SearchFilterBar({
  id,
  busqueda,
  onBusquedaChange,
  etiquetaBusqueda,
  placeholder,
  filtros = [],
  onFiltroChange,
  onLimpiar,
}) {
  return (
    <div className="search-card" style={{ margin: 0 }}>
      <div className="admin-filter-grid" style={{ '--admin-filter-count': filtros.length }}>
        <div className="form-group">
          <label className="form-label" htmlFor={`${id}-busqueda`}>
            {etiquetaBusqueda}
          </label>
          <div className="admin-search-input">
            <input
              id={`${id}-busqueda`}
              type="search"
              className="form-input"
              placeholder={placeholder}
              value={busqueda}
              onChange={(e) => onBusquedaChange(e.target.value)}
            />
            <Search size={16} />
          </div>
        </div>

        {filtros.map((filtro) => (
          <div className="form-group" key={filtro.clave}>
            <label className="form-label" htmlFor={`${id}-${filtro.clave}`}>
              {filtro.etiqueta}
            </label>
            <select
              id={`${id}-${filtro.clave}`}
              className="form-input"
              value={filtro.valor}
              onChange={(e) => onFiltroChange(filtro.clave, e.target.value)}
              style={{ cursor: 'pointer' }}
            >
              {filtro.opciones.map((opcion) => (
                <option key={opcion.valor} value={opcion.valor}>
                  {opcion.etiqueta}
                </option>
              ))}
            </select>
          </div>
        ))}

        <button
          type="button"
          onClick={onLimpiar}
          className="btn-search btn-search-clear"
          style={{ height: '42px' }}
          title="Restablecer búsqueda y filtros"
        >
          <RotateCcw size={15} />
          <span>Limpiar</span>
        </button>
      </div>
    </div>
  );
}

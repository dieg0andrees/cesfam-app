const ESTILOS = {
  // Códigos internos (ej. BOX-01, MED-001), como en CrudGenericView.
  codigo: {
    fontFamily: 'monospace',
    fontWeight: 700,
    fontSize: '0.825rem',
    color: 'var(--primary-dark)',
    backgroundColor: 'var(--primary-light)',
    padding: '0.2rem 0.45rem',
    borderRadius: '4px',
  },
  // Categorías o tipos de catálogo.
  categoria: {
    fontSize: '0.8rem',
    color: '#475569',
    backgroundColor: '#f1f5f9',
    padding: '0.25rem 0.6rem',
    borderRadius: 'var(--radius-sm)',
    border: '1px solid var(--border)',
    fontWeight: 500,
  },
};

/**
 * Chip — Etiqueta compacta para códigos o categorías en los listados.
 *   <Chip variante="codigo">BOX-01</Chip>
 *   <Chip variante="categoria">Laboratorio</Chip>
 */
export default function Chip({ variante = 'categoria', children }) {
  return <span style={{ ...ESTILOS[variante], whiteSpace: 'nowrap' }}>{children}</span>;
}

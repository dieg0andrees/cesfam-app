import { useState } from 'react';
import { Plus, Search, Send, X } from 'lucide-react';

const MAX_RESULTADOS = 8;
const MAX_MOTIVO = 255;

const normalizar = (texto) =>
  String(texto ?? '')
    .normalize('NFD')
    .replace(/\p{Diacritic}/gu, '')
    .toLowerCase();

const nuevaDerivacion = (destino) => ({
  id_destino: destino.id_destino,
  nombre: destino.nombre,
  tipo: destino.tipo,
  prioridad: 'normal',
  motivo: '',
});

/**
 * SelectorDerivaciones — Derivaciones estructuradas a partir del catálogo de destinos activos
 * (GET /derivaciones/destinos/, administrado desde el mantenedor de Destinos de derivación).
 *
 * @param {object[]} catalogo    Destinos activos.
 * @param {boolean}  cargando
 * @param {string}   [error]     Mensaje si no se pudo cargar el catálogo.
 * @param {object[]} derivados   Derivaciones: { id_destino, nombre, tipo, prioridad, motivo }
 * @param {Function} onChange    Recibe la nueva lista.
 */
export default function SelectorDerivaciones({ catalogo, cargando, error, derivados, onChange }) {
  const [busqueda, setBusqueda] = useState('');

  const termino = normalizar(busqueda.trim());
  const yaDerivados = new Set(derivados.map((d) => d.id_destino));
  const resultados = termino
    ? catalogo
        .filter((d) => !yaDerivados.has(d.id_destino) && normalizar(d.nombre).includes(termino))
        .slice(0, MAX_RESULTADOS)
    : [];

  const agregar = (destino) => {
    onChange([...derivados, nuevaDerivacion(destino)]);
    setBusqueda('');
  };

  const actualizar = (indice, campo, valor) =>
    onChange(derivados.map((d, i) => (i === indice ? { ...d, [campo]: valor } : d)));

  const quitar = (indice) => onChange(derivados.filter((_, i) => i !== indice));

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: '0.75rem' }}>
      {/* Buscador del catálogo */}
      <div style={{ position: 'relative' }}>
        <Search
          size={16}
          style={{ position: 'absolute', left: '0.85rem', top: '50%', transform: 'translateY(-50%)', color: 'var(--text-muted)', pointerEvents: 'none' }}
        />
        <input
          id="derivacion-buscar-destino"
          type="search"
          className="form-input"
          style={{ paddingLeft: '2.5rem' }}
          placeholder={cargando ? 'Cargando destinos de derivación...' : 'Buscar destino (Ej: nutrición, ARO, psicología)...'}
          value={busqueda}
          onChange={(e) => setBusqueda(e.target.value)}
          disabled={cargando || Boolean(error)}
          autoComplete="off"
        />

        {termino && (
          <div
            role="listbox"
            style={{
              position: 'absolute',
              top: 'calc(100% + 4px)',
              left: 0,
              right: 0,
              zIndex: 20,
              backgroundColor: 'var(--bg-card)',
              border: '1px solid var(--border)',
              borderRadius: 'var(--radius-md)',
              boxShadow: 'var(--shadow-premium)',
              maxHeight: '280px',
              overflowY: 'auto',
            }}
          >
            {resultados.length === 0 ? (
              <div style={{ padding: '0.85rem 1rem', fontSize: '0.85rem', color: 'var(--text-muted)' }}>
                No se encontró en el catálogo. Use el campo "Otras derivaciones" o pida al administrador que lo agregue.
              </div>
            ) : (
              resultados.map((d) => (
                <button
                  key={d.id_destino}
                  type="button"
                  role="option"
                  aria-selected="false"
                  onClick={() => agregar(d)}
                  style={{
                    display: 'flex',
                    alignItems: 'center',
                    gap: '0.6rem',
                    width: '100%',
                    padding: '0.65rem 1rem',
                    border: 'none',
                    borderBottom: '1px solid var(--border)',
                    background: 'none',
                    textAlign: 'left',
                    cursor: 'pointer',
                  }}
                  onMouseEnter={(e) => (e.currentTarget.style.backgroundColor = 'var(--primary-light)')}
                  onMouseLeave={(e) => (e.currentTarget.style.backgroundColor = 'transparent')}
                >
                  <Plus size={15} style={{ color: 'var(--primary)', flexShrink: 0 }} />
                  <span style={{ display: 'flex', flexDirection: 'column' }}>
                    <strong style={{ fontSize: '0.9rem', color: 'var(--text-main)' }}>{d.nombre}</strong>
                    <span style={{ fontSize: '0.75rem', color: 'var(--text-muted)' }}>
                      {d.tipo === 'externo' ? 'Externo' : 'Interno (CESFAM)'}
                    </span>
                  </span>
                </button>
              ))
            )}
          </div>
        )}
      </div>

      {error && <span style={{ fontSize: '0.8rem', color: '#b91c1c', fontWeight: 500 }}>{error}</span>}

      {/* Derivaciones agregadas */}
      {derivados.length === 0 ? (
        <span style={{ fontSize: '0.85rem', color: 'var(--text-muted)' }}>No se han agregado derivaciones.</span>
      ) : (
        derivados.map((d, i) => (
          <div
            key={d.id_destino}
            style={{
              border: `1px solid ${d.prioridad === 'urgente' ? 'var(--danger)' : 'var(--border)'}`,
              borderRadius: 'var(--radius-md)',
              padding: '0.85rem 1rem',
              backgroundColor: d.prioridad === 'urgente' ? 'var(--danger-light)' : '#f8fafc',
              display: 'flex',
              flexDirection: 'column',
              gap: '0.75rem',
            }}
          >
            <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: '0.5rem', flexWrap: 'wrap' }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
                <Send size={16} style={{ color: 'var(--primary)' }} />
                <strong style={{ fontSize: '0.9rem' }}>{d.nombre}</strong>
                <span style={{ fontSize: '0.75rem', color: 'var(--text-muted)' }}>
                  {d.tipo === 'externo' ? 'Externo' : 'Interno'}
                </span>
              </div>
              <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
                <select
                  className="form-input"
                  style={{ width: 'auto', padding: '0.3rem 0.6rem', fontSize: '0.85rem', cursor: 'pointer' }}
                  aria-label={`Prioridad de la derivación a ${d.nombre}`}
                  value={d.prioridad}
                  onChange={(e) => actualizar(i, 'prioridad', e.target.value)}
                >
                  <option value="normal">Prioridad normal</option>
                  <option value="urgente">Urgente</option>
                </select>
                <button
                  type="button"
                  className="btn-action btn-action-danger"
                  style={{ padding: '0.25rem 0.5rem' }}
                  onClick={() => quitar(i)}
                  title={`Quitar la derivación a ${d.nombre}`}
                >
                  <X size={14} />
                  <span>Quitar</span>
                </button>
              </div>
            </div>

            <div style={{ display: 'flex', flexDirection: 'column', gap: '0.25rem' }}>
              <input
                className="form-input"
                aria-label={`Motivo de la derivación a ${d.nombre}`}
                placeholder="Motivo * (Ej: PA 150/100 en dos tomas; evaluar preeclampsia)"
                value={d.motivo}
                onChange={(e) => actualizar(i, 'motivo', e.target.value)}
                maxLength={MAX_MOTIVO}
              />
              <span style={{ fontSize: '0.72rem', color: 'var(--text-muted)', textAlign: 'right' }}>
                {d.motivo.length} / {MAX_MOTIVO}
              </span>
            </div>
          </div>
        ))
      )}
    </div>
  );
}

import { useState } from 'react';
import { Pill, Plus, Search, X } from 'lucide-react';

// Sugerencias para el campo frecuencia (se puede escribir otra).
const FRECUENCIAS_SUGERIDAS = ['Cada 6 horas', 'Cada 8 horas', 'Cada 12 horas', 'Cada 24 horas', 'Dosis única', 'Según necesidad'];

const MAX_RESULTADOS = 8;

const normalizar = (texto) =>
  String(texto ?? '')
    .normalize('NFD')
    .replace(/\p{Diacritic}/gu, '')
    .toLowerCase();

/** Línea vacía de la receta para un fármaco del catálogo. */
const nuevaLineaReceta = (farmaco) => ({
  id_farmaco: farmaco.id_farmaco,
  nombre: farmaco.nombre,
  presentacion: farmaco.presentacion || farmaco.forma_farmaceutica || '',
  dosis: '',
  frecuencia: '',
  duracion: '',
  instrucciones: '',
});

/**
 * SelectorFarmacos — Receta estructurada a partir del catálogo de fármacos activos
 * (GET /recetas/farmacos/, administrado desde el mantenedor de Fármacos del portal admin).
 *
 * @param {object[]} catalogo    Fármacos activos.
 * @param {boolean}  cargando
 * @param {string}   [error]     Mensaje si no se pudo cargar el catálogo.
 * @param {object[]} recetados   Líneas de la receta:
 *   { id_farmaco, nombre, presentacion, dosis, frecuencia, duracion, instrucciones }
 * @param {Function} onChange    Recibe la nueva lista de líneas.
 */
export default function SelectorFarmacos({ catalogo, cargando, error, recetados, onChange }) {
  const [busqueda, setBusqueda] = useState('');

  const termino = normalizar(busqueda.trim());
  const yaRecetados = new Set(recetados.map((r) => r.id_farmaco));
  const resultados = termino
    ? catalogo
        .filter(
          (f) =>
            !yaRecetados.has(f.id_farmaco) &&
            (normalizar(f.nombre).includes(termino) || normalizar(f.principio_activo).includes(termino))
        )
        .slice(0, MAX_RESULTADOS)
    : [];

  const agregar = (farmaco) => {
    onChange([...recetados, nuevaLineaReceta(farmaco)]);
    setBusqueda('');
  };

  const actualizar = (indice, campo, valor) =>
    onChange(recetados.map((linea, i) => (i === indice ? { ...linea, [campo]: valor } : linea)));

  const quitar = (indice) => onChange(recetados.filter((_, i) => i !== indice));

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: '0.75rem' }}>
      {/* Buscador del catálogo */}
      <div style={{ position: 'relative' }}>
        <Search
          size={16}
          style={{ position: 'absolute', left: '0.85rem', top: '50%', transform: 'translateY(-50%)', color: 'var(--text-muted)', pointerEvents: 'none' }}
        />
        <input
          id="receta-buscar-farmaco"
          type="search"
          className="form-input"
          style={{ paddingLeft: '2.5rem' }}
          placeholder={cargando ? 'Cargando catálogo de fármacos...' : 'Buscar fármaco por nombre o principio activo (Ej: fólico, ferroso)...'}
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
                No se encontró en el catálogo. Use el campo "Otros medicamentos" o pida al administrador que lo agregue.
              </div>
            ) : (
              resultados.map((f) => (
                <button
                  key={f.id_farmaco}
                  type="button"
                  role="option"
                  aria-selected="false"
                  onClick={() => agregar(f)}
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
                    <strong style={{ fontSize: '0.9rem', color: 'var(--text-main)' }}>{f.nombre}</strong>
                    {(f.presentacion || f.forma_farmaceutica || f.principio_activo) && (
                      <span style={{ fontSize: '0.75rem', color: 'var(--text-muted)' }}>
                        {[f.presentacion || f.forma_farmaceutica, f.principio_activo].filter(Boolean).join(' · ')}
                      </span>
                    )}
                  </span>
                </button>
              ))
            )}
          </div>
        )}
      </div>

      {error && <span style={{ fontSize: '0.8rem', color: '#b91c1c', fontWeight: 500 }}>{error}</span>}

      {/* Fármacos recetados */}
      {recetados.length === 0 ? (
        <span style={{ fontSize: '0.85rem', color: 'var(--text-muted)' }}>No se han agregado medicamentos a la receta.</span>
      ) : (
        recetados.map((linea, i) => (
          <div
            key={linea.id_farmaco}
            style={{
              border: '1px solid var(--border)',
              borderRadius: 'var(--radius-md)',
              padding: '0.85rem 1rem',
              backgroundColor: '#f8fafc',
              display: 'flex',
              flexDirection: 'column',
              gap: '0.75rem',
            }}
          >
            <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: '0.5rem' }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
                <Pill size={16} style={{ color: 'var(--accent)' }} />
                <strong style={{ fontSize: '0.9rem' }}>{linea.nombre}</strong>
                {linea.presentacion && (
                  <span style={{ fontSize: '0.75rem', color: 'var(--text-muted)' }}>{linea.presentacion}</span>
                )}
              </div>
              <button
                type="button"
                className="btn-action btn-action-danger"
                style={{ padding: '0.25rem 0.5rem' }}
                onClick={() => quitar(i)}
                title={`Quitar ${linea.nombre} de la receta`}
              >
                <X size={14} />
                <span>Quitar</span>
              </button>
            </div>

            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(150px, 1fr))', gap: '0.75rem' }}>
              <input
                className="form-input"
                aria-label={`Dosis de ${linea.nombre}`}
                placeholder="Dosis * (Ej: 1 comprimido)"
                value={linea.dosis}
                onChange={(e) => actualizar(i, 'dosis', e.target.value)}
                maxLength={100}
              />
              <input
                className="form-input"
                aria-label={`Frecuencia de ${linea.nombre}`}
                placeholder="Frecuencia * (Ej: cada 24 horas)"
                list="receta-frecuencias"
                value={linea.frecuencia}
                onChange={(e) => actualizar(i, 'frecuencia', e.target.value)}
                maxLength={100}
              />
              <input
                className="form-input"
                aria-label={`Duración de ${linea.nombre}`}
                placeholder="Duración * (Ej: 30 días)"
                value={linea.duracion}
                onChange={(e) => actualizar(i, 'duracion', e.target.value)}
                maxLength={100}
              />
              <input
                className="form-input"
                aria-label={`Indicaciones de ${linea.nombre}`}
                placeholder="Indicaciones (opcional)"
                value={linea.instrucciones}
                onChange={(e) => actualizar(i, 'instrucciones', e.target.value)}
              />
            </div>
          </div>
        ))
      )}

      <datalist id="receta-frecuencias">
        {FRECUENCIAS_SUGERIDAS.map((f) => (
          <option key={f} value={f} />
        ))}
      </datalist>
    </div>
  );
}

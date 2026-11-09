import { useEffect, useState } from 'react';
import { Pencil, Plus, Trash2 } from 'lucide-react';
import { apiClient } from '../../api/axiosConfig';

// Plantillas base (las que traía la consulta): disponibles para todas las matronas, no se editan.
const PLANTILLAS_BASE = [
  {
    clave: 'ingreso_maternal',
    nombre: 'Ingreso Maternal / Control Prenatal',
    contenido: 'Gestante acude a control.\n- Antecedentes Mórbidos: \n- Antecedentes Quirúrgicos: \n- Hábitos: \n- Alergias: \n- Fármacos: ',
  },
  {
    clave: 'control_ginecologico',
    nombre: 'Control Ginecológico',
    contenido: 'Paciente acude a control ginecológico.\n- FUR: \n- MAC actual: \n- PAP: \n- Mamografía: ',
  },
];

const MAX_NOMBRE = 50;
const MAX_CONTENIDO = 5000;

const mensajeDeError = (err, porDefecto) => {
  const detail = err?.response?.data?.detail;
  if (typeof detail === 'string') return detail;
  if (Array.isArray(detail)) return detail.map((d) => String(d.msg).replace(/^Value error,\s*/, '')).join(' · ');
  return porDefecto;
};

/**
 * PlantillasAnamnesis — Selector de plantillas de la pestaña Anamnesis.
 *
 * - "Plantillas base": las 2 de siempre (fijas).
 * - "Mis plantillas": plantillas personales de la matrona (/plantillas-anamnesis/),
 *   que puede crear, editar y eliminar desde aquí.
 * Al elegir una plantilla, si ya hay texto escrito se pide confirmación antes de reemplazarlo.
 *
 * @param {string}   texto     Texto actual de la anamnesis.
 * @param {Function} onAplicar Recibe el contenido de la plantilla elegida.
 * @param {Function} onAviso   Muestra un mensaje (toast de la consulta).
 */
export default function PlantillasAnamnesis({ texto, onAplicar, onAviso }) {
  const [plantillas, setPlantillas] = useState([]);
  const [errorCarga, setErrorCarga] = useState('');
  const [seleccion, setSeleccion] = useState(''); // 'base:<clave>' | 'mia:<id>' | ''

  // Formulario de crear / editar: null | { id_plantilla?, nombre, contenido }
  const [formulario, setFormulario] = useState(null);
  const [errorFormulario, setErrorFormulario] = useState('');
  const [guardando, setGuardando] = useState(false);

  useEffect(() => {
    let isMounted = true;
    apiClient
      .get('/plantillas-anamnesis/')
      .then((response) => {
        if (isMounted) setPlantillas(response.data);
      })
      .catch((err) => {
        console.error('[PlantillasAnamnesis] Error al cargar plantillas:', err);
        if (isMounted) setErrorCarga('No se pudieron cargar sus plantillas.');
      });
    return () => {
      isMounted = false;
    };
  }, []);

  const plantillaPropia = seleccion.startsWith('mia:')
    ? plantillas.find((p) => `mia:${p.id_plantilla}` === seleccion)
    : null;

  const contenidoDe = (valor) => {
    if (valor.startsWith('base:')) return PLANTILLAS_BASE.find((p) => `base:${p.clave}` === valor)?.contenido;
    if (valor.startsWith('mia:')) return plantillas.find((p) => `mia:${p.id_plantilla}` === valor)?.contenido;
    return undefined;
  };

  const elegir = (valor) => {
    const contenido = contenidoDe(valor);
    if (!contenido) {
      setSeleccion(valor);
      return;
    }
    if (texto.trim() && texto !== contenido && !window.confirm('¿Reemplazar el texto actual de la anamnesis por la plantilla seleccionada? Lo escrito se perderá.')) {
      return; // se mantiene la selección anterior
    }
    setSeleccion(valor);
    onAplicar(contenido);
  };

  const abrirNueva = () => {
    setErrorFormulario('');
    // Se propone el texto actual para guardarlo como plantilla.
    setFormulario({ nombre: '', contenido: texto });
  };

  const abrirEditar = () => {
    setErrorFormulario('');
    setFormulario({ ...plantillaPropia });
  };

  const guardar = async () => {
    const nombre = formulario.nombre.trim();
    const contenido = formulario.contenido.trim();
    if (!nombre || !contenido) {
      setErrorFormulario('El nombre y el contenido son obligatorios.');
      return;
    }

    setGuardando(true);
    setErrorFormulario('');
    try {
      const datos = { nombre, contenido };
      const { data } = formulario.id_plantilla
        ? await apiClient.put(`/plantillas-anamnesis/${formulario.id_plantilla}`, datos)
        : await apiClient.post('/plantillas-anamnesis/', datos);

      setPlantillas((actuales) =>
        [...actuales.filter((p) => p.id_plantilla !== data.id_plantilla), data].sort((a, b) =>
          a.nombre.localeCompare(b.nombre, 'es')
        )
      );
      setSeleccion(`mia:${data.id_plantilla}`);
      setFormulario(null);
      onAviso(formulario.id_plantilla ? `✅ Plantilla "${data.nombre}" actualizada.` : `✅ Plantilla "${data.nombre}" creada.`);
    } catch (err) {
      setErrorFormulario(mensajeDeError(err, 'No fue posible guardar la plantilla.'));
    } finally {
      setGuardando(false);
    }
  };

  const eliminar = async () => {
    if (!window.confirm(`¿Eliminar definitivamente la plantilla "${plantillaPropia.nombre}"? Las atenciones ya registradas no cambian.`)) {
      return;
    }
    try {
      await apiClient.delete(`/plantillas-anamnesis/${plantillaPropia.id_plantilla}`);
      setPlantillas((actuales) => actuales.filter((p) => p.id_plantilla !== plantillaPropia.id_plantilla));
      setSeleccion('');
      onAviso(`🗑️ Plantilla "${plantillaPropia.nombre}" eliminada.`);
    } catch (err) {
      onAviso(`✕ ${mensajeDeError(err, 'No fue posible eliminar la plantilla.')}`);
    }
  };

  const botonChico = { padding: '0.35rem 0.6rem', fontSize: '0.8rem' };

  return (
    <>
      <div style={{ display: 'flex', alignItems: 'center', gap: '0.4rem', flexWrap: 'wrap' }}>
        <select
          className="form-input"
          style={{ width: 'auto', padding: '0.35rem 0.75rem', fontSize: '0.85rem' }}
          value={seleccion}
          onChange={(e) => elegir(e.target.value)}
          aria-label="Plantilla de anamnesis"
        >
          <option value="">Seleccionar plantilla rápida...</option>
          <optgroup label="Plantillas base">
            {PLANTILLAS_BASE.map((p) => (
              <option key={p.clave} value={`base:${p.clave}`}>
                {p.nombre}
              </option>
            ))}
          </optgroup>
          <optgroup label={errorCarga ? 'Mis plantillas (no disponibles)' : 'Mis plantillas'}>
            {plantillas.length === 0 ? (
              <option value="" disabled>
                {errorCarga || 'Aún no tiene plantillas propias'}
              </option>
            ) : (
              plantillas.map((p) => (
                <option key={p.id_plantilla} value={`mia:${p.id_plantilla}`}>
                  {p.nombre}
                </option>
              ))
            )}
          </optgroup>
        </select>

        <button type="button" className="btn-action btn-action-secondary" style={botonChico} onClick={abrirNueva} title="Crear una plantilla (propone el texto actual)">
          <Plus size={14} />
          <span>Nueva</span>
        </button>
        <button
          type="button"
          className="btn-action btn-action-secondary"
          style={botonChico}
          onClick={abrirEditar}
          disabled={!plantillaPropia}
          title={plantillaPropia ? `Editar "${plantillaPropia.nombre}"` : 'Seleccione una de sus plantillas para editarla'}
        >
          <Pencil size={14} />
          <span>Editar</span>
        </button>
        <button
          type="button"
          className="btn-action btn-action-danger"
          style={botonChico}
          onClick={eliminar}
          disabled={!plantillaPropia}
          title={plantillaPropia ? `Eliminar "${plantillaPropia.nombre}"` : 'Seleccione una de sus plantillas para eliminarla'}
        >
          <Trash2 size={14} />
          <span>Eliminar</span>
        </button>
      </div>

      {formulario && (
        <div className="modal-overlay">
          <div className="modal-container" style={{ width: '600px' }} role="dialog" aria-modal="true" aria-labelledby="plantilla-modal-titulo">
            <div className="modal-header">
              <h3 className="modal-title" id="plantilla-modal-titulo">
                {formulario.id_plantilla ? 'Editar plantilla de anamnesis' : 'Nueva plantilla de anamnesis'}
              </h3>
              <button className="btn-modal-close" onClick={() => setFormulario(null)} disabled={guardando}>
                &times;
              </button>
            </div>
            <div className="modal-body" style={{ display: 'flex', flexDirection: 'column', gap: '1rem', maxHeight: '60vh' }}>
              {errorFormulario && (
                <div className="login-error-banner" role="alert" style={{ margin: 0 }}>
                  <span>{errorFormulario}</span>
                </div>
              )}
              <div className="form-group">
                <label className="form-label" htmlFor="plantilla-nombre">Nombre</label>
                <input
                  id="plantilla-nombre"
                  className="form-input"
                  value={formulario.nombre}
                  onChange={(e) => setFormulario({ ...formulario, nombre: e.target.value })}
                  maxLength={MAX_NOMBRE}
                  placeholder="Ej: Control de puerperio"
                  autoFocus
                />
              </div>
              <div className="form-group">
                <label className="form-label" htmlFor="plantilla-contenido">
                  Contenido ({formulario.contenido.length} / {MAX_CONTENIDO})
                </label>
                <textarea
                  id="plantilla-contenido"
                  className="form-input"
                  rows={10}
                  value={formulario.contenido}
                  onChange={(e) => setFormulario({ ...formulario, contenido: e.target.value })}
                  maxLength={MAX_CONTENIDO}
                  placeholder={'Ej:\n- FUR: \n- Antecedentes mórbidos: '}
                  style={{ resize: 'vertical', lineHeight: 1.5 }}
                />
              </div>
            </div>
            <div className="modal-footer">
              <button type="button" className="btn-back" style={{ margin: 0, fontSize: '0.85rem' }} onClick={() => setFormulario(null)} disabled={guardando}>
                Cancelar
              </button>
              <button type="button" className="btn-action btn-action-primary" style={{ fontSize: '0.85rem', padding: '0.5rem 1.25rem' }} onClick={guardar} disabled={guardando}>
                {guardando ? 'Guardando...' : 'Guardar plantilla'}
              </button>
            </div>
          </div>
        </div>
      )}
    </>
  );
}

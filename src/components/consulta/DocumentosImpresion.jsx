import { createPortal } from 'react-dom';
import { calcularEdad } from '../../utils/dateUtils';

/**
 * Hojas que se imprimen al finalizar la consulta (receta, orden de exámenes y
 * derivaciones). No se ven en pantalla: al imprimir, index.css oculta la app y
 * muestra sólo esta zona, con una hoja por documento.
 *
 * Se monta directamente en <body> (portal) para poder ocultar todo lo demás.
 * Usa los datos ya cargados en la consulta, así que también funciona sin conexión.
 *
 * @param {object[]} documentos  Documentos a imprimir (ver armarDocumentos).
 * @param {object}   cesfam      { nombre_cesfam, direccion, telefono, correo_contacto }
 * @param {object}   paciente    Paciente de la cita.
 * @param {object}   profesional Profesional de la cita.
 * @param {string}   diagnostico Diagnóstico principal.
 * @param {Date}     fecha       Fecha de la atención.
 * @param {string}   folio       Identificador de la atención (para rastrear el documento).
 */
export default function DocumentosImpresion({ documentos, cesfam, paciente, profesional, diagnostico, fecha, folio }) {
  if (!documentos?.length) return null;

  return createPortal(
    <div className="zona-impresion" aria-hidden="true">
      {documentos.map((doc) => (
        <section key={doc.clave} className="hoja-impresion">
          <Encabezado cesfam={cesfam} titulo={doc.titulo} fecha={fecha} folio={folio} />
          <DatosPaciente paciente={paciente} />

          {doc.tipo === 'receta' && <CuerpoReceta doc={doc} diagnostico={diagnostico} />}
          {doc.tipo === 'examenes' && <CuerpoExamenes doc={doc} diagnostico={diagnostico} />}
          {doc.tipo === 'derivacion' && <CuerpoDerivacion doc={doc} diagnostico={diagnostico} />}

          <Firma profesional={profesional} />
        </section>
      ))}
    </div>,
    document.body
  );
}

function Encabezado({ cesfam, titulo, fecha, folio }) {
  return (
    <header className="impresion-encabezado">
      <div>
        <div className="impresion-cesfam">{cesfam?.nombre_cesfam || 'CESFAM'}</div>
        {cesfam?.direccion && <div className="impresion-detalle">{cesfam.direccion}</div>}
        {cesfam?.telefono && <div className="impresion-detalle">Teléfono: {cesfam.telefono}</div>}
        {cesfam?.correo_contacto && <div className="impresion-detalle">Correo: {cesfam.correo_contacto}</div>}
      </div>
      <div className="impresion-derecha">
        <div className="impresion-detalle">
          {fecha.toLocaleDateString('es-CL', { day: '2-digit', month: 'long', year: 'numeric' })}
        </div>
        {folio && <div className="impresion-detalle">N° atención: {folio}</div>}
      </div>
      <h1 className="impresion-titulo">{titulo}</h1>
    </header>
  );
}

function DatosPaciente({ paciente }) {
  return (
    <table className="impresion-datos">
      <tbody>
        <tr>
          <th>Paciente</th>
          <td>{paciente ? `${paciente.nombres} ${paciente.apellidos}` : '—'}</td>
          <th>RUT</th>
          <td>{paciente?.rut || '—'}</td>
        </tr>
        <tr>
          <th>Edad</th>
          <td>{paciente?.fecha_nacimiento ? calcularEdad(paciente.fecha_nacimiento) : '—'}</td>
          <th>Previsión</th>
          <td>{paciente?.prevision?.nombre || '—'}</td>
        </tr>
      </tbody>
    </table>
  );
}

function Diagnostico({ diagnostico, etiqueta = 'Diagnóstico' }) {
  if (!diagnostico) return null;
  return (
    <p className="impresion-parrafo">
      <strong>{etiqueta}:</strong> {diagnostico}
    </p>
  );
}

function CuerpoReceta({ doc, diagnostico }) {
  return (
    <div className="impresion-cuerpo">
      <Diagnostico diagnostico={diagnostico} />
      {doc.farmacos.length > 0 && (
        <ol className="impresion-lista">
          {doc.farmacos.map((f, i) => (
            <li key={`${f.id_farmaco}-${i}`}>
              <strong>
                {f.nombre}
                {f.presentacion ? ` (${f.presentacion})` : ''}
              </strong>
              <div>
                {[f.dosis, f.frecuencia, f.duracion ? `por ${f.duracion}` : null]
                  .map((v) => (v || '').trim())
                  .filter(Boolean)
                  .join(' · ')}
              </div>
              {f.instrucciones?.trim() && <div className="impresion-nota">{f.instrucciones.trim()}</div>}
            </li>
          ))}
        </ol>
      )}
      {doc.otrosMedicamentos && <Bloque titulo="Otros medicamentos" texto={doc.otrosMedicamentos} />}
      {doc.indicaciones && <Bloque titulo="Indicaciones" texto={doc.indicaciones} />}
    </div>
  );
}

function CuerpoExamenes({ doc, diagnostico }) {
  return (
    <div className="impresion-cuerpo">
      <Diagnostico diagnostico={diagnostico} etiqueta="Hipótesis diagnóstica" />
      {doc.examenes.length > 0 && (
        <>
          <p className="impresion-parrafo">
            <strong>Exámenes solicitados:</strong>
          </p>
          <ul className="impresion-lista impresion-casillas">
            {doc.examenes.map((t) => (
              <li key={t.id_tipo_examen}>{t.nombre}</li>
            ))}
          </ul>
        </>
      )}
      {doc.otrosExamenes && <Bloque titulo="Otros exámenes / indicaciones" texto={doc.otrosExamenes} />}
    </div>
  );
}

function CuerpoDerivacion({ doc, diagnostico }) {
  return (
    <div className="impresion-cuerpo">
      {doc.destino && (
        <p className="impresion-parrafo">
          <strong>Se deriva a:</strong> {doc.destino}
          {doc.tipoDestino ? ` (${doc.tipoDestino === 'externo' ? 'externo' : 'interno'})` : ''}
        </p>
      )}
      {doc.prioridad && (
        <p className="impresion-parrafo">
          <strong>Prioridad:</strong>{' '}
          {doc.prioridad === 'urgente' ? <span className="impresion-urgente">URGENTE</span> : 'Normal'}
        </p>
      )}
      <Diagnostico diagnostico={diagnostico} />
      <Bloque titulo={doc.destino ? 'Motivo de la derivación' : 'Derivaciones'} texto={doc.motivo} />
    </div>
  );
}

function Bloque({ titulo, texto }) {
  return (
    <div className="impresion-bloque">
      <strong>{titulo}:</strong>
      <div className="impresion-texto">{texto}</div>
    </div>
  );
}

function Firma({ profesional }) {
  return (
    <footer className="impresion-firma">
      <div className="impresion-linea-firma" />
      <div>{profesional ? `${profesional.nombres} ${profesional.apellidos}` : 'Profesional tratante'}</div>
      {profesional?.rut && <div className="impresion-detalle">RUT {profesional.rut}</div>}
      <div className="impresion-detalle">{profesional?.especialidad?.nombre || 'Matrona'}</div>
    </footer>
  );
}

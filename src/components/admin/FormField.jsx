/**
 * FormField — Etiqueta, control, ayuda y mensaje de error de un campo de formulario.
 * El mensaje de error usa el id `${htmlFor}-error` para enlazarlo con aria-describedby.
 */
export default function FormField({ etiqueta, htmlFor, requerido = false, error, ayuda, className = '', children }) {
  return (
    <div className={`form-group ${className}`}>
      <label className="form-label" htmlFor={htmlFor}>
        {etiqueta}
        {requerido && (
          <span className="admin-required" aria-hidden="true">
            *
          </span>
        )}
      </label>
      {children}
      {error ? (
        <span id={`${htmlFor}-error`} className="admin-field-error">
          {error}
        </span>
      ) : (
        ayuda && <span className="admin-field-hint">{ayuda}</span>
      )}
    </div>
  );
}

/**
 * Props comunes para un input/select/textarea dentro de <FormField>,
 * según su estado de error.
 *   <input {...propsDeCampo('estado-nombre', errores.nombre)} value={...} onChange={...} />
 */
export function propsDeCampo(id, error) {
  return {
    id,
    className: `form-input ${error ? 'admin-input-error' : ''}`,
    'aria-invalid': Boolean(error),
    'aria-describedby': error ? `${id}-error` : undefined,
  };
}

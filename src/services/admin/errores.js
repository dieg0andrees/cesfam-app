/**
 * errores.js — Traduce errores de axios/FastAPI a un mensaje legible.
 *
 * Formatos soportados:
 *   - { response: { data: { detail: 'texto' } } }          → 400 / 404 / 409 de FastAPI
 *   - { response: { data: { detail: [{ loc, msg }, ...] } } } → 422 de validación Pydantic
 *   - Error de red sin response                              → servidor no disponible
 */

// Pydantic antepone "Value error, " a los mensajes propios de los validadores del backend.
const limpiarMensaje = (msg) => String(msg ?? '').replace(/^Value error,\s*/, '');

export function obtenerMensajeError(error, mensajePorDefecto = 'Ocurrió un error inesperado. Intente nuevamente.') {
  const detail = error?.response?.data?.detail;

  if (typeof detail === 'string' && detail.trim()) return detail;

  if (Array.isArray(detail) && detail.length > 0) {
    return detail
      .map((d) => {
        const campo = Array.isArray(d.loc) ? d.loc[d.loc.length - 1] : null;
        // "body" indica una validación de todo el formulario, no de un campo puntual.
        return campo && campo !== 'body' ? `${campo}: ${limpiarMensaje(d.msg)}` : limpiarMensaje(d.msg);
      })
      .join(' · ');
  }

  if (error?.request && !error?.response) {
    return 'No fue posible conectar con el servidor. Verifique su conexión.';
  }

  return mensajePorDefecto;
}

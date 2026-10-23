import { useCallback, useMemo, useRef, useState } from 'react';
import { CircleCheck, TriangleAlert, X } from 'lucide-react';
import { ToastContext } from './toastContext';

const DURACION_MS = 4500;

/**
 * ToastProvider — Pila de notificaciones (éxito / error) en la esquina superior derecha.
 * Estilo tomado del toast de AdminLayout (mockup).
 */
export default function ToastProvider({ children }) {
  const [toasts, setToasts] = useState([]);
  const siguienteId = useRef(1);

  const cerrar = useCallback((id) => {
    setToasts((actuales) => actuales.filter((t) => t.id !== id));
  }, []);

  const mostrar = useCallback(
    (tipo, mensaje) => {
      const id = siguienteId.current++;
      setToasts((actuales) => [...actuales, { id, tipo, mensaje }]);
      setTimeout(() => cerrar(id), DURACION_MS);
    },
    [cerrar]
  );

  const valor = useMemo(
    () => ({
      mostrarExito: (mensaje) => mostrar('exito', mensaje),
      mostrarError: (mensaje) => mostrar('error', mensaje),
    }),
    [mostrar]
  );

  return (
    <ToastContext.Provider value={valor}>
      {children}
      <div className="admin-toast-stack" aria-live="polite">
        {toasts.map((toast) => (
          <div
            key={toast.id}
            className={`admin-toast ${toast.tipo === 'error' ? 'error' : ''}`}
            role={toast.tipo === 'error' ? 'alert' : 'status'}
          >
            {toast.tipo === 'error' ? (
              <TriangleAlert size={18} color="var(--danger)" style={{ flexShrink: 0 }} />
            ) : (
              <CircleCheck size={18} color="var(--success)" style={{ flexShrink: 0 }} />
            )}
            <span>{toast.mensaje}</span>
            <button
              type="button"
              className="admin-toast-close"
              onClick={() => cerrar(toast.id)}
              aria-label="Cerrar notificación"
            >
              <X size={16} />
            </button>
          </div>
        ))}
      </div>
    </ToastContext.Provider>
  );
}

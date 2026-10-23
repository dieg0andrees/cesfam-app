import { createContext, useContext } from 'react';

export const ToastContext = createContext(null);

/**
 * useToast — Muestra notificaciones del portal de administración.
 *   const { mostrarExito, mostrarError } = useToast();
 */
export function useToast() {
  const contexto = useContext(ToastContext);
  if (!contexto) {
    throw new Error('useToast debe usarse dentro de <ToastProvider>.');
  }
  return contexto;
}

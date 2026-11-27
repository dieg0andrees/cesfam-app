/* eslint-disable react-refresh/only-export-components */
import { createContext, useCallback, useContext, useEffect, useState } from 'react';
import { apiClient } from '../api/axiosConfig';
import { useAuth } from './AuthContext';

/**
 * Contexto compartido con los parámetros del CESFAM (nombre, contacto y horario).
 *
 * - Para Administrador consulta GET /api/v1/admin/parametros.
 * - Para Matrona y Secretaria consulta GET /catalogos/cesfam/ (también cacheado offline).
 * - Cuando el administrador guarda cambios en ParametrosCesfamPage, actualiza el
 *   estado en memoria para que el encabezado se refleje de inmediato.
 */
const CesfamContext = createContext({
  parametros: null,
  setParametros: () => {},
  recargarParametros: () => Promise.resolve(null),
});

export function CesfamProvider({ children }) {
  const { user, isAuthenticated } = useAuth();
  const [parametros, setParametros] = useState(null);

  const rol = (user?.rol || user?.role || '').toLowerCase();
  const esAdmin = rol === 'admin' || rol === 'administrador';
  const esPaciente = rol === 'paciente';
  const endpoint = esAdmin
    ? '/api/v1/admin/parametros'
    : esPaciente
    ? '/mi-salud/cesfam'
    : '/catalogos/cesfam/';

  const recargarParametros = useCallback(async () => {
    if (!isAuthenticated) return null;
    try {
      const res = await apiClient.get(endpoint);
      if (res?.data) {
        setParametros(res.data);
        return res.data;
      }
    } catch {
      // Sin conexión sin caché o error transitorio: las vistas usan sus respaldos locales.
    }
    return null;
  }, [isAuthenticated, endpoint]);

  useEffect(() => {
    if (!isAuthenticated) return;
    let vigente = true;
    apiClient
      .get(endpoint)
      .then((res) => {
        if (vigente && res?.data) setParametros(res.data);
      })
      .catch(() => {
        // Respaldo silencioso en las vistas consumidoras.
      });
    return () => {
      vigente = false;
    };
  }, [isAuthenticated, endpoint]);

  const valor = {
    parametros: isAuthenticated ? parametros : null,
    setParametros,
    recargarParametros,
  };

  return <CesfamContext.Provider value={valor}>{children}</CesfamContext.Provider>;
}

export function useCesfam() {
  return useContext(CesfamContext);
}

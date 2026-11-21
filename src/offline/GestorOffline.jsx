import { useEffect, useRef } from 'react';
import { useAuth } from '../context/AuthContext';
import { refrescarContadores } from './adaptadorOffline';
import { actualizarEstado, marcarSinConexion, useEstadoOffline } from './estado';
import {
  comprobarConexion,
  descargarDatosDelDia,
  guardarPerfilOffline,
  leerUltimaDescarga,
} from './sincronizacion';

const PING_MS = 25 * 1000;
const DESCARGA_MS = 15 * 60 * 1000;

/**
 * Activa el modo sin conexión mientras hay sesión de matrona (sin interfaz):
 * revisa la conexión, descarga los datos del día y envía lo pendiente al volver.
 */
export default function GestorOffline() {
  const { user } = useAuth();
  const esMatrona = user?.rol === 'matrona';
  const { enLinea } = useEstadoOffline();
  const enLineaAnterior = useRef(enLinea);

  useEffect(() => {
    if (!esMatrona) {
      actualizarEstado({ activo: false });
      return undefined;
    }
    let vigente = true;
    actualizarEstado({ activo: true, idProfesional: user.id_profesional ?? null });
    if (!user.sinConexion) guardarPerfilOffline(user);

    (async () => {
      const ultima = await leerUltimaDescarga();
      if (!vigente) return;
      actualizarEstado({ ultimaDescarga: ultima });
      await refrescarContadores();
      if (vigente && (await comprobarConexion())) descargarDatosDelDia();
    })();

    const ping = setInterval(comprobarConexion, PING_MS);
    const descarga = setInterval(descargarDatosDelDia, DESCARGA_MS);
    const alVolverVisible = () => {
      if (document.visibilityState === 'visible') comprobarConexion();
    };
    window.addEventListener('online', comprobarConexion);
    window.addEventListener('offline', marcarSinConexion);
    document.addEventListener('visibilitychange', alVolverVisible);

    return () => {
      vigente = false;
      clearInterval(ping);
      clearInterval(descarga);
      window.removeEventListener('online', comprobarConexion);
      window.removeEventListener('offline', marcarSinConexion);
      document.removeEventListener('visibilitychange', alVolverVisible);
      actualizarEstado({ activo: false });
    };
  }, [esMatrona, user]);

  // Volvió la conexión: enviar lo pendiente y refrescar los datos guardados.
  useEffect(() => {
    const volvio = enLinea && !enLineaAnterior.current;
    enLineaAnterior.current = enLinea;
    if (esMatrona && volvio) descargarDatosDelDia(); // envía lo pendiente antes de descargar
  }, [enLinea, esMatrona]);

  return null;
}

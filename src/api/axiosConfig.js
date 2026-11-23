import axios from 'axios';
import userPool from '../config/cognito';
import { crearAdaptadorOffline } from '../offline/adaptadorOffline';

/**
 * ═════════════════════════════════════════════════════════════════════════════
 * CLIENTE AXIOS CON INTERCEPTOR DE AUTENTICACIÓN AWS COGNITO JWT
 * ═════════════════════════════════════════════════════════════════════════════
 */
// En desarrollo local usa http://127.0.0.1:8000; en producción se define VITE_API_URL
// (por ejemplo en .env.production antes de ejecutar `npm run build`).
const API_BASE_URL = (import.meta.env.VITE_API_URL || 'http://127.0.0.1:8000').replace(/\/+$/, '');

export const apiClient = axios.create({
  baseURL: API_BASE_URL,
  headers: {
    'Content-Type': 'application/json',
  },
});

/**
 * Obtiene el ID Token vigente de la sesión de Cognito.
 * getSession es asíncrono cuando el token expiró y debe renovarse con el
 * refresh token, por eso se envuelve en una Promise y se espera su resultado.
 */
const obtenerIdToken = () =>
  new Promise((resolve) => {
    const cognitoUser = userPool.getCurrentUser();
    if (!cognitoUser) {
      resolve(null);
      return;
    }
    cognitoUser.getSession((err, session) => {
      resolve(!err && session?.isValid() ? session.getIdToken().getJwtToken() : null);
    });
  });

// Inyección automática del Bearer JWT en el encabezado Authorization
// (si la petición ya trae uno explícito, se respeta).
apiClient.interceptors.request.use(
  async (config) => {
    if (!config.headers.Authorization) {
      const idToken = await obtenerIdToken();
      if (idToken) {
        config.headers.Authorization = `Bearer ${idToken}`;
      }
    }
    return config;
  },
  (error) => Promise.reject(error)
);

// Modo sin conexión de la matrona (src/offline/). Mientras no haya sesión de
// matrona el adaptador deja pasar todo igual que antes.
apiClient.defaults.adapter = crearAdaptadorOffline((config) =>
  axios.getAdapter(axios.defaults.adapter, config)(config)
);

export default apiClient;

import axios from 'axios';
import userPool from '../config/cognito';

/**
 * ═════════════════════════════════════════════════════════════════════════════
 * CLIENTE AXIOS CON INTERCEPTOR DE AUTENTICACIÓN AWS COGNITO JWT
 * ═════════════════════════════════════════════════════════════════════════════
 */
export const apiClient = axios.create({
  baseURL: 'http://127.0.0.1:8000',
  headers: {
    'Content-Type': 'application/json',
  },
});

// Inyección automática del Bearer JWT en el encabezado Authorization
apiClient.interceptors.request.use(
  (config) => {
    const cognitoUser = userPool.getCurrentUser();
    if (cognitoUser) {
      cognitoUser.getSession((err, session) => {
        if (!err && session?.isValid()) {
          const idToken = session.getIdToken().getJwtToken();
          if (idToken) {
            config.headers.Authorization = `Bearer ${idToken}`;
          }
        }
      });
    }
    return config;
  },
  (error) => Promise.reject(error)
);

export default apiClient;

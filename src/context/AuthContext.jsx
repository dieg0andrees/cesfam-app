/* eslint-disable react-refresh/only-export-components */
import { createContext, useContext, useState, useEffect, useCallback } from 'react';
import {
  AuthenticationDetails,
  CognitoUser,
} from 'amazon-cognito-identity-js';
import userPool from '../config/cognito';
import { apiClient } from '../api/axiosConfig';
import { CLINICAL_ROLES, ADMINISTRATIVE_ROLES } from './authConstants';
import { esErrorDeRed } from '../offline/adaptadorOffline';
import { leerPerfilOffline, limpiarDatosLocales, servidorAlcanzable } from '../offline/sincronizacion';

export { ROLES, CLINICAL_ROLES, ADMINISTRATIVE_ROLES, MOCK_USERS } from './authConstants';

/**
 * ═════════════════════════════════════════════════════════════════════════════
 * CONTEXTO DE AUTENTICACIÓN Y CONTROL DE ACCESO BASADO EN ROLES (RBAC)
 * Identidad: AWS Cognito (login, contraseña, ID Token JWT).
 * Rol:       base de datos del CESFAM, consultada en GET /api/v1/me.
 *            Es la misma fuente que usa el backend (require_roles), así el
 *            frontend y la API nunca discrepan. Los grupos de Cognito no se usan.
 * ═════════════════════════════════════════════════════════════════════════════
 */

export const AuthContext = createContext(null);

const MENSAJE_CUENTA_NO_HABILITADA =
  'Su cuenta no está habilitada en el sistema del CESFAM. Contacte al administrador.';
const MENSAJE_SIN_SERVIDOR =
  'No fue posible verificar sus permisos con el servidor. Intente nuevamente en unos minutos.';

/**
 * Traduce el nombre del rol de la BD (rol_usuario.nombre) a la clave interna
 * que usan las rutas protegidas: 'Matrona' -> 'matrona', 'Administrador' -> 'admin'.
 */
export function mapRolBackend(nombreRol = '') {
  const clave = String(nombreRol)
    .normalize('NFD')
    .replace(/\p{Diacritic}/gu, '')
    .trim()
    .toLowerCase();
  if (clave === 'administrador') return 'admin';
  return clave || 'invitado';
}

const calcularIniciales = (nombre) =>
  nombre
    .split(' ')
    .filter(Boolean)
    .map((w) => w[0])
    .slice(0, 2)
    .join('')
    .toUpperCase() || 'US';

/**
 * Consulta la cuenta local (rol, activo, ficha vinculada) del usuario autenticado.
 * 401 = el email no existe o está inactivo en usuario_sistema.
 */
async function obtenerPerfilAutorizado(idToken) {
  try {
    const { data } = await apiClient.get('/api/v1/me', {
      headers: { Authorization: `Bearer ${idToken}` },
      timeout: 15000, // con la red colgada, no dejar la pantalla de carga para siempre
    });
    return data;
  } catch (error) {
    const status = error?.response?.status;
    throw new Error(status === 401 || status === 403 ? MENSAJE_CUENTA_NO_HABILITADA : MENSAJE_SIN_SERVIDOR, {
      cause: error,
    });
  }
}

/**
 * Perfil guardado de la matrona para abrir la app sin conexión (src/offline/).
 * Sólo si de verdad no hay servidor: con conexión, una sesión inválida es inválida.
 */
async function sesionSinConexion(cognitoUser) {
  const perfil = await leerPerfilOffline(cognitoUser.getUsername());
  if (!perfil || (await servidorAlcanzable())) return null;
  return { ...perfil, sinConexion: true };
}

/** Sesión de Cognito + perfil autorizado del backend → usuario del contexto. */
async function construirUsuario(cognitoUser, session) {
  const base = extractUserFromSession(cognitoUser, session);
  const perfil = await obtenerPerfilAutorizado(base.idToken);
  const rol = mapRolBackend(perfil.rol?.nombre);
  const nombre = perfil.profesional
    ? `${perfil.profesional.nombres} ${perfil.profesional.apellidos}`
    : base.name;

  return {
    ...base,
    name: nombre,
    nombre,
    avatar: calcularIniciales(nombre),
    role: rol,
    rol,
    rolNombre: perfil.rol?.nombre,
    id_usuario: perfil.id_usuario,
    // Ficha de profesional vinculada: con ella cada matrona ve sólo sus citas.
    id_profesional: perfil.profesional?.id_profesional ?? null,
    tipo_usuario: perfil.tipo_usuario,
  };
}

/**
 * Extrae los datos de identidad desde la sesión activa de Cognito (sin rol:
 * el rol lo entrega el backend en construirUsuario).
 */
export function extractUserFromSession(cognitoUser, session) {
  const idToken = session.getIdToken();
  const payload = idToken.payload || idToken.decodePayload?.() || {};
  const accessToken = session.getAccessToken();

  const username = cognitoUser?.getUsername?.() || payload['cognito:username'] || payload.email || '';
  const email = payload.email || username;
  const fullName =
    payload.name ||
    payload['custom:nombre'] ||
    payload.given_name ||
    username.split('@')[0];

  return {
    username,
    email,
    name: fullName,
    nombre: fullName,
    groups: payload['cognito:groups'] || [],
    avatar: calcularIniciales(fullName),
    sub: payload.sub,
    idToken: idToken.getJwtToken(),
    accessToken: accessToken.getJwtToken(),
    cesfam_id: payload['custom:cesfam_id'] || 1,
    cesfam_nombre: payload['custom:cesfam_nombre'] || 'CESFAM Metropolitano',
  };
}

export function AuthProvider({ children }) {
  const [user, setUser] = useState(null);
  const [isLoading, setIsLoading] = useState(true);
  // Motivo por el que se cerró una sesión al validarla (ej. cuenta no habilitada), para mostrarlo en /login.
  const [sessionError, setSessionError] = useState('');

  // Inicialización y verificación de sesión persistente en AWS Cognito
  useEffect(() => {
    let isMounted = true;

    const checkCurrentSession = () => {
      const cognitoUser = userPool.getCurrentUser();
      if (!cognitoUser) {
        if (isMounted) {
          setUser(null);
          setIsLoading(false);
        }
        return;
      }

      cognitoUser.getSession((err, session) => {
        if (!isMounted) return;

        if (err || !session || !session.isValid()) {
          // Sin conexión Cognito no puede renovar el token: la matrona entra con su perfil guardado.
          sesionSinConexion(cognitoUser)
            .then((perfil) => {
              if (!isMounted) return;
              if (!perfil) console.warn('[AuthContext] Sesión no válida o expirada:', err);
              setUser(perfil);
            })
            .finally(() => {
              if (isMounted) setIsLoading(false);
            });
          return;
        }

        construirUsuario(cognitoUser, session)
          .then((userData) => {
            if (isMounted) setUser(userData);
          })
          .catch(async (error) => {
            // El servidor no respondió (no es un rechazo de la cuenta): modo sin conexión de la matrona.
            const perfil = esErrorDeRed(error.cause) ? await sesionSinConexion(cognitoUser) : null;
            if (perfil) {
              if (isMounted) setUser(perfil);
              return;
            }
            console.warn('[AuthContext] Sesión rechazada por el backend:', error.message);
            cognitoUser.signOut();
            if (isMounted) {
              setUser(null);
              setSessionError(error.message);
            }
          })
          .finally(() => {
            if (isMounted) setIsLoading(false);
          });
      });
    };

    checkCurrentSession();

    return () => {
      isMounted = false;
    };
  }, []);

  /**
   * Inicio de sesión contra AWS Cognito User Pool
   * Resuelve con { challengeName: null, user, session } si es exitoso,
   * o con { challengeName: 'NEW_PASSWORD_REQUIRED', cognitoUser, userAttributes } si requiere cambio de clave.
   */
  const login = useCallback((username, password) => {
    setIsLoading(true);
    setSessionError('');

    return new Promise((resolve, reject) => {
      const authenticationDetails = new AuthenticationDetails({
        Username: username.trim(),
        Password: password,
      });

      const cognitoUser = new CognitoUser({
        Username: username.trim(),
        Pool: userPool,
      });

      cognitoUser.authenticateUser(authenticationDetails, {
        onSuccess: (session) => {
          // Cognito validó la contraseña; ahora el backend confirma que la cuenta está habilitada y su rol.
          construirUsuario(cognitoUser, session)
            .then((userData) => {
              setUser(userData);
              resolve({
                challengeName: null,
                user: userData,
                session,
              });
            })
            .catch((error) => {
              cognitoUser.signOut();
              reject(error);
            })
            .finally(() => setIsLoading(false));
        },
        onFailure: (err) => {
          setIsLoading(false);
          reject(err);
        },
        newPasswordRequired: (userAttributes, requiredAttributes) => {
          setIsLoading(false);
          resolve({
            challengeName: 'NEW_PASSWORD_REQUIRED',
            cognitoUser,
            userAttributes,
            requiredAttributes,
          });
        },
      });
    });
  }, []);

  /**
   * Resuelve el desafío FORCE_CHANGE_PASSWORD (newPasswordRequired)
   */
  const completeNewPasswordChallenge = useCallback(
    (cognitoUser, newPassword, userAttributes = {}) => {
      setIsLoading(true);

      return new Promise((resolve, reject) => {
        if (!cognitoUser || typeof cognitoUser.completeNewPasswordChallenge !== 'function') {
          setIsLoading(false);
          return reject(
            new Error('Instancia de usuario de Cognito no válida para completar el desafío.')
          );
        }

        // AWS Cognito prohíbe modificar el email u otros atributos del sistema durante este desafío.
        // Aseguramos que requiredAttributes esté vacío ({}) o que elimine explícitamente email y metadatos.
        const sanitizedAttributes = {};
        if (userAttributes && typeof userAttributes === 'object') {
          Object.keys(userAttributes).forEach((key) => {
            const lowerKey = key.toLowerCase();
            if (!['email', 'email_verified', 'phone_number', 'phone_number_verified', 'sub'].includes(lowerKey)) {
              sanitizedAttributes[key] = userAttributes[key];
            }
          });
        }

        // Si Cognito requiere 'name' o 'family_name' y no se especificaron, asegurar valores por defecto
        if (!sanitizedAttributes.name) {
          const userParam = cognitoUser?.challengeParam?.userAttributes?.name;
          const usernameFallback = (typeof cognitoUser?.getUsername === 'function' ? cognitoUser.getUsername() : '') || '';
          const nameFallback = userParam || (usernameFallback.includes('@') ? usernameFallback.split('@')[0] : usernameFallback) || 'Administrador';
          sanitizedAttributes.name = nameFallback;
        }

        if (!sanitizedAttributes.family_name) {
          const userFamilyParam = cognitoUser?.challengeParam?.userAttributes?.family_name;
          sanitizedAttributes.family_name = userFamilyParam || 'CESFAM';
        }

        // Inspeccionar requiredAttributes reportados por Cognito en el desafío para suplir cualquier otro atributo mandatorio
        if (Array.isArray(cognitoUser?.challengeParam?.requiredAttributes)) {
          cognitoUser.challengeParam.requiredAttributes.forEach((attr) => {
            const cleanAttr = attr.replace(/^userAttributes\./, '');
            if (!sanitizedAttributes[cleanAttr] && !['email', 'email_verified', 'phone_number', 'phone_number_verified', 'sub'].includes(cleanAttr.toLowerCase())) {
              sanitizedAttributes[cleanAttr] = cleanAttr === 'family_name' ? 'CESFAM' : 'CESFAM';
            }
          });
        }

        cognitoUser.completeNewPasswordChallenge(newPassword, sanitizedAttributes, {
          onSuccess: (session) => {
            construirUsuario(cognitoUser, session)
              .then((userData) => {
                setUser(userData);
                resolve({
                  user: userData,
                  session,
                });
              })
              .catch((error) => {
                cognitoUser.signOut();
                reject(error);
              })
              .finally(() => setIsLoading(false));
          },
          onFailure: (err) => {
            setIsLoading(false);
            reject(err);
          },
        });
      });
    },
    []
  );

  /**
   * Cierre de sesión oficial en AWS Cognito
   */
  const logout = useCallback(() => {
    const cognitoUser = userPool.getCurrentUser();
    if (cognitoUser) {
      cognitoUser.signOut();
    }
    setUser(null);
    localStorage.removeItem('cesfam_auth');
    localStorage.removeItem('userRole');
    // Borra los datos clínicos guardados para el modo sin conexión (los cambios pendientes se conservan).
    limpiarDatosLocales();
  }, []);

  /**
   * Alternar rol en tiempo de ejecución (útil para auditoría y pruebas de interfaz).
   * Solo funciona en desarrollo (npm run dev): en el build de producción el rol
   * siempre es el que entrega el backend. Aun en desarrollo, solo cambia lo que
   * muestra la interfaz; la API sigue validando el rol real de la base de datos.
   */
  const switchRole = useCallback((newRoleKey) => {
    if (!import.meta.env.DEV) {
      console.warn('[AuthContext] switchRole está deshabilitado fuera del modo desarrollo.');
      return;
    }
    const targetKey = String(newRoleKey).toLowerCase();
    setUser((prevUser) => {
      if (!prevUser) return null;
      return {
        ...prevUser,
        role: targetKey,
        rol: targetKey,
      };
    });
  }, []);

  const userRole = (user?.rol || user?.role || '').toLowerCase();
  const isClinico = CLINICAL_ROLES.includes(userRole);
  const isSecretaria = ADMINISTRATIVE_ROLES.includes(userRole);
  const isAuthenticated = Boolean(user);

  const hasRole = useCallback(
    (rolesToCheck) => {
      if (!user) return false;
      const list = Array.isArray(rolesToCheck) ? rolesToCheck : [rolesToCheck];
      return list.some((r) => r.toLowerCase() === userRole);
    },
    [user, userRole]
  );

  const value = {
    user,
    isAuthenticated,
    isLoading,
    loading: isLoading, // compatibilidad hacia atrás
    login,
    completeNewPasswordChallenge,
    logout,
    sessionError,
    switchRole,
    hasRole,
    isClinico,
    isSecretaria,
  };

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth() {
  const context = useContext(AuthContext);
  if (!context) {
    throw new Error('useAuth debe ser utilizado dentro de un AuthProvider');
  }
  return context;
}

/* eslint-disable react-refresh/only-export-components */
import { createContext, useContext, useState, useEffect, useCallback } from 'react';
import {
  AuthenticationDetails,
  CognitoUser,
} from 'amazon-cognito-identity-js';
import userPool from '../config/cognito';
import { CLINICAL_ROLES, ADMINISTRATIVE_ROLES } from './authConstants';

export { ROLES, CLINICAL_ROLES, ADMINISTRATIVE_ROLES, MOCK_USERS } from './authConstants';

/**
 * ═════════════════════════════════════════════════════════════════════════════
 * CONTEXTO DE AUTENTICACIÓN Y CONTROL DE ACCESO BASADO EN ROLES (RBAC)
 * Integrado oficialmente con AWS Cognito User Pools (JWT & Claims)
 * ═════════════════════════════════════════════════════════════════════════════
 */

export const AuthContext = createContext(null);

/**
 * Mapea los grupos de Cognito extraídos del JWT claim 'cognito:groups'
 * a los roles internos del sistema CESFAM:
 * - Grupo 'Matrona' -> rol: 'matrona'
 * - Grupo 'Secretaria' -> rol: 'secretaria'
 */
export function mapCognitoGroupsToRole(groups = []) {
  if (!groups || !Array.isArray(groups) || groups.length === 0) {
    return 'invitado';
  }

  const hasGroup = (target) =>
    groups.some((g) => String(g).trim().toLowerCase() === target.toLowerCase());

  // Mapeo oficial solicitado
  if (hasGroup('Matrona') || hasGroup('Matronas')) {
    return 'matrona';
  }
  if (hasGroup('Secretaria') || hasGroup('SOME') || hasGroup('Administrativo')) {
    return 'secretaria';
  }
  if (hasGroup('Medico') || hasGroup('Doctor') || hasGroup('Medicos')) {
    return 'medico';
  }
  if (hasGroup('Admin') || hasGroup('Administrador')) {
    return 'admin';
  }

  return groups[0].toLowerCase();
}

/**
 * Extrae y formatea el perfil del usuario a partir de la sesión activa de Cognito
 */
export function extractUserFromSession(cognitoUser, session) {
  const idToken = session.getIdToken();
  const payload = idToken.payload || idToken.decodePayload?.() || {};
  const accessToken = session.getAccessToken();

  // Extracción RBAC desde el JWT (session.getIdToken().payload['cognito:groups'])
  const groups = payload['cognito:groups'] || [];
  const mappedRole = mapCognitoGroupsToRole(groups);

  const username = cognitoUser?.getUsername?.() || payload['cognito:username'] || payload.email || '';
  const email = payload.email || username;
  const fullName =
    payload.name ||
    payload['custom:nombre'] ||
    payload.given_name ||
    username.split('@')[0];

  // Iniciales institucionales para el avatar
  const initials =
    fullName
      .split(' ')
      .filter(Boolean)
      .map((w) => w[0])
      .slice(0, 2)
      .join('')
      .toUpperCase() || 'US';

  return {
    username,
    email,
    name: fullName,
    nombre: fullName,
    role: mappedRole,
    rol: mappedRole,
    groups,
    avatar: initials,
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
          console.warn('[AuthContext] Sesión no válida o expirada:', err);
          setUser(null);
          setIsLoading(false);
          return;
        }

        try {
          const userData = extractUserFromSession(cognitoUser, session);
          setUser(userData);
        } catch (parseError) {
          console.error('[AuthContext] Error decodificando sesión Cognito:', parseError);
          setUser(null);
        } finally {
          setIsLoading(false);
        }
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
          try {
            const userData = extractUserFromSession(cognitoUser, session);
            setUser(userData);
            setIsLoading(false);
            resolve({
              challengeName: null,
              user: userData,
              session,
            });
          } catch (e) {
            setIsLoading(false);
            reject(e);
          }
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

        cognitoUser.completeNewPasswordChallenge(newPassword, sanitizedAttributes, {
          onSuccess: (session) => {
            try {
              const userData = extractUserFromSession(cognitoUser, session);
              setUser(userData);
              setIsLoading(false);
              resolve({
                user: userData,
                session,
              });
            } catch (e) {
              setIsLoading(false);
              reject(e);
            }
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
  }, []);

  /**
   * Alternar rol en tiempo de ejecución (útil para auditoría y pruebas de interfaz)
   */
  const switchRole = useCallback((newRoleKey) => {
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

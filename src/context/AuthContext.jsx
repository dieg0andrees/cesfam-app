/* eslint-disable react-refresh/only-export-components */
import { createContext, useContext, useState, useEffect } from 'react';
import { MOCK_USERS, CLINICAL_ROLES, ADMINISTRATIVE_ROLES } from './authConstants';

export { ROLES, CLINICAL_ROLES, ADMINISTRATIVE_ROLES, MOCK_USERS } from './authConstants';

/**
 * ═════════════════════════════════════════════════════════════════════════════
 * AUTH CONTEXT & ROLE-BASED ACCESS CONTROL (RBAC) - CESFAM
 * Preparado para integración con AWS Cognito (User Pools & Identity Pools)
 * ═════════════════════════════════════════════════════════════════════════════
 */

export const AuthContext = createContext(null);

export function AuthProvider({ children }) {
  // Inicialización de la sesión desde localStorage (o mock de Matrona por defecto)
  const [user, setUser] = useState(() => {
    try {
      const stored = localStorage.getItem('cesfam_auth');
      if (stored) {
        const parsed = JSON.parse(stored);
        const rawRole = parsed.role || parsed.rol || 'matrona';
        const roleNorm = String(rawRole).toLowerCase();
        return {
          ...parsed,
          role: roleNorm,
          rol: roleNorm,
          name: parsed.name || parsed.nombre || 'Paloma Riquelme',
          nombre: parsed.nombre || parsed.name || 'Paloma Riquelme',
          avatar: parsed.avatar || (parsed.name ? parsed.name.substring(0, 2).toUpperCase() : 'PR'),
        };
      }
    } catch (e) {
      console.warn('[AuthContext] Error al parsear cesfam_auth:', e);
    }

    // Perfil mock inicial (Matrona clínica) para desarrollo continuo
    const defaultUser = MOCK_USERS.matrona;
    try {
      localStorage.setItem('cesfam_auth', JSON.stringify(defaultUser));
    } catch {
      // ignore
    }
    return defaultUser;
  });

  const [loading, setLoading] = useState(false);

  // Sincronizar cambios de usuario con localStorage
  useEffect(() => {
    if (user) {
      localStorage.setItem('cesfam_auth', JSON.stringify(user));
    } else {
      localStorage.removeItem('cesfam_auth');
    }
  }, [user]);

  /**
   * Simulación del flujo de Login con AWS Cognito (Auth.signIn / Amplify)
   */
  const login = async ({ email = '', role = null } = {}) => {
    setLoading(true);
    try {
      // Simulación de latencia de red de AWS Cognito
      await new Promise(resolve => setTimeout(resolve, 400));

      const normalizedRole = (
        role ||
        (email.toLowerCase().includes('sec') ? 'secretaria' : 'matrona')
      ).toLowerCase();

      const baseProfile = MOCK_USERS[normalizedRole] || MOCK_USERS.matrona;
      const sessionUser = {
        ...baseProfile,
        email: email || baseProfile.email,
        authenticatedAt: new Date().toISOString(),
      };

      setUser(sessionUser);
      return sessionUser;
    } finally {
      setLoading(false);
    }
  };

  /**
   * Cierre de sesión (Auth.signOut)
   */
  const logout = () => {
    setUser(null);
    localStorage.removeItem('cesfam_auth');
    localStorage.removeItem('userRole');
  };

  /**
   * Permite alternar de rol en tiempo de ejecución para pruebas directas de RBAC
   */
  const switchRole = (newRoleKey) => {
    const targetKey = String(newRoleKey).toLowerCase();
    const newUser = MOCK_USERS[targetKey] || {
      ...user,
      role: targetKey,
      rol: targetKey,
      name: `Usuario (${targetKey})`,
      nombre: `Usuario (${targetKey})`,
    };
    setUser(newUser);
  };

  const userRole = (user?.rol || user?.role || '').toLowerCase();
  const isClinico = CLINICAL_ROLES.includes(userRole);
  const isSecretaria = ADMINISTRATIVE_ROLES.includes(userRole);
  const isAuthenticated = !!user;

  /**
   * Verifica si el usuario actual posee alguno de los roles solicitados
   */
  const hasRole = (rolesToCheck) => {
    if (!user) return false;
    const list = Array.isArray(rolesToCheck) ? rolesToCheck : [rolesToCheck];
    return list.some(r => r.toLowerCase() === userRole);
  };

  const value = {
    user,
    isAuthenticated,
    loading,
    login,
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

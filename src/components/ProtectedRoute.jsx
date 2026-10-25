import { Navigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';

/**
 * ═════════════════════════════════════════════════════════════════════════════
 * PROTECTED ROUTE & RBAC ROUTE GUARD
 * Protege rutas verificando autenticación y permisos basados en rol.
 * ═════════════════════════════════════════════════════════════════════════════
 * 
 * @param {string[]} [allowedRoles] - Lista de roles autorizados (ej: ['matrona', 'medico']).
 *   - Si no está autenticado -> redirige a /login.
 *   - Si está autenticado pero no tiene el rol permitido -> redirige a / (Home).
 *   - Si tiene el rol o allowedRoles no se especificó -> renderiza los children.
 */
export default function ProtectedRoute({ allowedRoles, children }) {
  const { isAuthenticated, user, loading } = useAuth();

  if (loading) {
    return (
      <div className="flex items-center justify-center min-h-screen bg-slate-50 text-slate-500 font-medium text-sm">
        Verificando credenciales de acceso...
      </div>
    );
  }

  // 1. Guard de Autenticación
  if (!isAuthenticated) {
    return <Navigate to="/login" replace />;
  }

  // 2. Guard de Autorización por Rol (RBAC)
  if (allowedRoles && allowedRoles.length > 0) {
    const currentRole = (user?.rol || user?.role || '').toLowerCase();
    const hasPermission = allowedRoles.some(
      role => role.toLowerCase() === currentRole
    );

    if (!hasPermission) {
      console.warn(
        `[ProtectedRoute] Acceso denegado a rol "${currentRole}". Roles permitidos: [${allowedRoles.join(', ')}]. Redirigiendo a /`
      );
      return <Navigate to="/" replace />;
    }
  }

  return children;
}

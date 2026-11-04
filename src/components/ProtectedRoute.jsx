import { Navigate, useLocation } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { Loader2 } from 'lucide-react';

/**
 * ═════════════════════════════════════════════════════════════════════════════
 * PROTECTED ROUTE & RBAC ROUTE GUARD - AWS COGNITO
 * Protege rutas verificando autenticación activa y permisos basados en rol.
 * ═════════════════════════════════════════════════════════════════════════════
 * 
 * @param {string[]} [allowedRoles] - Lista de roles autorizados (ej: ['matrona', 'secretaria']).
 *   - Si no está autenticado -> redirige obligatoriamente a /login.
 *   - Si está autenticado pero no tiene el rol permitido -> redirige a / (Home).
 *   - Si tiene el rol o allowedRoles no se especificó -> renderiza los children.
 */
export default function ProtectedRoute({ allowedRoles, children }) {
  const { isAuthenticated, user, isLoading, loading } = useAuth();
  const location = useLocation();

  const isChecking = isLoading ?? loading;

  if (isChecking) {
    return (
      <div className="flex flex-col items-center justify-center min-h-screen bg-slate-50 text-slate-600 font-sans p-4">
        <Loader2 className="w-9 h-9 animate-spin text-[#00a0df] mb-3" />
        <span className="text-sm font-medium text-slate-500">
          Verificando sesión en AWS Cognito...
        </span>
      </div>
    );
  }

  // 1. Guard de Autenticación: Si no hay sesión activa, redirige a /login
  if (!isAuthenticated) {
    return <Navigate to="/login" state={{ from: location }} replace />;
  }

  // 2. Guard de Autorización por Rol (RBAC)
  if (allowedRoles && allowedRoles.length > 0) {
    const currentRole = (user?.rol || user?.role || '').toLowerCase();
    const hasPermission = allowedRoles.some(
      (role) => role.toLowerCase() === currentRole
    );

    if (!hasPermission) {
      console.warn(
        `[ProtectedRoute] Acceso denegado a rol "${currentRole}". Roles autorizados: [${allowedRoles.join(', ')}]. Redirigiendo al inicio.`
      );
      return <Navigate to="/" replace />;
    }
  }

  return children;
}

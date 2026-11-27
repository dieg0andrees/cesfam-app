import { useState, useEffect } from 'react';
import { useNavigate, useLocation } from 'react-router-dom';
import {
  User,
  Lock,
  KeyRound,
  Eye,
  EyeOff,
  ShieldCheck,
  AlertCircle,
  Hospital,
  CheckCircle2,
  Loader2,
  HeartPulse,
} from 'lucide-react';
import { useAuth } from '../context/AuthContext';

/**
 * ═════════════════════════════════════════════════════════════════════════════
 * CAMPO DE FORMULARIO CON ÍCONO (patrón estándar CESFAM)
 * El ícono se posiciona en absoluto a la izquierda y el input usa pl-10
 * obligatoriamente para que el texto nunca colisione con el ícono.
 * Definido fuera de Login para evitar re-montajes (pérdida de foco) en cada render.
 * ═════════════════════════════════════════════════════════════════════════════
 */
function IconInput({ id, label, icon: Icon, toggleable = false, visible, onToggle, ...inputProps }) {
  return (
    <div>
      <label htmlFor={id} className="block text-sm font-medium text-gray-700 mb-1.5">
        {label}
      </label>
      <div className="relative">
        <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none">
          <Icon className="h-5 w-5 text-gray-400" aria-hidden="true" />
        </div>
        <input
          id={id}
          className={`block w-full pl-10 ${toggleable ? 'pr-10' : 'pr-3'} py-3 border border-gray-300 rounded-lg shadow-sm placeholder-gray-400 text-gray-900 focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-blue-500 sm:text-sm transition-colors disabled:bg-gray-50 disabled:text-gray-500`}
          {...inputProps}
        />
        {toggleable && (
          <button
            type="button"
            onClick={onToggle}
            tabIndex={-1}
            className="absolute inset-y-0 right-0 pr-3 flex items-center text-gray-400 hover:text-gray-600 transition-colors cursor-pointer"
            aria-label={visible ? 'Ocultar contraseña' : 'Mostrar contraseña'}
          >
            {visible ? <EyeOff className="h-5 w-5" /> : <Eye className="h-5 w-5" />}
          </button>
        )}
      </div>
    </div>
  );
}

const PRIMARY_BUTTON =
  'w-full flex justify-center items-center gap-2 py-3 px-4 border border-transparent rounded-lg shadow-sm text-sm font-medium text-white bg-blue-600 hover:bg-blue-700 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-blue-500 transition-colors cursor-pointer disabled:opacity-60 disabled:cursor-not-allowed';

/**
 * ═════════════════════════════════════════════════════════════════════════════
 * PANTALLA DE LOGIN INSTITUCIONAL CESFAM & FLUJO DE DESAFÍO COGNITO
 * Manejo de inicio de sesión JWT, RBAC y desafío FORCE_CHANGE_PASSWORD
 * Layout: Split-Screen (formulario a la izquierda, visual corporativo a la derecha)
 * ═════════════════════════════════════════════════════════════════════════════
 */
export default function Login() {
  const navigate = useNavigate();
  const location = useLocation();
  const { login, completeNewPasswordChallenge, user, isAuthenticated, isLoading: authLoading, sessionError } = useAuth();

  // Estados del formulario regular de autenticación
  const [username, setUsername] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);

  // Estados del flujo de desafío (FORCE_CHANGE_PASSWORD / newPasswordRequired)
  const [isChallengeMode, setIsChallengeMode] = useState(false);
  const [cognitoChallengeUser, setCognitoChallengeUser] = useState(null);
  const [newPassword, setNewPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [showNewPassword, setShowNewPassword] = useState(false);
  const [showConfirmPassword, setShowConfirmPassword] = useState(false);

  // Estados de interfaz y feedback
  const [submitting, setSubmitting] = useState(false);
  // Si una sesión guardada fue rechazada por el backend (ej. cuenta no habilitada), se informa el motivo.
  const [errorMessage, setErrorMessage] = useState(sessionError || '');
  const [successMessage, setSuccessMessage] = useState('');

  /**
   * Redirección inteligente al dashboard correspondiente según el rol RBAC
   */
  const redirectByRole = (role) => {
    const fromPath = location.state?.from?.pathname;
    const normalizedRole = String(role || '').toLowerCase();
    const esAdmin = normalizedRole === 'admin' || normalizedRole === 'administrador';
    const esPaciente = normalizedRole === 'paciente';

    // El administrador sólo vuelve a la página previa si era del portal de administración;
    // el paciente sólo vuelve a páginas de su portal (/mi-salud).
    if (
      fromPath &&
      fromPath !== '/login' &&
      (!esAdmin || fromPath.startsWith('/admin')) &&
      (!esPaciente || fromPath.startsWith('/mi-salud'))
    ) {
      navigate(fromPath, { replace: true });
      return;
    }

    if (esAdmin) {
      navigate('/admin', { replace: true });
    } else {
      // Matrona, Secretaria y Paciente cuentan con su vista adaptada en '/'
      navigate('/', { replace: true });
    }
  };

  // Redirigir si ya existe una sesión activa
  useEffect(() => {
    if (isAuthenticated && user) {
      redirectByRole(user.rol);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [isAuthenticated, user]);

  /**
   * Traduce excepciones de AWS Cognito a mensajes legibles en español
   */
  const parseCognitoError = (err) => {
    if (!err) return 'Ocurrió un error inesperado al procesar la solicitud.';
    const code = err.code || err.name || '';
    const msg = err.message || '';

    switch (code) {
      case 'NotAuthorizedException':
        return 'Usuario o contraseña incorrectos. Verifique sus credenciales.';
      case 'UserNotFoundException':
        return 'El usuario ingresado no existe en el registro del CESFAM.';
      case 'InvalidPasswordException':
        return 'La contraseña debe contener al menos 8 caracteres, mayúsculas, minúsculas y números.';
      case 'PasswordResetRequiredException':
        return 'Su contraseña ha expirado y requiere ser restablecida.';
      case 'LimitExceededException':
        return 'Demasiados intentos fallidos. Por seguridad, intente en unos minutos.';
      case 'UserNotConfirmedException':
        return 'La cuenta aún no se encuentra confirmada.';
      case 'InvalidParameterException':
        return 'Uno o más parámetros ingresados no son válidos.';
      default:
        return msg || 'Error de conexión con AWS Cognito. Intente nuevamente.';
    }
  };

  /**
   * Manejador de inicio de sesión estándar
   */
  const handleSubmitLogin = async (e) => {
    e.preventDefault();
    setErrorMessage('');
    setSuccessMessage('');

    if (!username.trim() || !password) {
      setErrorMessage('Por favor ingrese su usuario/correo y contraseña.');
      return;
    }

    setSubmitting(true);

    try {
      const response = await login(username, password);

      // Verificación de desafío FORCE_CHANGE_PASSWORD
      if (response?.challengeName === 'NEW_PASSWORD_REQUIRED') {
        setCognitoChallengeUser(response.cognitoUser);
        setIsChallengeMode(true);
        setSuccessMessage(
          'Su cuenta fue creada con una contraseña temporal. Por seguridad del CESFAM, defina su nueva clave definitiva.'
        );
      } else if (response?.user) {
        // Autenticación exitosa directa
        redirectByRole(response.user.rol);
      }
    } catch (err) {
      console.error('[Login] Error de autenticación:', err);
      setErrorMessage(parseCognitoError(err));
    } finally {
      setSubmitting(false);
    }
  };

  /**
   * Manejador del desafío: completeNewPasswordChallenge
   */
  const handleSubmitNewPassword = async (e) => {
    e.preventDefault();
    setErrorMessage('');

    if (!newPassword || !confirmPassword) {
      setErrorMessage('Por favor ingrese y confirme su nueva contraseña.');
      return;
    }

    if (newPassword.length < 8) {
      setErrorMessage('La nueva contraseña debe tener al menos 8 caracteres.');
      return;
    }

    if (newPassword !== confirmPassword) {
      setErrorMessage('Las contraseñas no coinciden. Por favor verifique.');
      return;
    }

    setSubmitting(true);

    try {
      // El User Pool de AWS Cognito exige los atributos estándar 'name' y 'family_name' como obligatorios al responder al desafío NEW_PASSWORD_REQUIRED.
      // Se utiliza la primera parte del correo/usuario como nombre temporal y 'CESFAM' como apellido de respaldo.
      const rawUser = username?.trim() || (typeof cognitoChallengeUser?.getUsername === 'function' ? cognitoChallengeUser.getUsername() : '') || '';
      const emailPrefix = rawUser.includes('@') ? rawUser.split('@')[0].trim() : rawUser;
      const nombreTemporal =
        cognitoChallengeUser?.challengeParam?.userAttributes?.name ||
        emailPrefix ||
        'Administrador';
      const apellidoTemporal =
        cognitoChallengeUser?.challengeParam?.userAttributes?.family_name ||
        'CESFAM';

      const result = await completeNewPasswordChallenge(
        cognitoChallengeUser,
        newPassword,
        {
          name: nombreTemporal,
          family_name: apellidoTemporal,
        }
      );

      // Clave cambiada y sesión JWT establecida
      redirectByRole(result.user?.rol);
    } catch (err) {
      console.error('[Login] Error completando desafío de contraseña:', err);
      setErrorMessage(parseCognitoError(err));
    } finally {
      setSubmitting(false);
    }
  };

  /**
   * Permite volver al login estándar cancelando el flujo de cambio
   */
  const handleCancelChallenge = () => {
    setIsChallengeMode(false);
    setCognitoChallengeUser(null);
    setNewPassword('');
    setConfirmPassword('');
    setPassword('');
    setErrorMessage('');
    setSuccessMessage('');
  };

  const isProcessing = submitting || authLoading;

  return (
    <div className="flex min-h-screen w-full">
      {/* ═════════════════════════════════════════════════════════════════════
          LADO IZQUIERDO: FORMULARIO
      ═════════════════════════════════════════════════════════════════════ */}
      <div className="w-full lg:w-1/2 flex items-center justify-center bg-white px-8 sm:px-16 md:px-24 py-12">
        <div className="max-w-md w-full">
          {/* Marca institucional */}
          <div className="flex items-center gap-3">
            <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-blue-600 text-white shadow-sm">
              <Hospital className="h-6 w-6" />
            </div>
            <span className="text-sm font-semibold tracking-wide text-gray-700">
              CESFAM • Portal Clínico
            </span>
          </div>

          {/* Encabezado */}
          <div className="mt-10">
            <h1 className="text-3xl font-bold text-gray-900">
              {isChallengeMode ? 'Defina su nueva contraseña' : 'Iniciar sesión'}
            </h1>
            <p className="mt-2 text-gray-500">
              {isChallengeMode
                ? 'Por seguridad, debe reemplazar su contraseña temporal antes de continuar.'
                : 'Ingrese su correo electrónico y contraseña para acceder al portal.'}
            </p>
          </div>

          {/* Alertas */}
          {errorMessage && (
            <div
              role="alert"
              className="mt-6 flex items-start gap-3 rounded-lg border border-red-200 bg-red-50 p-4 text-sm text-red-700"
            >
              <AlertCircle className="h-5 w-5 flex-shrink-0 text-red-500" />
              <span>{errorMessage}</span>
            </div>
          )}

          {successMessage && (
            <div
              role="status"
              className="mt-6 flex items-start gap-3 rounded-lg border border-amber-200 bg-amber-50 p-4 text-sm text-amber-800"
            >
              <KeyRound className="h-5 w-5 flex-shrink-0 text-amber-500" />
              <span>{successMessage}</span>
            </div>
          )}

          {/* ═══════════════════════════════════════════════════════════════
              VISTA 1: INICIO DE SESIÓN
          ═══════════════════════════════════════════════════════════════ */}
          {!isChallengeMode ? (
            <form onSubmit={handleSubmitLogin} className="space-y-6 mt-8" noValidate>
              <IconInput
                id="username"
                label="Correo electrónico o usuario"
                icon={User}
                type="text"
                value={username}
                onChange={(e) => setUsername(e.target.value)}
                placeholder="correo@ejemplo.cl"
                autoComplete="username"
                disabled={isProcessing}
                required
              />

              <IconInput
                id="password"
                label="Contraseña"
                icon={Lock}
                type={showPassword ? 'text' : 'password'}
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="••••••••"
                autoComplete="current-password"
                disabled={isProcessing}
                required
                toggleable
                visible={showPassword}
                onToggle={() => setShowPassword((v) => !v)}
              />

              <button type="submit" disabled={isProcessing} className={PRIMARY_BUTTON}>
                {isProcessing ? (
                  <>
                    <Loader2 className="h-4 w-4 animate-spin" />
                    Validando credenciales...
                  </>
                ) : (
                  'Ingresar al portal'
                )}
              </button>
            </form>
          ) : (
            /* ═══════════════════════════════════════════════════════════════
                VISTA 2: DESAFÍO NEW_PASSWORD_REQUIRED (FORCE_CHANGE_PASSWORD)
            ═══════════════════════════════════════════════════════════════ */
            <form onSubmit={handleSubmitNewPassword} className="space-y-6 mt-8" noValidate>
              <div className="flex items-center gap-2 rounded-lg border border-gray-200 bg-gray-50 px-4 py-3 text-sm text-gray-600">
                <ShieldCheck className="h-4 w-4 flex-shrink-0 text-blue-600" />
                <span>
                  Usuario: <strong className="font-semibold text-gray-900">{username}</strong>
                </span>
              </div>

              <IconInput
                id="newPassword"
                label="Nueva contraseña"
                icon={KeyRound}
                type={showNewPassword ? 'text' : 'password'}
                value={newPassword}
                onChange={(e) => setNewPassword(e.target.value)}
                placeholder="Mínimo 8 caracteres"
                autoComplete="new-password"
                disabled={isProcessing}
                required
                toggleable
                visible={showNewPassword}
                onToggle={() => setShowNewPassword((v) => !v)}
              />

              <IconInput
                id="confirmPassword"
                label="Confirmar nueva contraseña"
                icon={CheckCircle2}
                type={showConfirmPassword ? 'text' : 'password'}
                value={confirmPassword}
                onChange={(e) => setConfirmPassword(e.target.value)}
                placeholder="Repita la contraseña"
                autoComplete="new-password"
                disabled={isProcessing}
                required
                toggleable
                visible={showConfirmPassword}
                onToggle={() => setShowConfirmPassword((v) => !v)}
              />

              <ul className="list-disc space-y-1 pl-5 text-xs text-gray-500">
                <li>Mínimo 8 caracteres.</li>
                <li>Debe incluir mayúsculas, minúsculas y números.</li>
              </ul>

              <div className="space-y-3">
                <button type="submit" disabled={isProcessing} className={PRIMARY_BUTTON}>
                  {isProcessing ? (
                    <>
                      <Loader2 className="h-4 w-4 animate-spin" />
                      Estableciendo contraseña...
                    </>
                  ) : (
                    'Establecer contraseña e ingresar'
                  )}
                </button>
                <button
                  type="button"
                  onClick={handleCancelChallenge}
                  disabled={isProcessing}
                  className="w-full py-2 text-sm font-medium text-gray-500 hover:text-gray-700 transition-colors cursor-pointer"
                >
                  Volver al inicio de sesión
                </button>
              </div>
            </form>
          )}

          {/* Footer */}
          <div className="mt-10 flex items-center gap-2 border-t border-gray-100 pt-6 text-xs text-gray-400">
            <ShieldCheck className="h-4 w-4 text-emerald-500" />
            <span>Acceso protegido con AWS Cognito</span>
          </div>
        </div>
      </div>

      {/* ═════════════════════════════════════════════════════════════════════
          LADO DERECHO: VISUAL CORPORATIVO (oculto en móviles)
      ═════════════════════════════════════════════════════════════════════ */}
      <div className="hidden lg:flex w-1/2 bg-blue-50 relative overflow-hidden items-center justify-center">
        <img
          src="/login_banner.jpg"
          alt="Atención de salud familiar CESFAM"
          className="absolute inset-0 h-full w-full object-cover"
        />
        {/* Velo de color para legibilidad del texto */}
        <div className="absolute inset-0 bg-gradient-to-t from-blue-900/80 via-blue-800/30 to-transparent" />

        <div className="relative z-10 mt-auto w-full p-12 text-white">
          <HeartPulse className="h-10 w-10 text-blue-200" />
          <h2 className="mt-4 text-3xl font-bold leading-tight">
            Atención de salud integrada para toda la familia
          </h2>
          <p className="mt-3 max-w-lg text-blue-100">
            Registra consultas, agenda controles y realiza el seguimiento clínico de la comunidad de forma segura.
          </p>
        </div>
      </div>
    </div>
  );
}

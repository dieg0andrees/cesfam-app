import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';

export default function Login() {
  const navigate = useNavigate();
  const { login } = useAuth();
  const [username, setUsername] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const [isLoading, setIsLoading] = useState(false);
  const [infoMessage, setInfoMessage] = useState('');

  const handleLogin = async (e) => {
    e.preventDefault();
    setError('');
    setInfoMessage('');

    if (!username.trim() || !password.trim()) {
      setError('Por favor, complete todos los campos obligatorios.');
      return;
    }

    setIsLoading(true);

    try {
      const cleanUser = username.trim().toLowerCase();
      let assignedRole = 'matrona';

      if (cleanUser.includes('secretaria') || cleanUser.includes('some')) {
        assignedRole = 'secretaria';
      } else if (cleanUser.includes('medico') || cleanUser.includes('doctor')) {
        assignedRole = 'medico';
      }

      await login({
        email: cleanUser,
        password,
        role: assignedRole,
      });

      // Redirigir al dashboard principal
      navigate('/');
    } catch (err) {
      setError(err.message || 'Error de conexión. Intente nuevamente.');
    } finally {
      setIsLoading(false);
    }
  };

  const handleQuickLogin = async (roleKey) => {
    setIsLoading(true);
    try {
      await login({
        email: roleKey === 'secretaria' ? 'secretaria@cesfam.cl' : 'admin@cesfam.cl',
        role: roleKey,
      });
      navigate('/');
    } finally {
      setIsLoading(false);
    }
  };

  const handleForgotPassword = () => {
    setError('');
    setInfoMessage(
      'Para restablecer su contraseña, póngase en contacto con el administrador de TI de su CESFAM o proceda al flujo de autoservicio de AWS Cognito.'
    );
  };

  return (
    <div className="login-container">
      {/* Left Column: Institutional Banner & Illustration */}
      <div className="login-banner-side">
        <div className="login-banner-header">
          <div className="login-banner-brand-icon">
            <span>♀</span>
          </div>
          <span className="login-banner-brand-name">CESFAM • Portal Clínico</span>
        </div>

        <div className="login-banner-content">
          <h1 className="login-banner-title">Atención de salud integrada para toda la familia</h1>
          <p className="login-banner-desc">
            Acceso unificado para el personal de salud. Registra consultas, agenda controles y 
            realiza el seguimiento clínico integral de la comunidad de forma segura.
          </p>

          <div className="login-banner-graphic-wrapper">
            <img 
              src="/login_banner.jpg" 
              alt="Ilustración CESFAM" 
              className="login-banner-graphic"
            />
          </div>
        </div>

        <div className="login-banner-footer">
          <span>© 2026 CESFAM Digital</span>
          <span>v2.4.0</span>
        </div>
      </div>

      {/* Right Column: Authentication Form */}
      <div className="login-form-side">
        <div className="login-form-wrapper">
          <div className="login-header-group">
            <h2 className="login-title">Iniciar Sesión</h2>
            <p className="login-subtitle">Ingrese sus credenciales para acceder al sistema clínico</p>
          </div>

          <div className="login-card">
            {/* Error Message */}
            {error && (
              <div className="login-error-banner">
                <span className="login-error-icon">⚠️</span>
                <span>{error}</span>
              </div>
            )}

            {/* Info Message (Cognito recovery details) */}
            {infoMessage && (
              <div className="alert-banner" style={{ margin: 0, flexDirection: 'column', alignItems: 'flex-start', gap: '0.5rem' }}>
                <div style={{ display: 'flex', width: '100%', justifyContent: 'space-between', alignItems: 'center' }}>
                  <span style={{ fontWeight: 700, fontSize: '0.85rem' }}>Recuperación de Cuenta</span>
                  <button className="btn-alert-close" onClick={() => setInfoMessage('')}>×</button>
                </div>
                <span style={{ fontSize: '0.825rem', lineHeight: '1.4' }}>{infoMessage}</span>
              </div>
            )}

            <form onSubmit={handleLogin} className="login-form">
              {/* Username Input */}
              <div className="form-group">
                <label className="form-label" htmlFor="username">
                  Correo Electrónico o RUT
                </label>
                <input
                  id="username"
                  type="text"
                  className="form-input"
                  placeholder="ejemplo@cesfam.cl o 12.345.678-9"
                  value={username}
                  onChange={(e) => setUsername(e.target.value)}
                  disabled={isLoading}
                  autoComplete="username"
                  required
                />
              </div>

              {/* Password Input */}
              <div className="form-group">
                <label className="form-label" htmlFor="password">
                  Contraseña
                </label>
                <input
                  id="password"
                  type="password"
                  className="form-input"
                  placeholder="••••••••"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  disabled={isLoading}
                  autoComplete="current-password"
                  required
                />
              </div>

              {/* Options & Forgot Password */}
              <div className="login-form-options">
                <label className="checkbox-container" style={{ paddingLeft: '1.75rem', fontSize: '0.85rem' }}>
                  Recordar sesión
                  <input type="checkbox" />
                  <span className="checkmark" style={{ top: '0px' }}></span>
                </label>
                <button
                  type="button"
                  onClick={handleForgotPassword}
                  className="login-forgot-btn"
                  disabled={isLoading}
                >
                  ¿Olvidó su contraseña?
                </button>
              </div>

              {/* Submit Button */}
              <button
                type="submit"
                className="btn-login"
                disabled={isLoading}
              >
                {isLoading ? (
                  <>
                    <div className="spinner"></div>
                    <span>Validando...</span>
                  </>
                ) : (
                  <>
                    <span>Ingresar al Portal</span>
                    <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round">
                      <line x1="5" y1="12" x2="19" y2="12"></line>
                      <polyline points="12 5 19 12 12 19"></polyline>
                    </svg>
                  </>
                )}
              </button>

              {/* Acceso Rápido para Pruebas RBAC / Cognito */}
              <div style={{ marginTop: '1.25rem', paddingTop: '1.25rem', borderTop: '1px solid #e2e8f0', textAlign: 'center' }}>
                <span style={{ fontSize: '0.75rem', color: '#64748b', fontWeight: 600, display: 'block', marginBottom: '0.6rem' }}>
                  Acceso Rápido de Prueba (RBAC):
                </span>
                <div style={{ display: 'flex', gap: '0.5rem', justifyContent: 'center' }}>
                  <button
                    type="button"
                    onClick={() => handleQuickLogin('matrona')}
                    disabled={isLoading}
                    style={{
                      fontSize: '0.75rem',
                      fontWeight: 700,
                      padding: '0.4rem 0.75rem',
                      borderRadius: '8px',
                      backgroundColor: '#f0f9ff',
                      color: '#0284c7',
                      border: '1px solid #bae6fd',
                      cursor: 'pointer'
                    }}
                  >
                    🌸 Matrona (Clínico)
                  </button>
                  <button
                    type="button"
                    onClick={() => handleQuickLogin('secretaria')}
                    disabled={isLoading}
                    style={{
                      fontSize: '0.75rem',
                      fontWeight: 700,
                      padding: '0.4rem 0.75rem',
                      borderRadius: '8px',
                      backgroundColor: '#f8fafc',
                      color: '#334155',
                      border: '1px solid #cbd5e1',
                      cursor: 'pointer'
                    }}
                  >
                    📋 Secretaria (SOME)
                  </button>
                </div>
              </div>
            </form>

            <div className="login-cognito-badge">
              <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round">
                <rect x="3" y="11" width="18" height="11" rx="2" ry="2"></rect>
                <path d="M7 11V7a5 5 0 0 1 10 0v4"></path>
              </svg>
              <span>Protegido con AWS Cognito MFA</span>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}

import { useState, useEffect } from 'react';
import { Outlet, Link, useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { useCesfam } from '../context/CesfamContext';
import { useEstadoOffline } from '../offline/estado';
import BarraConexion from '../components/offline/BarraConexion';

export default function MainLayout() {
  const navigate = useNavigate();
  const [currentTime, setCurrentTime] = useState(new Date());
  const { user, logout, isPaciente } = useAuth();
  const { parametros } = useCesfam();
  const { activo: modoOffline, pendientes } = useEstadoOffline();

  useEffect(() => {
    const timer = setInterval(() => {
      setCurrentTime(new Date());
    }, 1000);

    return () => clearInterval(timer);
  }, []);

  const formatDateTime = (date) => {
    // Format to: Domingo, 12 de Julio, 19:08:00
    const weekday = date.toLocaleString('es-CL', { weekday: 'long' });
    const day = date.getDate();
    const month = date.toLocaleString('es-CL', { month: 'long' });
    const year = date.getFullYear();
    const time = date.toLocaleTimeString('es-CL', { hour: '2-digit', minute: '2-digit', second: '2-digit' });
    
    // Capitalize first letters of weekday and month
    const capitalizedWeekday = weekday.charAt(0).toUpperCase() + weekday.slice(1);
    const capitalizedMonth = month.charAt(0).toUpperCase() + month.slice(1);

    return `${capitalizedWeekday}, ${day} de ${capitalizedMonth} de ${year} | ${time}`;
  };

  const handleLogout = () => {
    // Cambios hechos sin conexión que aún no llegan al servidor (sólo matrona).
    const pregunta =
      pendientes > 0
        ? `Hay ${pendientes} cambio(s) hechos sin conexión que aún no se envían al servidor. ` +
          'No se pierden: se enviarán cuando vuelva a iniciar sesión con conexión en este equipo.\n\n' +
          '¿Está seguro de que desea cerrar sesión?'
        : '¿Está seguro de que desea cerrar sesión?';
    if (window.confirm(pregunta)) {
      logout();
      navigate('/login');
    }
  };

  return (
    <div className="layout-container">
      <header className="main-header">
        <div className="header-brand">
          <Link to="/" style={{ textDecoration: 'none', display: 'flex', alignItems: 'center', gap: '0.75rem' }}>
            <div className="brand-icon">
              <span>♀</span>
            </div>
            <span className="brand-name">
              {parametros?.nombre_cesfam || 'CESFAM'} • {isPaciente ? 'Portal Paciente' : 'Gestión Clínica'}
            </span>
          </Link>
        </div>

        <div className="header-user-info">
          <div className="user-badge">
            <div className="user-avatar">{user?.avatar || 'US'}</div>
            <span className="user-name">
              {user?.nombre || user?.name || 'Usuario'} / <span className="capitalize">{user?.rol || user?.role || 'Invitado'}</span>
            </span>
          </div>

          <div className="header-time">
            <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round" style={{ color: 'var(--primary)' }}>
              <circle cx="12" cy="12" r="10"></circle>
              <polyline points="12 6 12 12 16 14"></polyline>
            </svg>
            <span>{formatDateTime(currentTime)}</span>
          </div>

          <button onClick={handleLogout} className="btn-logout" title="Cerrar sesión del sistema">
            <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round">
              <path d="M9 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h4"></path>
              <polyline points="16 17 21 12 16 7"></polyline>
              <line x1="21" y1="12" x2="9" y2="12"></line>
            </svg>
            <span>Cerrar Sesión</span>
          </button>
        </div>
      </header>

      {modoOffline && <BarraConexion />}

      <main className="main-content">
        <Outlet />
      </main>
    </div>
  );
}


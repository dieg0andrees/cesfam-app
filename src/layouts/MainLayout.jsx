import { useState, useEffect } from 'react';
import { Outlet, Link, useNavigate } from 'react-router-dom';

export default function MainLayout() {
  const navigate = useNavigate();
  const [currentTime, setCurrentTime] = useState(new Date());
  const [user, setUser] = useState({
    name: 'Paloma Riquelme',
    role: 'Matrona',
    avatar: 'PR'
  });

  useEffect(() => {
    const timer = setInterval(() => {
      setCurrentTime(new Date());
    }, 1000);

    return () => clearInterval(timer);
  }, []);

  useEffect(() => {
    const stored = localStorage.getItem('cesfam_auth');
    if (stored) {
      try {
        const parsed = JSON.parse(stored);
        setUser({
          name: parsed.name || 'Paloma Riquelme',
          role: parsed.role || 'Matrona',
          avatar: parsed.avatar || 'PR'
        });
      } catch (e) {
        console.error('Error loading session user details:', e);
      }
    }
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
    if (window.confirm('¿Está seguro de que desea cerrar sesión?')) {
      localStorage.removeItem('cesfam_auth');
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
            <span className="brand-name">CESFAM • Gestión Clínica</span>
          </Link>
        </div>

        <div className="header-user-info">
          <div className="user-badge">
            <div className="user-avatar">{user.avatar}</div>
            <span className="user-name">{user.name} / {user.role}</span>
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

      <main className="main-content">
        <Outlet />
      </main>
    </div>
  );
}


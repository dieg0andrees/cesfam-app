import { useState, useEffect } from 'react';
import UserManagementView from './UserManagementView';
import CrudGenericView from './CrudGenericView';
import ReportsDashboard from './ReportsDashboard';

/**
 * AdminLayout - Contenedor Principal del Módulo de Administración CESFAM
 * Proporciona barra lateral con navegación, encabezado institucional y switch de vistas estáticas.
 */
export default function AdminLayout({ children, defaultView = 'users' }) {
  const [currentView, setCurrentView] = useState(defaultView);
  const [currentTime, setCurrentTime] = useState(new Date());
  const [sidebarCollapsed, setSidebarCollapsed] = useState(false);
  const [toastMessage, setToastMessage] = useState('');

  // Usuario Administrador Estático
  const adminUser = {
    name: 'Carlos Valenzuela',
    role: 'Administrador General',
    avatar: 'CV',
    cesfam: 'CESFAM Dr. Patricio Hevia',
    serverStatus: 'Operativo (MINSAL v2.6.4)'
  };

  // Reloj institucional en tiempo real
  useEffect(() => {
    const timer = setInterval(() => setCurrentTime(new Date()), 1000);
    return () => clearInterval(timer);
  }, []);

  const formatDateTime = (date) => {
    const weekday = date.toLocaleString('es-CL', { weekday: 'long' });
    const day = date.getDate();
    const month = date.toLocaleString('es-CL', { month: 'long' });
    const year = date.getFullYear();
    const time = date.toLocaleTimeString('es-CL', { hour: '2-digit', minute: '2-digit', second: '2-digit' });
    const capWeekday = weekday.charAt(0).toUpperCase() + weekday.slice(1);
    const capMonth = month.charAt(0).toUpperCase() + month.slice(1);
    return `${capWeekday}, ${day} de ${capMonth} ${year} | ${time}`;
  };

  const showToast = (msg) => {
    setToastMessage(msg);
    setTimeout(() => setToastMessage((c) => (c === msg ? '' : c)), 4000);
  };

  const handleLogout = () => {
    if (window.confirm('¿Desea cerrar la sesión de Administración?')) {
      showToast('Sesión de administración cerrada correctamente (Simulación).');
    }
  };

  // Renderizar la vista activa si no se pasan `children`
  const renderContentView = () => {
    if (children) return children;

    switch (currentView) {
      case 'users':
        return <UserManagementView />;
      case 'crud':
        return <CrudGenericView />;
      case 'reports':
        return <ReportsDashboard />;
      default:
        return <UserManagementView />;
    }
  };

  return (
    <div style={{ display: 'flex', minHeight: '100vh', backgroundColor: 'var(--bg-main)', fontFamily: 'var(--font-sans)' }}>
      {/* Toast Notification Banner */}
      {toastMessage && (
        <div
          style={{
            position: 'fixed',
            top: '1.25rem',
            right: '1.25rem',
            zIndex: 1000,
            backgroundColor: '#0f172a',
            color: '#f8fafc',
            padding: '0.875rem 1.5rem',
            borderRadius: 'var(--radius-md)',
            boxShadow: '0 20px 25px -5px rgba(0,0,0,0.3)',
            display: 'flex',
            alignItems: 'center',
            gap: '0.75rem',
            fontSize: '0.9rem',
            fontWeight: 500,
            borderLeft: '4px solid var(--primary)',
            animation: 'modalFadeIn 0.25s ease-out'
          }}
        >
          <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="var(--primary)" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round">
            <circle cx="12" cy="12" r="10" />
            <line x1="12" y1="16" x2="12" y2="12" />
            <line x1="12" y1="8" x2="12.01" y2="8" />
          </svg>
          <span>{toastMessage}</span>
          <button
            onClick={() => setToastMessage('')}
            style={{ background: 'none', border: 'none', color: '#94a3b8', cursor: 'pointer', marginLeft: '0.5rem', fontSize: '1.1rem' }}
          >
            ×
          </button>
        </div>
      )}

      {/* Admin Sidebar */}
      <aside
        style={{
          width: sidebarCollapsed ? '78px' : '270px',
          backgroundColor: '#0f172a',
          color: '#ffffff',
          display: 'flex',
          flexDirection: 'column',
          transition: 'width 0.25s cubic-bezier(0.4, 0, 0.2, 1)',
          position: 'sticky',
          top: 0,
          height: '100vh',
          zIndex: 45,
          boxShadow: '4px 0 20px rgba(0, 0, 0, 0.15)'
        }}
      >
        {/* Sidebar Brand Header */}
        <div
          style={{
            padding: '1.25rem 1.25rem',
            display: 'flex',
            alignItems: 'center',
            justifyContent: sidebarCollapsed ? 'center' : 'space-between',
            borderBottom: '1px solid rgba(255, 255, 255, 0.08)'
          }}
        >
          <div style={{ display: 'flex', alignItems: 'center', gap: '0.75rem', overflow: 'hidden' }}>
            <div
              style={{
                width: '2.5rem',
                height: '2.5rem',
                minWidth: '2.5rem',
                background: 'linear-gradient(135deg, var(--primary) 0%, var(--accent) 100%)',
                borderRadius: 'var(--radius-md)',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                color: 'white',
                fontWeight: 800,
                fontSize: '1.1rem',
                boxShadow: '0 4px 12px rgba(14, 165, 233, 0.4)'
              }}
            >
              <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round">
                <path d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10z" />
              </svg>
            </div>
            {!sidebarCollapsed && (
              <div style={{ display: 'flex', flexDirection: 'column' }}>
                <span style={{ fontWeight: 800, fontSize: '1rem', letterSpacing: '-0.02em', color: '#ffffff' }}>
                  CESFAM <span style={{ color: 'var(--primary)', fontWeight: 600 }}>Admin</span>
                </span>
                <span style={{ fontSize: '0.725rem', color: '#94a3b8', textTransform: 'uppercase', letterSpacing: '0.05em' }}>
                  Módulo de Gestión
                </span>
              </div>
            )}
          </div>

          <button
            onClick={() => setSidebarCollapsed(!sidebarCollapsed)}
            style={{
              background: 'rgba(255, 255, 255, 0.06)',
              border: '1px solid rgba(255, 255, 255, 0.1)',
              borderRadius: 'var(--radius-sm)',
              color: '#94a3b8',
              padding: '0.35rem',
              cursor: 'pointer',
              display: sidebarCollapsed ? 'none' : 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              transition: 'var(--transition)'
            }}
            title={sidebarCollapsed ? 'Expandir barra lateral' : 'Contraer barra lateral'}
          >
            <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round">
              <polyline points="15 18 9 12 15 6" />
            </svg>
          </button>
        </div>

        {/* Sidebar Nav Items */}
        <nav style={{ padding: '1.25rem 0.75rem', display: 'flex', flexDirection: 'column', gap: '0.5rem', flex: 1 }}>
          {!sidebarCollapsed && (
            <div style={{ padding: '0 0.5rem 0.25rem', fontSize: '0.7rem', fontWeight: 700, color: '#64748b', textTransform: 'uppercase', letterSpacing: '0.08em' }}>
              Módulos Administrativos
            </div>
          )}

          {/* 1. Gestión de Personal */}
          <button
            onClick={() => setCurrentView('users')}
            style={{
              display: 'flex',
              alignItems: 'center',
              gap: '0.875rem',
              width: '100%',
              padding: '0.75rem 0.875rem',
              borderRadius: 'var(--radius-md)',
              border: 'none',
              background: currentView === 'users' ? 'linear-gradient(135deg, rgba(14, 165, 233, 0.2) 0%, rgba(14, 165, 233, 0.05) 100%)' : 'transparent',
              color: currentView === 'users' ? '#38bdf8' : '#94a3b8',
              fontWeight: currentView === 'users' ? 700 : 500,
              fontSize: '0.9rem',
              cursor: 'pointer',
              textAlign: 'left',
              transition: 'all 0.2s ease',
              borderLeft: currentView === 'users' ? '3px solid var(--primary)' : '3px solid transparent'
            }}
            title="Gestión de Personal y Usuarios"
          >
            <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round">
              <path d="M17 21v-2a4 4 0 0 0-4-4H5a4 4 0 0 0-4 4v2" />
              <circle cx="9" cy="7" r="4" />
              <path d="M23 21v-2a4 4 0 0 0-3-3.87" />
              <path d="M16 3.13a4 4 0 0 1 0 7.75" />
            </svg>
            {!sidebarCollapsed && <span>Gestión de Personal</span>}
          </button>

          {/* 2. Mantenedores Clínicos (CRUD Genérico) */}
          <button
            onClick={() => setCurrentView('crud')}
            style={{
              display: 'flex',
              alignItems: 'center',
              gap: '0.875rem',
              width: '100%',
              padding: '0.75rem 0.875rem',
              borderRadius: 'var(--radius-md)',
              border: 'none',
              background: currentView === 'crud' ? 'linear-gradient(135deg, rgba(14, 165, 233, 0.2) 0%, rgba(14, 165, 233, 0.05) 100%)' : 'transparent',
              color: currentView === 'crud' ? '#38bdf8' : '#94a3b8',
              fontWeight: currentView === 'crud' ? 700 : 500,
              fontSize: '0.9rem',
              cursor: 'pointer',
              textAlign: 'left',
              transition: 'all 0.2s ease',
              borderLeft: currentView === 'crud' ? '3px solid var(--primary)' : '3px solid transparent'
            }}
            title="Mantenedores Clínicos (Fármacos / Especialidades)"
          >
            <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round">
              <rect x="3" y="3" width="7" height="7" rx="1" />
              <rect x="14" y="3" width="7" height="7" rx="1" />
              <rect x="14" y="14" width="7" height="7" rx="1" />
              <rect x="3" y="14" width="7" height="7" rx="1" />
            </svg>
            {!sidebarCollapsed && <span>Mantenedores Clínicos</span>}
          </button>

          {/* 3. Reportes y Estadísticas */}
          <button
            onClick={() => setCurrentView('reports')}
            style={{
              display: 'flex',
              alignItems: 'center',
              gap: '0.875rem',
              width: '100%',
              padding: '0.75rem 0.875rem',
              borderRadius: 'var(--radius-md)',
              border: 'none',
              background: currentView === 'reports' ? 'linear-gradient(135deg, rgba(14, 165, 233, 0.2) 0%, rgba(14, 165, 233, 0.05) 100%)' : 'transparent',
              color: currentView === 'reports' ? '#38bdf8' : '#94a3b8',
              fontWeight: currentView === 'reports' ? 700 : 500,
              fontSize: '0.9rem',
              cursor: 'pointer',
              textAlign: 'left',
              transition: 'all 0.2s ease',
              borderLeft: currentView === 'reports' ? '3px solid var(--primary)' : '3px solid transparent'
            }}
            title="Reportes y Estadísticas Clínicas"
          >
            <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round">
              <line x1="18" y1="20" x2="18" y2="10" />
              <line x1="12" y1="20" x2="12" y2="4" />
              <line x1="6" y1="20" x2="6" y2="14" />
            </svg>
            {!sidebarCollapsed && <span>Reportes y Métricas</span>}
          </button>

          {!sidebarCollapsed && (
            <div style={{ marginTop: '1.5rem', padding: '0 0.5rem 0.25rem', fontSize: '0.7rem', fontWeight: 700, color: '#64748b', textTransform: 'uppercase', letterSpacing: '0.08em' }}>
              Sistema & Auditoría
            </div>
          )}

          {/* Enlace simulado: Auditoría */}
          <button
            onClick={() => showToast('Módulo de Auditoría y Trazabilidad en modo demostración.')}
            style={{
              display: 'flex',
              alignItems: 'center',
              gap: '0.875rem',
              width: '100%',
              padding: '0.75rem 0.875rem',
              borderRadius: 'var(--radius-md)',
              border: 'none',
              background: 'transparent',
              color: '#94a3b8',
              fontWeight: 500,
              fontSize: '0.9rem',
              cursor: 'pointer',
              textAlign: 'left',
              transition: 'all 0.2s ease'
            }}
            title="Logs y Auditoría de Fichas"
          >
            <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round">
              <path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z" />
              <polyline points="14 2 14 8 20 8" />
              <line x1="16" y1="13" x2="8" y2="13" />
              <line x1="16" y1="17" x2="8" y2="17" />
              <polyline points="10 9 9 9 8 9" />
            </svg>
            {!sidebarCollapsed && <span>Auditoría de Fichas</span>}
          </button>
        </nav>

        {/* Sidebar Footer / System Badge */}
        {!sidebarCollapsed && (
          <div
            style={{
              padding: '1rem 1.25rem',
              borderTop: '1px solid rgba(255, 255, 255, 0.08)',
              backgroundColor: 'rgba(0, 0, 0, 0.2)',
              display: 'flex',
              flexDirection: 'column',
              gap: '0.4rem'
            }}
          >
            <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', fontSize: '0.75rem', color: '#10b981', fontWeight: 600 }}>
              <span style={{ width: '8px', height: '8px', borderRadius: '50%', backgroundColor: '#10b981', display: 'inline-block', boxShadow: '0 0 8px #10b981' }} />
              <span>Servidor Clínico Activo</span>
            </div>
            <span style={{ fontSize: '0.7rem', color: '#64748b' }}>
              {adminUser.serverStatus}
            </span>
          </div>
        )}
      </aside>

      {/* Main Administrative Container */}
      <div style={{ flex: 1, display: 'flex', flexDirection: 'column', minWidth: 0 }}>
        {/* Top Header */}
        <header className="main-header" style={{ position: 'sticky', top: 0, zIndex: 40 }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: '1rem' }}>
            {sidebarCollapsed && (
              <button
                onClick={() => setSidebarCollapsed(false)}
                style={{
                  background: 'none',
                  border: '1px solid var(--border)',
                  borderRadius: 'var(--radius-sm)',
                  padding: '0.4rem 0.6rem',
                  cursor: 'pointer',
                  color: 'var(--text-muted)',
                  display: 'flex',
                  alignItems: 'center'
                }}
                title="Expandir menú lateral"
              >
                <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round">
                  <line x1="3" y1="12" x2="21" y2="12" />
                  <line x1="3" y1="6" x2="21" y2="6" />
                  <line x1="3" y1="18" x2="21" y2="18" />
                </svg>
              </button>
            )}
            <div>
              <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
                <span style={{ fontSize: '1.05rem', fontWeight: 700, color: 'var(--text-main)' }}>
                  Panel de Control Administrativo
                </span>
                <span
                  style={{
                    fontSize: '0.7rem',
                    fontWeight: 700,
                    color: 'var(--primary-dark)',
                    backgroundColor: 'var(--primary-light)',
                    padding: '0.15rem 0.5rem',
                    borderRadius: 'var(--radius-full)',
                    border: '1px solid rgba(14, 165, 233, 0.3)'
                  }}
                >
                  SECUNDARIO
                </span>
              </div>
              <span style={{ fontSize: '0.78rem', color: 'var(--text-muted)' }}>
                {adminUser.cesfam}
              </span>
            </div>
          </div>

          {/* Header Right Group */}
          <div className="header-user-info">
            {/* User Profile Badge */}
            <div className="user-badge" style={{ backgroundColor: '#f1f5f9', borderColor: '#cbd5e1' }}>
              <div className="user-avatar" style={{ backgroundColor: '#0f172a' }}>
                {adminUser.avatar}
              </div>
              <span className="user-name" style={{ color: '#0f172a' }}>
                {adminUser.name} / {adminUser.role}
              </span>
            </div>

            {/* Institutional Live Clock */}
            <div className="header-time">
              <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round" style={{ color: 'var(--primary)' }}>
                <circle cx="12" cy="12" r="10" />
                <polyline points="12 6 12 12 16 14" />
              </svg>
              <span>{formatDateTime(currentTime)}</span>
            </div>

            {/* Logout Button */}
            <button onClick={handleLogout} className="btn-logout" title="Cerrar sesión de Administrador">
              <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round">
                <path d="M9 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h4" />
                <polyline points="16 17 21 12 16 7" />
                <line x1="21" y1="12" x2="9" y2="12" />
              </svg>
              <span>Cerrar Sesión</span>
            </button>
          </div>
        </header>

        {/* Content Area */}
        <main className="main-content" style={{ flex: 1, padding: '2rem 2.5rem' }}>
          {renderContentView()}
        </main>
      </div>
    </div>
  );
}

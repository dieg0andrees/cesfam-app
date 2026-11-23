import { useEffect, useState } from 'react';
import { NavLink, Outlet, useNavigate } from 'react-router-dom';
import {
  CalendarCheck,
  ChevronLeft,
  Clock,
  LogOut,
  DoorOpen,
  Send,
  FlaskConical,
  GraduationCap,
  Menu,
  Pill,
  Settings,
  Shield,
  ShieldCheck,
  Stethoscope,
  Users,
  X,
} from 'lucide-react';
import ToastProvider from '../components/admin/ToastProvider';
import { useAuth } from '../context/AuthContext';
import { useCesfam } from '../context/CesfamContext';
import '../styles/admin.css';

// Debe coincidir con el breakpoint de src/styles/admin.css.
const MEDIA_MOVIL = '(max-width: 992px)';

const SECCIONES_MENU = [
  {
    titulo: 'Personal y acceso',
    items: [
      { ruta: 'usuarios', etiqueta: 'Usuarios', Icono: Users },
      { ruta: 'roles', etiqueta: 'Roles', Icono: ShieldCheck },
      { ruta: 'profesionales', etiqueta: 'Profesionales', Icono: Stethoscope },
    ],
  },
  {
    titulo: 'Mantenedores clínicos',
    items: [
      { ruta: 'especialidades', etiqueta: 'Especialidades médicas', Icono: GraduationCap },
      { ruta: 'estados-cita', etiqueta: 'Estados de cita', Icono: CalendarCheck },
      { ruta: 'farmacos', etiqueta: 'Fármacos', Icono: Pill },
      { ruta: 'tipos-examen', etiqueta: 'Tipos de examen', Icono: FlaskConical },
      { ruta: 'box', etiqueta: 'Box de atención', Icono: DoorOpen },
      { ruta: 'destinos-derivacion', etiqueta: 'Destinos de derivación', Icono: Send },
    ],
  },
  {
    titulo: 'Configuración',
    items: [{ ruta: 'parametros', etiqueta: 'Parámetros del CESFAM', Icono: Settings }],
  },
];

const formatearFechaHora = (fecha) => {
  const capitalizar = (texto) => texto.charAt(0).toUpperCase() + texto.slice(1);
  const diaSemana = capitalizar(fecha.toLocaleString('es-CL', { weekday: 'long' }));
  const mes = capitalizar(fecha.toLocaleString('es-CL', { month: 'long' }));
  const hora = fecha.toLocaleTimeString('es-CL', { hour: '2-digit', minute: '2-digit', second: '2-digit' });
  return `${diaSemana}, ${fecha.getDate()} de ${mes} ${fecha.getFullYear()} | ${hora}`;
};

// Componente aparte para que el tic del reloj no vuelva a renderizar la página activa.
function RelojInstitucional() {
  const [ahora, setAhora] = useState(() => new Date());

  useEffect(() => {
    const timer = setInterval(() => setAhora(new Date()), 1000);
    return () => clearInterval(timer);
  }, []);

  return (
    <div className="header-time">
      <Clock size={16} color="var(--primary)" strokeWidth={2.5} />
      <span>{formatearFechaHora(ahora)}</span>
    </div>
  );
}

/**
 * AdminPortalLayout — Contenedor del Portal de Administración (/admin/*).
 * Diseño basado en src/mockups-portafolio/AdminLayout.jsx.
 */
export default function AdminPortalLayout() {
  const navigate = useNavigate();
  const { user, logout } = useAuth();
  const { parametros } = useCesfam();
  const [colapsado, setColapsado] = useState(false);

  const cerrarSesion = () => {
    if (window.confirm('¿Desea cerrar la sesión de administración?')) {
      logout();
      navigate('/login', { replace: true });
    }
  };
  const [menuMovilAbierto, setMenuMovilAbierto] = useState(false);

  const cerrarMenuMovil = () => setMenuMovilAbierto(false);

  // En móvil abre el menú como panel deslizable; en escritorio expande el menú colapsado.
  const abrirMenu = () => {
    if (window.matchMedia(MEDIA_MOVIL).matches) {
      setMenuMovilAbierto(true);
    } else {
      setColapsado(false);
    }
  };

  const clasesSidebar = ['admin-sidebar', colapsado && 'collapsed', menuMovilAbierto && 'mobile-open']
    .filter(Boolean)
    .join(' ');

  return (
    <ToastProvider>
      <div className="admin-shell">
        {menuMovilAbierto && <div className="admin-sidebar-overlay" onClick={cerrarMenuMovil} aria-hidden="true" />}

        <aside className={clasesSidebar} aria-label="Menú de administración">
          <div className="admin-sidebar-brand">
            <div style={{ display: 'flex', alignItems: 'center', gap: '0.75rem', overflow: 'hidden' }}>
              <button
                type="button"
                className="admin-brand-icon"
                onClick={() => colapsado && setColapsado(false)}
                style={{ border: 'none', cursor: colapsado ? 'pointer' : 'default' }}
                title={colapsado ? 'Expandir menú lateral' : undefined}
                aria-label={colapsado ? 'Expandir menú lateral' : 'CESFAM Admin'}
              >
                <Shield size={20} strokeWidth={2.5} />
              </button>
              {(!colapsado || menuMovilAbierto) && (
                <div className="admin-brand-text">
                  <span className="admin-brand-title">
                    CESFAM <span>Admin</span>
                  </span>
                  <span className="admin-brand-subtitle">Módulo de Gestión</span>
                </div>
              )}
            </div>

            {!colapsado && (
              <button
                type="button"
                className="admin-sidebar-toggle desktop-only"
                onClick={() => setColapsado(true)}
                title="Contraer menú lateral"
                aria-label="Contraer menú lateral"
              >
                <ChevronLeft size={16} />
              </button>
            )}
            {menuMovilAbierto && (
              <button type="button" className="admin-sidebar-toggle" onClick={cerrarMenuMovil} aria-label="Cerrar menú">
                <X size={16} />
              </button>
            )}
          </div>

          <nav className="admin-nav">
            {SECCIONES_MENU.map((seccion, indice) => (
              <div key={seccion.titulo} style={{ display: 'flex', flexDirection: 'column', gap: '0.35rem', marginTop: indice > 0 ? '1rem' : 0 }}>
                {(!colapsado || menuMovilAbierto) && <div className="admin-nav-section">{seccion.titulo}</div>}
                {seccion.items.map(({ ruta, etiqueta, Icono }) => (
                  <NavLink
                    key={ruta}
                    to={ruta}
                    className={({ isActive }) => `admin-nav-link ${isActive ? 'active' : ''}`}
                    onClick={cerrarMenuMovil}
                    title={etiqueta}
                  >
                    <Icono size={20} strokeWidth={2.2} />
                    {(!colapsado || menuMovilAbierto) && <span>{etiqueta}</span>}
                  </NavLink>
                ))}
              </div>
            ))}
          </nav>

          {(!colapsado || menuMovilAbierto) && (
            <div className="admin-sidebar-footer">
              <span style={{ color: 'var(--success)', fontWeight: 600 }}>Conectado a la API</span>
              <span style={{ color: '#64748b' }}>Datos del CESFAM</span>
            </div>
          )}
        </aside>

        <div className="admin-main">
          <header className="main-header admin-header">
            <div className="admin-header-left">
              <button
                type="button"
                className={`admin-menu-button ${colapsado ? 'visible' : ''}`}
                onClick={abrirMenu}
                aria-label="Abrir menú"
              >
                <Menu size={18} />
              </button>
              <div style={{ minWidth: 0 }}>
                <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', flexWrap: 'wrap' }}>
                  <span className="admin-header-title">Portal de Administración</span>
                  <span className="admin-pill">SECUNDARIO</span>
                </div>
                <span className="admin-header-subtitle">{parametros?.nombre_cesfam || user?.cesfam_nombre}</span>
              </div>
            </div>

            <div className="header-user-info">
              <div className="user-badge" style={{ backgroundColor: '#f1f5f9', borderColor: '#cbd5e1' }}>
                <div className="user-avatar" style={{ backgroundColor: '#0f172a' }}>
                  {user?.avatar}
                </div>
                <span className="user-name" style={{ color: '#0f172a' }}>
                  {user?.nombre} / {user?.rolNombre}
                </span>
              </div>
              <RelojInstitucional />
              <button type="button" onClick={cerrarSesion} className="btn-logout" title="Cerrar sesión de administración">
                <LogOut size={16} strokeWidth={2.5} />
                <span>Cerrar Sesión</span>
              </button>
            </div>
          </header>

          <main className="admin-content">
            <Outlet />
          </main>
        </div>
      </div>
    </ToastProvider>
  );
}

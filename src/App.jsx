import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom';
import MainLayout from './layouts/MainLayout';
import Home from './pages/Home';
import PacientesCitados from './pages/PacientesCitados';
import BuscarPacientes from './pages/BuscarPacientes';
import ConsultaClinica from './pages/ConsultaClinica';
import FichaDemografica from './pages/FichaDemografica';
import HistorialMedico from './pages/HistorialMedico';
import SecretariaHome from './pages/SecretariaHome';
import PortalPaciente from './pages/PortalPaciente';
import Login from './pages/Login';
import AdminLayout from './mockups-portafolio/AdminLayout';
import AdminPortalLayout from './layouts/AdminPortalLayout';
import EstadosCitaPage from './pages/admin/EstadosCitaPage';
import RolesPage from './pages/admin/RolesPage';
import TiposExamenPage from './pages/admin/TiposExamenPage';
import BoxPage from './pages/admin/BoxPage';
import DestinosDerivacionPage from './pages/admin/DestinosDerivacionPage';
import FarmacosPage from './pages/admin/FarmacosPage';
import ProfesionalesPage from './pages/admin/ProfesionalesPage';
import EspecialidadesPage from './pages/admin/EspecialidadesPage';
import ParametrosCesfamPage from './pages/admin/ParametrosCesfamPage';
import UsuariosPage from './pages/admin/UsuariosPage';
import { AuthProvider, CLINICAL_ROLES, ADMINISTRATIVE_ROLES, PATIENT_ROLES, useAuth } from './context/AuthContext';
import { CesfamProvider } from './context/CesfamContext';
import ProtectedRoute from './components/ProtectedRoute';
import GestorOffline from './offline/GestorOffline';
import './App.css';

// Página de inicio según el rol: el administrador tiene su propio portal y no usa la vista clínica.
function InicioSegunRol() {
  const { user } = useAuth();
  if (user?.rol === 'admin') {
    return <Navigate to="/admin" replace />;
  }
  return <Home />;
}

function App() {
  return (
    <AuthProvider>
      <CesfamProvider>
      {/* Modo sin conexión de la matrona: conexión, datos del día y envío de pendientes */}
      <GestorOffline />
      <BrowserRouter>
        <Routes>

          {/* ══════════════════════════════════════════════════════
              PORTAL PRINCIPAL CESFAM (Protegido con Autenticación)
          ══════════════════════════════════════════════════════ */}
          <Route
            path="/"
            element={
              <ProtectedRoute>
                <MainLayout />
              </ProtectedRoute>
            }
          >
            {/* Dashboard Principal (Renderizado condicional por rol) */}
            <Route index element={<InicioSegunRol />} />

            {/* ── RUTAS EXCLUSIVAS DE ROL CLÍNICO (Matrona / Médico) ── */}
            <Route
              path="citados"
              element={
                <ProtectedRoute allowedRoles={CLINICAL_ROLES}>
                  <PacientesCitados />
                </ProtectedRoute>
              }
            />
            {/* Alias de ruta por compatibilidad de URL directa */}
            <Route
              path="pacientes-citados"
              element={
                <ProtectedRoute allowedRoles={CLINICAL_ROLES}>
                  <PacientesCitados />
                </ProtectedRoute>
              }
            />
            {/* ── RUTAS COMPARTIDAS (Clínico y Secretaría / SOME) ── */}
            <Route
              path="buscar"
              element={
                <ProtectedRoute allowedRoles={[...CLINICAL_ROLES, ...ADMINISTRATIVE_ROLES]}>
                  <BuscarPacientes />
                </ProtectedRoute>
              }
            />
            <Route
              path="pacientes/:idPaciente/demografia"
              element={
                <ProtectedRoute allowedRoles={[...CLINICAL_ROLES, ...ADMINISTRATIVE_ROLES]}>
                  <FichaDemografica />
                </ProtectedRoute>
              }
            />
            <Route
              path="pacientes/:idPaciente/demografico"
              element={
                <ProtectedRoute allowedRoles={[...CLINICAL_ROLES, ...ADMINISTRATIVE_ROLES]}>
                  <FichaDemografica />
                </ProtectedRoute>
              }
            />
            <Route
              path="pacientes/:idPaciente/ficha"
              element={
                <ProtectedRoute allowedRoles={[...CLINICAL_ROLES, ...ADMINISTRATIVE_ROLES]}>
                  <FichaDemografica />
                </ProtectedRoute>
              }
            />
            <Route
              path="pacientes/:idPaciente/historial"
              element={
                <ProtectedRoute allowedRoles={CLINICAL_ROLES}>
                  <HistorialMedico />
                </ProtectedRoute>
              }
            />
            <Route
              path="consulta"
              element={
                <ProtectedRoute allowedRoles={CLINICAL_ROLES}>
                  <Navigate to="/citados" replace />
                </ProtectedRoute>
              }
            />
            <Route
              path="consulta/:idPaciente"
              element={
                <ProtectedRoute allowedRoles={CLINICAL_ROLES}>
                  <ConsultaClinica />
                </ProtectedRoute>
              }
            />
            <Route
              path="consulta/cita/:id_cita"
              element={
                <ProtectedRoute allowedRoles={CLINICAL_ROLES}>
                  <ConsultaClinica />
                </ProtectedRoute>
              }
            />
            <Route
              path="ficha/:id_cita"
              element={
                <ProtectedRoute allowedRoles={CLINICAL_ROLES}>
                  <ConsultaClinica />
                </ProtectedRoute>
              }
            />

            {/* ── RUTAS EXCLUSIVAS DE ROL ADMINISTRATIVO (Secretaría / SOME) ── */}
            <Route
              path="recepcion"
              element={
                <ProtectedRoute allowedRoles={ADMINISTRATIVE_ROLES}>
                  <SecretariaHome />
                </ProtectedRoute>
              }
            />
            <Route
              path="secretaria"
              element={
                <ProtectedRoute allowedRoles={ADMINISTRATIVE_ROLES}>
                  <SecretariaHome />
                </ProtectedRoute>
              }
            />

            {/* ── RUTAS EXCLUSIVAS DE ROL PACIENTE (Portal Paciente) ── */}
            <Route
              path="mi-salud"
              element={
                <ProtectedRoute allowedRoles={PATIENT_ROLES}>
                  <PortalPaciente />
                </ProtectedRoute>
              }
            />
          </Route>

          {/* ══════════════════════════════════════════════════════
              PORTAL DE ADMINISTRACIÓN Y MANTENEDORES
          ══════════════════════════════════════════════════════ */}
          <Route
            path="/admin"
            element={
              <ProtectedRoute allowedRoles={['admin', 'administrador']}>
                <AdminPortalLayout />
              </ProtectedRoute>
            }
          >
            <Route index element={<Navigate to="estados-cita" replace />} />
            <Route path="usuarios" element={<UsuariosPage />} />
            <Route path="roles" element={<RolesPage />} />
            <Route path="estados-cita" element={<EstadosCitaPage />} />
            <Route path="farmacos" element={<FarmacosPage />} />
            <Route path="tipos-examen" element={<TiposExamenPage />} />
            <Route path="box" element={<BoxPage />} />
            <Route path="destinos-derivacion" element={<DestinosDerivacionPage />} />
            <Route path="profesionales" element={<ProfesionalesPage />} />
            <Route path="especialidades" element={<EspecialidadesPage />} />
            <Route path="parametros" element={<ParametrosCesfamPage />} />
            <Route path="*" element={<Navigate to="/admin" replace />} />
          </Route>

          {/* Mockups Portafolio - Referencia visual (Protegido con sesión activa) */}
          <Route
            path="/mockups/admin"
            element={
              <ProtectedRoute>
                <AdminLayout />
              </ProtectedRoute>
            }
          />
          <Route
            path="/mockups/admin/personal"
            element={
              <ProtectedRoute>
                <AdminLayout defaultView="users" />
              </ProtectedRoute>
            }
          />
          <Route
            path="/mockups/admin/mantenedores"
            element={
              <ProtectedRoute>
                <AdminLayout defaultView="crud" />
              </ProtectedRoute>
            }
          />
          <Route
            path="/mockups/admin/reportes"
            element={
              <ProtectedRoute>
                <AdminLayout defaultView="reports" />
              </ProtectedRoute>
            }
          />

          {/* Ruta Pública: Login */}
          <Route path="/login" element={<Login />} />
          
          {/* Redirección ante ruta no encontrada */}
          <Route path="*" element={<Navigate to="/" replace />} />
        </Routes>
      </BrowserRouter>
      </CesfamProvider>
    </AuthProvider>
  );
}

export default App;

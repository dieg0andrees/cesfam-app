import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom';
import MainLayout from './layouts/MainLayout';
import Home from './pages/Home';
import PacientesCitados from './pages/PacientesCitados';
import BuscarPacientes from './pages/BuscarPacientes';
import ConsultaClinica from './pages/ConsultaClinica';
import FichaDemografica from './pages/FichaDemografica';
import HistorialMedico from './pages/HistorialMedico';
import RecepcionSecretaria from './pages/RecepcionSecretaria';
import Login from './pages/Login';
import AdminLayout from './mockups-portafolio/AdminLayout';
import AdminPortalLayout from './layouts/AdminPortalLayout';
import EstadosCitaPage from './pages/admin/EstadosCitaPage';
import RolesPage from './pages/admin/RolesPage';
import TiposExamenPage from './pages/admin/TiposExamenPage';
import BoxPage from './pages/admin/BoxPage';
import MantenedorPendiente from './pages/admin/MantenedorPendiente';
import './App.css';

// Simple authentication route guard for clinical portal
function ProtectedRoute({ children }) {
  const isAuth = !!localStorage.getItem('cesfam_auth');
  return isAuth ? children : <Navigate to="/login" replace />;
}

function App() {
  return (
    <BrowserRouter>
      <Routes>
        {/* Protected Clinical Portal Routes */}
        <Route
          path="/"
          element={
            <ProtectedRoute>
              <MainLayout />
            </ProtectedRoute>
          }
        >
          <Route index element={<Home />} />
          <Route path="citados" element={<PacientesCitados />} />
          <Route path="buscar" element={<BuscarPacientes />} />
          <Route path="pacientes/:idPaciente/demografia" element={<FichaDemografica />} />
          <Route path="pacientes/:idPaciente/demografico" element={<FichaDemografica />} />
          <Route path="pacientes/:idPaciente/ficha" element={<FichaDemografica />} />
          <Route path="pacientes/:idPaciente/historial" element={<HistorialMedico />} />
          <Route path="consulta/:idPaciente" element={<ConsultaClinica />} />
          <Route path="consulta/cita/:id_cita" element={<ConsultaClinica />} />
          <Route path="ficha/:id_cita" element={<ConsultaClinica />} />
          <Route path="recepcion" element={<RecepcionSecretaria />} />
        </Route>

        {/* Portal de Administración (aplicación secundaria) */}
        {/* TODO(auth): proteger /admin con un guard que solo permita el rol Administrador
            (redirigir a /login si no hay sesión y mostrar "sin permiso" ante 403). */}
        <Route path="/admin" element={<AdminPortalLayout />}>
          <Route index element={<Navigate to="estados-cita" replace />} />
          <Route path="usuarios" element={<MantenedorPendiente titulo="Usuarios" />} />
          <Route path="roles" element={<RolesPage />} />
          <Route path="estados-cita" element={<EstadosCitaPage />} />
          <Route path="farmacos" element={<MantenedorPendiente titulo="Fármacos" />} />
          <Route path="tipos-examen" element={<TiposExamenPage />} />
          <Route path="box" element={<BoxPage />} />
          <Route path="plantillas-anamnesis" element={<MantenedorPendiente titulo="Plantillas de anamnesis" />} />
          <Route path="parametros" element={<MantenedorPendiente titulo="Parámetros del CESFAM" />} />
          <Route path="*" element={<Navigate to="/admin" replace />} />
        </Route>

        {/* Mockups Portafolio - Referencia visual del Módulo de Administración */}
        <Route path="/mockups/admin" element={<AdminLayout />} />
        <Route path="/mockups/admin/personal" element={<AdminLayout defaultView="users" />} />
        <Route path="/mockups/admin/mantenedores" element={<AdminLayout defaultView="crud" />} />
        <Route path="/mockups/admin/reportes" element={<AdminLayout defaultView="reports" />} />

        {/* Public Routes */}
        <Route path="/login" element={<Login />} />
        
        {/* Redirect unknown routes */}
        <Route path="*" element={<Navigate to="/" replace />} />
      </Routes>
    </BrowserRouter>
  );
}

export default App;

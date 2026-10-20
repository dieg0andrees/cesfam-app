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

        {/* Mockups Portafolio - Módulo de Administración */}
        <Route path="/admin" element={<AdminLayout />} />
        <Route path="/admin/personal" element={<AdminLayout defaultView="users" />} />
        <Route path="/admin/mantenedores" element={<AdminLayout defaultView="crud" />} />
        <Route path="/admin/reportes" element={<AdminLayout defaultView="reports" />} />

        {/* Public Routes */}
        <Route path="/login" element={<Login />} />
        
        {/* Redirect unknown routes */}
        <Route path="*" element={<Navigate to="/" replace />} />
      </Routes>
    </BrowserRouter>
  );
}

export default App;

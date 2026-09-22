import { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import { apiClient } from '../api/axiosConfig';

export default function Home() {
  const [citasCount, setCitasCount] = useState(0);
  const [nombreProfesional, setNombreProfesional] = useState('');
  const [cargando, setCargando] = useState(true);
  const [error, setError] = useState(null);

  useEffect(() => {
    const cargarDatos = async () => {
      try {
        setCargando(true);
        setError(null);
        const response = await apiClient.get('/citas/');
        const data = response.data || [];
        setCitasCount(data.length);

        if (data.length > 0 && data[0]?.profesional) {
          const prof = data[0].profesional;
          setNombreProfesional(`${prof.nombres} ${prof.apellidos}`);
        }
      } catch (err) {
        console.error('Error al cargar datos en Home:', err);
        setError('No se pudieron obtener las citas desde el servidor.');
      } finally {
        setCargando(false);
      }
    };

    cargarDatos();
  }, []);

  return (
    <div className="home-container">
      {/* Welcome Banner */}
      <div className="welcome-banner">
        <div className="welcome-text">
          <h1>¡Hola{nombreProfesional ? `, ${nombreProfesional}` : ''}! 🌸</h1>
          <p>Bienvenida a tu portal de gestión clínica. Que tengas una excelente jornada.</p>
        </div>
        <div className="counter-container">
          <span className="counter-title">Citas Pendientes Hoy</span>
          <span className="counter-value">{cargando ? '...' : citasCount}</span>
        </div>
      </div>

      {error && (
        <div style={{ padding: '0.75rem 1rem', color: '#dc2626', backgroundColor: '#fee2e2', borderRadius: '6px', marginBottom: '1rem', textAlign: 'center', fontSize: '0.9rem' }}>
          {error}
        </div>
      )}

      {/* Main Access Cards */}
      <div className="home-grid">
        <Link to="/citados" className="home-card card-citados">
          <div className="card-icon-wrapper">
            <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round">
              <path d="M17 21v-2a4 4 0 0 0-4-4H5a4 4 0 0 0-4 4v2"></path>
              <circle cx="9" cy="7" r="4"></circle>
              <path d="M23 21v-2a4 4 0 0 0-3-3.87"></path>
              <path d="M16 3.13a4 4 0 0 1 0 7.75"></path>
            </svg>
          </div>
          <h2 className="card-title">Pacientes Citados</h2>
          <p className="card-desc">
            Visualiza y gestiona la agenda diaria de consultas. Controla el estado de llegada, 
            realiza llamadas a viva voz e inicia el registro clínico de tus atenciones del día.
          </p>
          <div className="card-action-text">
            <span>Ver agenda de hoy</span>
            <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round">
              <line x1="5" y1="12" x2="19" y2="12"></line>
              <polyline points="12 5 19 12 12 19"></polyline>
            </svg>
          </div>
        </Link>

        <Link to="/buscar" className="home-card card-search">
          <div className="card-icon-wrapper">
            <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round">
              <circle cx="11" cy="11" r="8"></circle>
              <line x1="21" y1="21" x2="16.65" y2="16.65"></line>
            </svg>
          </div>
          <h2 className="card-title">Buscar Pacientes</h2>
          <p className="card-desc">
            Buscador global de fichas clínicas y registros del CESFAM. Localiza expedientes 
            históricos de pacientes mediante búsqueda por RUT, Nombre o Apellido.
          </p>
          <div className="card-action-text">
            <span>Buscar fichas clínicas</span>
            <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round">
              <line x1="5" y1="12" x2="19" y2="12"></line>
              <polyline points="12 5 19 12 12 19"></polyline>
            </svg>
          </div>
        </Link>
      </div>
    </div>
  );
}

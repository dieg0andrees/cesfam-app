import { useState } from 'react';
import { Link } from 'react-router-dom';
import { initialPatients } from '../data/mockPatients';

// Let's add some historical clinical records not currently in today's agenda to make searches rich!
const HISTORICAL_DB = [
  ...initialPatients,
  {
    id: 'h1',
    rut: '12.345.678-9',
    nombre: 'Gabriela Andrea Mistral Reyes',
    horaCita: '--',
    estado: 'Histórico',
    llegada: false,
    llamada: 0,
    motivo: 'Control Prenatal',
    edad: 38,
    ultimoControl: '2026-06-12',
    estadoFicha: 'Activa'
  },
  {
    id: 'h2',
    rut: '16.789.012-3',
    nombre: 'Isabel Margarita Allende Bonaldi',
    horaCita: '--',
    estado: 'Histórico',
    llegada: false,
    llamada: 0,
    motivo: 'Regulación de Fecundidad',
    edad: 31,
    ultimoControl: '2026-05-18',
    estadoFicha: 'Activa'
  },
  {
    id: 'h3',
    rut: '10.555.666-k',
    nombre: 'Michelle Bachelet Jeria',
    horaCita: '--',
    estado: 'Histórico',
    llegada: false,
    llamada: 0,
    motivo: 'Control Ginecología Especializada',
    edad: 52,
    ultimoControl: '2025-10-05',
    estadoFicha: 'Pasiva'
  },
  {
    id: 'h4',
    rut: '14.888.777-6',
    nombre: 'Elena Sofía Muñoz Tapia',
    horaCita: '--',
    estado: 'Histórico',
    llegada: false,
    llamada: 0,
    motivo: 'Control Puerperio',
    edad: 37,
    ultimoControl: '2026-04-10',
    estadoFicha: 'Activa'
  }
];

export default function BuscarPacientes() {
  const [searchQuery, setSearchQuery] = useState('');
  const [filterType, setFilterType] = useState('all'); // 'all', 'activa', 'pasiva'
  const [results, setResults] = useState([]); // Empty initially as requested
  const [hasSearched, setHasSearched] = useState(false);

  const handleSearch = (e) => {
    e.preventDefault();
    
    // If query is empty, let's show all or warn. We will search by clean string.
    const query = searchQuery.trim().toLowerCase();
    
    if (!query && filterType === 'all') {
      alert('Por favor, ingrese un RUT, nombre o seleccione un filtro específico.');
      return;
    }

    const filtered = HISTORICAL_DB.filter(patient => {
      const matchQuery = 
        patient.nombre.toLowerCase().includes(query) || 
        patient.rut.toLowerCase().includes(query) ||
        (patient.motivo && patient.motivo.toLowerCase().includes(query));
      
      const pFicha = patient.estadoFicha || (patient.estado === 'Atendido' ? 'Activa' : 'Activa');
      const matchFilter = 
        filterType === 'all' || 
        (filterType === 'activa' && pFicha === 'Activa') || 
        (filterType === 'pasiva' && pFicha === 'Pasiva');

      return matchQuery && matchFilter;
    });

    setResults(filtered);
    setHasSearched(true);
  };

  const handleClear = () => {
    setSearchQuery('');
    setFilterType('all');
    setResults([]);
    setHasSearched(false);
  };

  const handleVerHistorial = (nombre) => {
    alert(`Abriendo Historial Clínico Digital de: ${nombre}\n(Simulación de Visualización de Ficha)`);
  };

  return (
    <div className="buscar-container">
      {/* Page Header */}
      <div className="page-header">
        <div className="page-title-group">
          <h1 className="page-title">Buscador de Pacientes y Fichas Clínicas</h1>
          <span className="page-subtitle">Acceso global al histórico de atenciones y datos demográficos de pacientes del CESFAM.</span>
        </div>
        <Link to="/" className="btn-back">
          <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round">
            <line x1="19" y1="12" x2="5" y2="12"></line>
            <polyline points="12 19 5 12 12 5"></polyline>
          </svg>
          <span>Volver al Inicio</span>
        </Link>
      </div>

      {/* Search and Filters Card */}
      <div className="search-card">
        <form onSubmit={handleSearch} className="search-grid">
          <div className="form-group" style={{ gridColumn: 'span 2' }}>
            <label htmlFor="search-input" className="form-label">Buscar por RUT, Nombre o Diagnóstico/Motivo</label>
            <input
              id="search-input"
              type="text"
              className="form-input"
              placeholder="Ej: María Pinto o 18.456.789-0"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
            />
          </div>

          <div className="form-group">
            <label htmlFor="filter-select" className="form-label">Estado de la Ficha Clínica</label>
            <select
              id="filter-select"
              className="form-input"
              value={filterType}
              onChange={(e) => setFilterType(e.target.value)}
              style={{ paddingRight: '1.5rem', cursor: 'pointer' }}
            >
              <option value="all">Todos los estados</option>
              <option value="activa">Fichas Activas</option>
              <option value="pasiva">Fichas Pasivas / Históricas</option>
            </select>
          </div>

          <div className="search-buttons">
            <button type="submit" className="btn-search btn-search-primary">
              <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round">
                <circle cx="11" cy="11" r="8"></circle>
                <line x1="21" y1="21" x2="16.65" y2="16.65"></line>
              </svg>
              <span>Buscar</span>
            </button>
            <button type="button" onClick={handleClear} className="btn-search btn-search-clear">
              Limpiar filtros
            </button>
          </div>
        </form>
      </div>

      {/* Table Results container */}
      <div className="table-card">
        <div className="table-responsive">
          <table className="clinical-table">
            <thead>
              <tr>
                <th>RUT</th>
                <th>Paciente</th>
                <th>Edad</th>
                <th>Última Atención</th>
                <th>Estado Ficha</th>
                <th style={{ textAlign: 'right' }}>Ficha Clínica</th>
              </tr>
            </thead>
            <tbody>
              {!hasSearched ? (
                // Initial state (empty table placeholder)
                <tr>
                  <td colSpan="6">
                    <div className="empty-state">
                      <div className="empty-state-icon">🔍</div>
                      <h3 className="empty-state-title">Realice una búsqueda</h3>
                      <p className="empty-state-desc">
                        Ingrese el nombre o RUT del paciente en el formulario de arriba para cargar su historial clínico y ficha digital.
                      </p>
                    </div>
                  </td>
                </tr>
              ) : results.length === 0 ? (
                // No results found
                <tr>
                  <td colSpan="6">
                    <div className="empty-state" style={{ padding: '3.5rem 1rem' }}>
                      <div className="empty-state-icon" style={{ backgroundColor: 'var(--danger-light)', color: 'var(--danger)' }}>⚠️</div>
                      <h3 className="empty-state-title">Sin resultados coincidentes</h3>
                      <p className="empty-state-desc">
                        No encontramos registros clínicos con los criterios ingresados. Verifique el RUT o intente con términos de búsqueda diferentes.
                      </p>
                    </div>
                  </td>
                </tr>
              ) : (
                // Results listing
                results.map((patient) => {
                  const isFichaActiva = (patient.estadoFicha || 'Activa') === 'Activa';
                  return (
                    <tr key={patient.id}>
                      <td style={{ fontWeight: '700', fontFamily: 'monospace', fontSize: '0.95rem' }}>
                        {patient.rut}
                      </td>
                      <td>
                        <div style={{ fontWeight: '600' }}>{patient.nombre}</div>
                        <div style={{ fontSize: '0.75rem', color: 'var(--text-muted)' }}>
                          Último motivo: {patient.motivo || 'Control general'}
                        </div>
                      </td>
                      <td>{patient.edad} años</td>
                      <td>{patient.ultimoControl || 'Hoy'}</td>
                      <td>
                        <span className={`badge ${isFichaActiva ? 'badge-success' : 'badge-warning'}`} style={{ fontSize: '0.7rem' }}>
                          {isFichaActiva ? 'Activa' : 'Pasiva'}
                        </span>
                      </td>
                      <td style={{ textAlign: 'right' }}>
                        <button
                          onClick={() => handleVerHistorial(patient.nombre)}
                          className="btn-action btn-action-primary"
                          style={{ padding: '0.4rem 0.875rem' }}
                        >
                          <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round" style={{ marginRight: '0.25rem' }}>
                            <path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z"></path>
                            <polyline points="14 2 14 8 20 8"></polyline>
                            <line x1="16" y1="13" x2="8" y2="13"></line>
                            <line x1="16" y1="17" x2="8" y2="17"></line>
                            <polyline points="10 9 9 9 8 9"></polyline>
                          </svg>
                          Ver Ficha
                        </button>
                      </td>
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}

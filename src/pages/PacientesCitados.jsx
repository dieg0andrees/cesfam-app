import { useState, useEffect } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { apiClient } from '../api/axiosConfig';

export default function PacientesCitados() {
  const navigate = useNavigate();
  const [citas, setCitas] = useState([]);
  const [cargando, setCargando] = useState(true);
  const [error, setError] = useState(null);
  const [alertMessage, setAlertMessage] = useState('');

  // Fetch appointments from FastAPI endpoint /citas/
  useEffect(() => {
    const obtenerCitas = async () => {
      try {
        setCargando(true);
        setError(null);
        const response = await apiClient.get('/citas/');
        setCitas(response.data);
      } catch (err) {
        console.error('Error al obtener las citas:', err);
        setError('Ocurrió un error al cargar las citas desde el servidor.');
      } finally {
        setCargando(false);
      }
    };

    obtenerCitas();
  }, []);

  const getNombrePaciente = (p) => {
    if (!p) return 'el paciente';
    if (p.paciente) return `${p.paciente.nombres} ${p.paciente.apellidos}`;
    return p.nombre || 'Paciente';
  };

  // Toggle Arrival Checkbox
  const handleToggleLlegada = (id) => {
    const updated = citas.map(p => {
      const pId = p.id_cita ?? p.id;
      if (pId === id) {
        const nextLlegada = !p.llegada;
        triggerAlert(`Estado de llegada actualizado para: ${getNombrePaciente(p)}`);
        return { ...p, llegada: nextLlegada };
      }
      return p;
    });
    setCitas(updated);
  };

  // Action: Llamar
  const handleLlamar = (id) => {
    const updated = citas.map(p => {
      const pId = p.id_cita ?? p.id;
      if (pId === id) {
        const updatedCalls = (p.llamada || 0) + 1;
        triggerAlert(`📢 LLAMADO EN SALA: "${getNombrePaciente(p)}, favor de ingresar al box de Matrona." (Llamado N° ${updatedCalls})`);
        return { ...p, llamada: updatedCalls };
      }
      return p;
    });
    setCitas(updated);
  };

  // Action: No se presentó
  const handleNoSePresento = (id) => {
    const patient = citas.find(p => (p.id_cita ?? p.id) === id);
    const patientName = getNombrePaciente(patient);
    if (window.confirm(`¿Confirmar inasistencia para ${patientName}?`)) {
      const updated = citas.map(p => {
        const pId = p.id_cita ?? p.id;
        if (pId === id) {
          return { ...p, estado: 'No se presentó', llegada: false };
        }
        return p;
      });
      setCitas(updated);
      triggerAlert(`❌ Se registró la inasistencia de ${patientName}.`);
    }
  };

  // Action: Iniciar consulta
  const handleIniciarConsulta = (id) => {
    const patient = citas.find(p => (p.id_cita ?? p.id) === id);
    const patientName = getNombrePaciente(patient);
    if (patient && !patient.llegada) {
      if (!window.confirm(`Atención: El paciente ${patientName} no figura como "Llegado". ¿Desea iniciar la consulta de todas formas?`)) {
        return;
      }
    }
    
    if (patient && !patient.llegada) {
      const updated = citas.map(p => (p.id_cita ?? p.id) === id ? { ...p, llegada: true } : p);
      setCitas(updated);
    }
    
    navigate(`/consulta/${id}`);
  };


  const triggerAlert = (message) => {
    setAlertMessage(message);
    setTimeout(() => {
      setAlertMessage((current) => current === message ? '' : current);
    }, 6000);
  };

  // Helper for rendering badges
  const renderStatusBadge = (estado) => {
    switch (estado) {
      case 'Atendido':
        return <span className="badge badge-success">Atendido</span>;
      case 'No se presentó':
        return <span className="badge badge-danger">Inasistente</span>;
      case 'Agendado':
      default:
        return <span className="badge badge-warning">Agendado</span>;
    }
  };

  return (
    <div className="citados-container">
      {/* Page Header */}
      <div className="page-header">
        <div className="page-title-group">
          <h1 className="page-title">
            Pacientes citados de {citas[0]?.profesional ? `${citas[0].profesional.nombres} ${citas[0].profesional.apellidos}` : '...'}
          </h1>

          <span className="page-subtitle">Listado oficial de atenciones médicas y controles citados para la jornada de hoy.</span>
        </div>
        <div style={{ display: 'flex', gap: '0.75rem' }}>
          <Link to="/" className="btn-back">
            <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round">
              <line x1="19" y1="12" x2="5" y2="12"></line>
              <polyline points="12 19 5 12 12 5"></polyline>
            </svg>
            <span>Volver al Inicio</span>
          </Link>
        </div>
      </div>

      {/* Dynamic Alerts inside the portal */}
      {alertMessage && (
        <div className="alert-banner">
          <span>{alertMessage}</span>
          <button className="btn-alert-close" onClick={() => setAlertMessage('')}>&times;</button>
        </div>
      )}

      {/* Conditional rendering for loading and error states */}
      {cargando && (
        <div style={{ padding: '1rem', textAlign: 'center', fontWeight: '500', color: 'var(--primary-dark, #0284c7)' }}>
          Cargando citas...
        </div>
      )}
      
      {error && (
        <div style={{ padding: '1rem', color: '#dc2626', backgroundColor: '#fee2e2', borderRadius: '6px', marginBottom: '1rem', textAlign: 'center' }}>
          {error}
        </div>
      )}

      {/* Table Card container */}
      <div className="table-card">
        <div className="table-responsive">
          <table className="clinical-table">
            <thead>
              <tr>
                <th>Estado</th>
                <th>Nombre Paciente</th>
                <th>Hora Cita</th>
                <th style={{ textAlign: 'center' }}>Llegada (Sala de Espera)</th>
                <th style={{ textAlign: 'center' }}>Llamados Sala</th>
                <th style={{ textAlign: 'right' }}>Acciones Clínicas</th>
              </tr>
            </thead>
            <tbody>
              {citas.length === 0 && !cargando ? (
                <tr>
                  <td colSpan="6" style={{ textAlign: 'center', padding: '3rem', color: 'var(--text-muted)' }}>
                    No hay pacientes citados para hoy.
                  </td>
                </tr>
              ) : (
                citas.map((cita) => {
                  const isInactive = cita.estado === 'Atendido' || cita.estado === 'No se presentó';
                  const hora = cita.hora_cita || cita.horaCita || '';
                  const pacienteRut = cita.paciente?.rut || cita.rut;

                  return (
                    <tr key={cita.id_cita} style={{ opacity: isInactive ? 0.75 : 1 }}>
                      <td>{renderStatusBadge(cita.estado)}</td>
                      <td>
                        <div style={{ fontWeight: '600', color: isInactive ? 'var(--text-muted)' : 'var(--text-main)' }}>
                          {cita.paciente ? `${cita.paciente.nombres} ${cita.paciente.apellidos}` : 'Paciente no asignado'}
                        </div>
                        <div style={{ fontSize: '0.75rem', color: 'var(--text-muted)', marginTop: '0.15rem' }}>
                          {pacienteRut ? `RUT: ${pacienteRut}` : ''} {cita.edad ? `• ${cita.edad} años` : ''} {cita.motivo ? `• ${cita.motivo}` : ''}
                        </div>
                      </td>

                      <td style={{ fontWeight: '700', color: isInactive ? 'var(--text-muted)' : 'var(--primary-dark)' }}>
                        {hora} {hora && !hora.includes('hrs') ? 'hrs' : ''}
                      </td>
                      <td style={{ textAlign: 'center' }}>
                        <div style={{ display: 'inline-flex', justifyContent: 'center' }}>
                          <label className="checkbox-container">
                            <input
                              type="checkbox"
                              checked={Boolean(cita.llegada)}
                              disabled={isInactive}
                              onChange={() => handleToggleLlegada(cita.id_cita)}
                            />
                            <span className="checkmark"></span>
                            <span style={{ fontSize: '0.8rem', color: cita.llegada ? 'var(--success)' : 'var(--text-muted)', fontWeight: '600' }}>
                              {cita.llegada ? 'En Sala' : 'Ausente'}
                            </span>
                          </label>
                        </div>
                      </td>
                      <td style={{ textAlign: 'center', fontWeight: '600' }}>
                        {cita.llamada > 0 ? (
                          <span style={{ color: 'var(--accent-dark)', backgroundColor: 'var(--accent-light)', padding: '0.2rem 0.5rem', borderRadius: '4px', fontSize: '0.8rem' }}>
                            Llamado {cita.llamada} {cita.llamada === 1 ? 'vez' : 'veces'}
                          </span>
                        ) : (
                          <span style={{ color: 'var(--text-muted)', fontSize: '0.8rem' }}>
                            Sin llamar
                          </span>
                        )}
                      </td>
                      <td style={{ textAlign: 'right' }}>
                        <div className="action-group" style={{ justifyContent: 'flex-end' }}>
                          <button
                            onClick={() => handleLlamar(cita.id_cita)}
                            disabled={isInactive}
                            className="btn-action btn-action-secondary"
                            title="Llamar paciente por altavoz"
                          >
                            <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round">
                              <path d="M10.29 3.86L1.82 18a2 2 0 0 0 1.71 3h16.94a2 2 0 0 0 1.71-3L13.71 3.86a2 2 0 0 0-3.42 0z"></path>
                              <line x1="12" y1="9" x2="12" y2="13"></line>
                              <line x1="12" y1="17" x2="12.01" y2="17"></line>
                            </svg>
                            <span>Llamar</span>
                          </button>
                          
                          <button
                            onClick={() => handleNoSePresento(cita.id_cita)}
                            disabled={isInactive}
                            className="btn-action btn-action-danger"
                            title="Registrar inasistencia del paciente"
                          >
                            <span>No se presentó</span>
                          </button>

                          <button
                            onClick={() => handleIniciarConsulta(cita.id_cita)}
                            disabled={isInactive}
                            className="btn-action btn-action-primary"
                            title="Comenzar atención clínica"
                          >
                            <span>Iniciar consulta</span>
                          </button>
                        </div>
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

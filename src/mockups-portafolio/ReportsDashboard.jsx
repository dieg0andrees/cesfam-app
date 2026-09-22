import { useState } from 'react';

/**
 * ReportsDashboard - Vista de Reportería y Estadísticas Materno-Infantiles
 * Generación de reportes clínicos, filtros dinámicos visuales, exportación PDF/Excel y métricas asistenciales.
 */
export default function ReportsDashboard() {
  // Datos estáticos de atenciones clínicas materno-infantiles
  const initialRecords = [
    {
      id: 'REP-2026-001',
      fecha: '2026-08-30',
      hora: '09:00',
      paciente: 'María José Pinto Valenzuela',
      rut: '18.456.789-0',
      edad: 26,
      semanasGestacion: '24+3 sem',
      profesional: 'Paloma Riquelme',
      rolProfesional: 'Matrona',
      programa: 'Control Prenatal (Gestantes)',
      diagnostico: 'Embarazo fisiológico en evolución. Curva ponderal adecuada.',
      estadoAtencion: 'Atendido',
      derivacion: 'Ninguna'
    },
    {
      id: 'REP-2026-002',
      fecha: '2026-08-30',
      hora: '09:45',
      paciente: 'Carolina Paz González Morales',
      rut: '19.876.543-2',
      edad: 22,
      semanasGestacion: '12+1 sem',
      profesional: 'Paloma Riquelme',
      rolProfesional: 'Matrona',
      programa: 'Control Prenatal (Gestantes)',
      diagnostico: 'Ingreso a control prenatal. Solicitud batería 1er trimestre.',
      estadoAtencion: 'Atendido',
      derivacion: 'Laboratorio Clínico'
    },
    {
      id: 'REP-2026-003',
      fecha: '2026-08-29',
      hora: '11:15',
      paciente: 'Valeria Inés Soto Muñoz',
      rut: '17.345.678-9',
      edad: 34,
      semanasGestacion: '36+0 sem',
      profesional: 'Dr. Fernando Silva',
      rolProfesional: 'Médico',
      programa: 'Alto Riesgo Obstétrico (ARO)',
      diagnostico: 'Sospecha Síndrome Hipertensivo del Embarazo (SHE).',
      estadoAtencion: 'Derivado Hospital',
      derivacion: 'Hospital San José (Urgencia)'
    },
    {
      id: 'REP-2026-004',
      fecha: '2026-08-29',
      hora: '14:30',
      paciente: 'Constanza Andrea Rojas Tapia',
      rut: '20.123.456-7',
      edad: 21,
      semanasGestacion: 'No aplica (Puerperio)',
      profesional: 'Paloma Riquelme',
      rolProfesional: 'Matrona',
      programa: 'Control de Puerperio y Díada',
      diagnostico: 'Puerperio fisiológico 15 días. Lactancia materna exclusiva exitosa.',
      estadoAtencion: 'Atendido',
      derivacion: 'Ninguna'
    },
    {
      id: 'REP-2026-005',
      fecha: '2026-08-28',
      hora: '10:00',
      paciente: 'Francisca Elena Vidal Castro',
      rut: '16.987.654-3',
      edad: 30,
      semanasGestacion: 'No aplica',
      profesional: 'Marcela Fuentes',
      rolProfesional: 'Matrona',
      programa: 'Salud Sexual y Reproductiva (PAP/MAC)',
      diagnostico: 'Toma de Papanicolaou vigente y entrega de anticoncepción oral.',
      estadoAtencion: 'Atendido',
      derivacion: 'Laboratorio Citología'
    },
    {
      id: 'REP-2026-006',
      fecha: '2026-08-27',
      hora: '15:20',
      paciente: 'Daniela Andrea Bravo Fuentes',
      rut: '21.567.890-1',
      edad: 19,
      semanasGestacion: '28+4 sem',
      profesional: 'Marcela Fuentes',
      rolProfesional: 'Matrona',
      programa: 'Control Prenatal (Gestantes)',
      diagnostico: 'Control prenatal. Administración vacuna DTPa gestacional.',
      estadoAtencion: 'Atendido',
      derivacion: 'Vacunatorio'
    }
  ];

  // Filtros dinámicos
  const [dateRange, setDateRange] = useState('month'); // 'today', 'week', 'month', 'quarter', 'year'
  const [selectedProfessional, setSelectedProfessional] = useState('all');
  const [selectedProgram, setSelectedProgram] = useState('all');
  const [exportLoading, setExportLoading] = useState(null); // 'pdf' | 'excel' | null
  const [toastMessage, setToastMessage] = useState('');

  // Modal para ver resumen clínico
  const [selectedRecord, setSelectedRecord] = useState(null);

  const showToast = (msg) => {
    setToastMessage(msg);
    setTimeout(() => setToastMessage((c) => (c === msg ? '' : c)), 4500);
  };

  // Filtrado de atenciones
  const filteredRecords = initialRecords.filter((rec) => {
    const matchesProf =
      selectedProfessional === 'all' || rec.profesional === selectedProfessional;
    const matchesProg =
      selectedProgram === 'all' || rec.programa === selectedProgram;
    return matchesProf && matchesProg;
  });

  // Simulación de exportación a PDF
  const handleExportPDF = () => {
    setExportLoading('pdf');
    showToast('📄 Generando documento PDF oficial de atenciones materno-infantiles...');
    setTimeout(() => {
      setExportLoading(null);
      showToast('✅ Descarga completada: "Reporte_Atenciones_Materno_Infantil_CESFAM_2026.pdf"');
    }, 1400);
  };

  // Simulación de exportación a Excel (XLS)
  const handleExportExcel = () => {
    setExportLoading('excel');
    showToast('📊 Compilando planilla Excel (XLSX) con trazabilidad de registros...');
    setTimeout(() => {
      setExportLoading(null);
      showToast('✅ Descarga completada: "Matriz_Atenciones_MINSAL_Agosto_2026.xlsx"');
    }, 1400);
  };

  // Restablecer filtros
  const handleResetFilters = () => {
    setDateRange('month');
    setSelectedProfessional('all');
    setSelectedProgram('all');
    showToast('Filtros de reportería restablecidos.');
  };

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: '2rem' }}>
      {/* Toast Feedback */}
      {toastMessage && (
        <div className="alert-banner" style={{ margin: 0, animation: 'modalFadeIn 0.2s ease-out' }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: '0.6rem' }}>
            <span>{toastMessage}</span>
          </div>
          <button className="btn-alert-close" onClick={() => setToastMessage('')}>×</button>
        </div>
      )}

      {/* Header del Dashboard */}
      <div className="page-header" style={{ marginBottom: 0, alignItems: 'flex-start' }}>
        <div className="page-title-group">
          <div style={{ display: 'flex', alignItems: 'center', gap: '0.6rem' }}>
            <h1 className="page-title">Panel de Reportes y Estadísticas Clínicas</h1>
            <span
              style={{
                fontSize: '0.75rem',
                fontWeight: 700,
                color: 'var(--accent-dark)',
                backgroundColor: 'var(--accent-light)',
                padding: '0.2rem 0.6rem',
                borderRadius: 'var(--radius-full)',
                border: '1px solid rgba(236, 72, 153, 0.3)'
              }}
            >
              MATERNO-INFANTIL
            </span>
          </div>
          <span className="page-subtitle">
            Consolidado estadístico de atenciones de matronería, controles prenatales y cobertura REM-MINSAL.
          </span>
        </div>

        {/* Botones de Exportación */}
        <div style={{ display: 'flex', gap: '0.75rem', flexWrap: 'wrap' }}>
          {/* Exportar a PDF */}
          <button
            onClick={handleExportPDF}
            disabled={exportLoading !== null}
            className="btn-action"
            style={{
              padding: '0.625rem 1.1rem',
              backgroundColor: '#fee2e2',
              color: '#b91c1c',
              border: '1px solid #fecaca',
              fontWeight: 700,
              fontSize: '0.875rem',
              display: 'flex',
              alignItems: 'center',
              gap: '0.5rem',
              cursor: 'pointer',
              boxShadow: 'var(--shadow-sm)'
            }}
            title="Generar reporte imprimible en formato PDF"
          >
            <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round">
              <path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z" />
              <polyline points="14 2 14 8 20 8" />
              <line x1="16" y1="13" x2="8" y2="13" />
              <line x1="16" y1="17" x2="8" y2="17" />
              <polyline points="10 9 9 9 8 9" />
            </svg>
            <span>{exportLoading === 'pdf' ? 'Generando...' : 'Exportar a PDF'}</span>
          </button>

          {/* Exportar a Excel */}
          <button
            onClick={handleExportExcel}
            disabled={exportLoading !== null}
            className="btn-action"
            style={{
              padding: '0.625rem 1.1rem',
              backgroundColor: '#d1fae5',
              color: '#065f46',
              border: '1px solid #a7f3d0',
              fontWeight: 700,
              fontSize: '0.875rem',
              display: 'flex',
              alignItems: 'center',
              gap: '0.5rem',
              cursor: 'pointer',
              boxShadow: 'var(--shadow-sm)'
            }}
            title="Exportar datos a planilla Excel XLS"
          >
            <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round">
              <rect x="3" y="3" width="18" height="18" rx="2" ry="2" />
              <line x1="9" y1="3" x2="9" y2="21" />
              <line x1="3" y1="9" x2="21" y2="9" />
            </svg>
            <span>{exportLoading === 'excel' ? 'Exportando...' : 'Exportar a Excel (XLS)'}</span>
          </button>
        </div>
      </div>

      {/* Tarjetas de Métricas KPI Rápidas */}
      <div
        style={{
          display: 'grid',
          gridTemplateColumns: 'repeat(auto-fit, minmax(220px, 1fr))',
          gap: '1.25rem'
        }}
      >
        {/* KPI 1 */}
        <div
          style={{
            backgroundColor: '#ffffff',
            border: '1px solid var(--border)',
            borderRadius: 'var(--radius-lg)',
            padding: '1.25rem 1.5rem',
            boxShadow: 'var(--shadow-sm)',
            display: 'flex',
            alignItems: 'center',
            gap: '1rem'
          }}
        >
          <div
            style={{
              width: '3rem',
              height: '3rem',
              borderRadius: 'var(--radius-md)',
              backgroundColor: 'var(--primary-light)',
              color: 'var(--primary-dark)',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              fontSize: '1.3rem'
            }}
          >
            📋
          </div>
          <div>
            <span style={{ fontSize: '0.75rem', color: 'var(--text-muted)', fontWeight: 600, textTransform: 'uppercase', letterSpacing: '0.04em' }}>
              Total Atenciones
            </span>
            <div style={{ fontSize: '1.75rem', fontWeight: 800, color: 'var(--text-main)', lineHeight: 1.1 }}>
              142
            </div>
            <span style={{ fontSize: '0.75rem', color: '#10b981', fontWeight: 600 }}>
              ↑ +8.4% vs mes anterior
            </span>
          </div>
        </div>

        {/* KPI 2 */}
        <div
          style={{
            backgroundColor: '#ffffff',
            border: '1px solid var(--border)',
            borderRadius: 'var(--radius-lg)',
            padding: '1.25rem 1.5rem',
            boxShadow: 'var(--shadow-sm)',
            display: 'flex',
            alignItems: 'center',
            gap: '1rem'
          }}
        >
          <div
            style={{
              width: '3rem',
              height: '3rem',
              borderRadius: 'var(--radius-md)',
              backgroundColor: 'var(--accent-light)',
              color: 'var(--accent-dark)',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              fontSize: '1.3rem'
            }}
          >
            🌸
          </div>
          <div>
            <span style={{ fontSize: '0.75rem', color: 'var(--text-muted)', fontWeight: 600, textTransform: 'uppercase', letterSpacing: '0.04em' }}>
              Gestantes en Control
            </span>
            <div style={{ fontSize: '1.75rem', fontWeight: 800, color: 'var(--text-main)', lineHeight: 1.1 }}>
              68
            </div>
            <span style={{ fontSize: '0.75rem', color: 'var(--accent-dark)', fontWeight: 600 }}>
              100% Cobertura AUGE/GES
            </span>
          </div>
        </div>

        {/* KPI 3 */}
        <div
          style={{
            backgroundColor: '#ffffff',
            border: '1px solid var(--border)',
            borderRadius: 'var(--radius-lg)',
            padding: '1.25rem 1.5rem',
            boxShadow: 'var(--shadow-sm)',
            display: 'flex',
            alignItems: 'center',
            gap: '1rem'
          }}
        >
          <div
            style={{
              width: '3rem',
              height: '3rem',
              borderRadius: 'var(--radius-md)',
              backgroundColor: 'var(--success-light)',
              color: '#065f46',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              fontSize: '1.3rem'
            }}
          >
            🎯
          </div>
          <div>
            <span style={{ fontSize: '0.75rem', color: 'var(--text-muted)', fontWeight: 600, textTransform: 'uppercase', letterSpacing: '0.04em' }}>
              Tasa de Asistencia
            </span>
            <div style={{ fontSize: '1.75rem', fontWeight: 800, color: 'var(--text-main)', lineHeight: 1.1 }}>
              94.2%
            </div>
            <span style={{ fontSize: '0.75rem', color: '#10b981', fontWeight: 600 }}>
              Meta MINSAL cumplida
            </span>
          </div>
        </div>

        {/* KPI 4 */}
        <div
          style={{
            backgroundColor: '#ffffff',
            border: '1px solid var(--border)',
            borderRadius: 'var(--radius-lg)',
            padding: '1.25rem 1.5rem',
            boxShadow: 'var(--shadow-sm)',
            display: 'flex',
            alignItems: 'center',
            gap: '1rem'
          }}
        >
          <div
            style={{
              width: '3rem',
              height: '3rem',
              borderRadius: 'var(--radius-md)',
              backgroundColor: 'var(--warning-light)',
              color: '#92400e',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              fontSize: '1.3rem'
            }}
          >
            🔬
          </div>
          <div>
            <span style={{ fontSize: '0.75rem', color: 'var(--text-muted)', fontWeight: 600, textTransform: 'uppercase', letterSpacing: '0.04em' }}>
              Exámenes Solicitados
            </span>
            <div style={{ fontSize: '1.75rem', fontWeight: 800, color: 'var(--text-main)', lineHeight: 1.1 }}>
              89
            </div>
            <span style={{ fontSize: '0.75rem', color: '#92400e', fontWeight: 600 }}>
              Laboratorio & Ecografías
            </span>
          </div>
        </div>
      </div>

      {/* Sección Superior de Filtros Dinámicos Visuales */}
      <div className="search-card" style={{ margin: 0 }}>
        <div style={{ marginBottom: '1.25rem', display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
          <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="var(--primary)" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round">
            <polygon points="22 3 2 3 10 12.46 10 19 14 21 14 12.46 22 3" />
          </svg>
          <span style={{ fontSize: '0.95rem', fontWeight: 700, color: 'var(--text-main)' }}>
            Filtros Dinámicos de Reporte
          </span>
        </div>

        <div className="search-grid" style={{ gridTemplateColumns: 'repeat(3, 1fr) auto' }}>
          {/* Select: Rango de Fechas */}
          <div className="form-group">
            <label className="form-label" htmlFor="report-date-range">
              Rango Temporal
            </label>
            <select
              id="report-date-range"
              className="form-input"
              value={dateRange}
              onChange={(e) => setDateRange(e.target.value)}
              style={{ cursor: 'pointer' }}
            >
              <option value="today">Hoy (30 de Agosto de 2026)</option>
              <option value="week">Últimos 7 días</option>
              <option value="month">Este Mes (Agosto 2026)</option>
              <option value="quarter">Trimestre Actual (Q3 2026)</option>
              <option value="year">Año 2026 Completo</option>
            </select>
          </div>

          {/* Select: Profesional Asignado */}
          <div className="form-group">
            <label className="form-label" htmlFor="report-prof">
              Profesional Responsable
            </label>
            <select
              id="report-prof"
              className="form-input"
              value={selectedProfessional}
              onChange={(e) => setSelectedProfessional(e.target.value)}
              style={{ cursor: 'pointer' }}
            >
              <option value="all">Todos los profesionales ({initialRecords.length})</option>
              <option value="Paloma Riquelme">Paloma Riquelme (Matrona)</option>
              <option value="Marcela Fuentes">Marcela Fuentes (Matrona)</option>
              <option value="Dr. Fernando Silva">Dr. Fernando Silva (Médico)</option>
            </select>
          </div>

          {/* Select: Programa Materno-Infantil */}
          <div className="form-group">
            <label className="form-label" htmlFor="report-prog">
              Programa de Salud
            </label>
            <select
              id="report-prog"
              className="form-input"
              value={selectedProgram}
              onChange={(e) => setSelectedProgram(e.target.value)}
              style={{ cursor: 'pointer' }}
            >
              <option value="all">Todos los programas clínicos</option>
              <option value="Control Prenatal (Gestantes)">Control Prenatal (Gestantes)</option>
              <option value="Salud Sexual y Reproductiva (PAP/MAC)">Salud Sexual y Reproductiva (PAP/MAC)</option>
              <option value="Control de Puerperio y Díada">Control de Puerperio y Díada</option>
              <option value="Alto Riesgo Obstétrico (ARO)">Alto Riesgo Obstétrico (ARO)</option>
            </select>
          </div>

          {/* Botón Restablecer */}
          <div style={{ display: 'flex', gap: '0.5rem' }}>
            <button
              onClick={handleResetFilters}
              className="btn-search btn-search-clear"
              style={{ height: '42px', marginTop: 'auto' }}
              title="Restablecer todos los filtros"
            >
              <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round">
                <path d="M3 12a9 9 0 1 0 9-9 9.75 9.75 0 0 0-6.74 2.74L3 8" />
                <path d="M3 3v5h5" />
              </svg>
              <span>Restablecer</span>
            </button>
          </div>
        </div>
      </div>

      {/* Tabla Inferior con el Resultado Simulado de Atenciones */}
      <div className="table-card">
        <div
          style={{
            padding: '1rem 1.5rem',
            backgroundColor: '#f8fafc',
            borderBottom: '1px solid var(--border)',
            display: 'flex',
            justifyContent: 'space-between',
            alignItems: 'center'
          }}
        >
          <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
            <span style={{ fontWeight: 700, fontSize: '0.9rem', color: 'var(--text-main)' }}>
              Registro Detallado de Atenciones
            </span>
            <span
              style={{
                fontSize: '0.75rem',
                fontWeight: 700,
                color: 'var(--primary-dark)',
                backgroundColor: 'var(--primary-light)',
                padding: '0.15rem 0.5rem',
                borderRadius: 'var(--radius-full)'
              }}
            >
              {filteredRecords.length} atenciones registradas
            </span>
          </div>
          <span style={{ fontSize: '0.8rem', color: 'var(--text-muted)' }}>
            Formato oficial para remisión mensual REM Sección A
          </span>
        </div>

        <div className="table-responsive">
          <table className="clinical-table">
            <thead>
              <tr>
                <th style={{ width: '130px' }}>Fecha / Hora</th>
                <th>Paciente & RUT</th>
                <th>Edad / EG</th>
                <th>Profesional</th>
                <th>Programa / Diagnóstico</th>
                <th style={{ textAlign: 'center' }}>Estado</th>
                <th style={{ textAlign: 'center', width: '130px' }}>Acción</th>
              </tr>
            </thead>
            <tbody>
              {filteredRecords.length > 0 ? (
                filteredRecords.map((rec) => (
                  <tr key={rec.id}>
                    <td>
                      <div style={{ display: 'flex', flexDirection: 'column' }}>
                        <span style={{ fontWeight: 600, color: 'var(--text-main)', fontSize: '0.875rem' }}>
                          {rec.fecha}
                        </span>
                        <span style={{ fontSize: '0.75rem', color: 'var(--text-muted)' }}>
                          {rec.hora} hrs
                        </span>
                      </div>
                    </td>
                    <td>
                      <div style={{ display: 'flex', flexDirection: 'column' }}>
                        <strong style={{ color: 'var(--text-main)', fontSize: '0.925rem' }}>
                          {rec.paciente}
                        </strong>
                        <span style={{ fontSize: '0.78rem', color: 'var(--text-muted)', fontFamily: 'monospace' }}>
                          RUT: {rec.rut}
                        </span>
                      </div>
                    </td>
                    <td>
                      <div style={{ display: 'flex', flexDirection: 'column', fontSize: '0.85rem' }}>
                        <span>{rec.edad} años</span>
                        <span style={{ fontSize: '0.75rem', color: 'var(--accent-dark)', fontWeight: 600 }}>
                          {rec.semanasGestacion}
                        </span>
                      </div>
                    </td>
                    <td>
                      <div style={{ display: 'flex', alignItems: 'center', gap: '0.4rem' }}>
                        <span
                          style={{
                            width: '8px',
                            height: '8px',
                            borderRadius: '50%',
                            backgroundColor: rec.rolProfesional === 'Matrona' ? 'var(--accent)' : 'var(--primary)'
                          }}
                        />
                        <span style={{ fontSize: '0.875rem', fontWeight: 600, color: 'var(--text-main)' }}>
                          {rec.profesional}
                        </span>
                      </div>
                    </td>
                    <td>
                      <div style={{ display: 'flex', flexDirection: 'column', maxWidth: '320px' }}>
                        <span
                          style={{
                            fontSize: '0.75rem',
                            fontWeight: 700,
                            color: '#0284c7',
                            textTransform: 'uppercase',
                            letterSpacing: '0.025em'
                          }}
                        >
                          {rec.programa}
                        </span>
                        <span style={{ fontSize: '0.825rem', color: 'var(--text-muted)', whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>
                          {rec.diagnostico}
                        </span>
                      </div>
                    </td>
                    <td style={{ textAlign: 'center' }}>
                      <span
                        className={`badge ${
                          rec.estadoAtencion === 'Atendido'
                            ? 'badge-success'
                            : rec.estadoAtencion === 'Derivado Hospital'
                            ? 'badge-warning'
                            : 'badge-danger'
                        }`}
                      >
                        {rec.estadoAtencion}
                      </span>
                    </td>
                    <td style={{ textAlign: 'center' }}>
                      <button
                        onClick={() => setSelectedRecord(rec)}
                        className="btn-action btn-action-primary"
                        style={{ padding: '0.35rem 0.75rem', fontSize: '0.8rem' }}
                        title="Ver ficha clínica resumida"
                      >
                        Ver Detalle
                      </button>
                    </td>
                  </tr>
                ))
              ) : (
                <tr>
                  <td colSpan="7" style={{ padding: '3.5rem 1rem' }}>
                    <div className="empty-state">
                      <div className="empty-state-icon">
                        <svg width="28" height="28" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                          <line x1="18" y1="20" x2="18" y2="10" />
                          <line x1="12" y1="20" x2="12" y2="4" />
                          <line x1="6" y1="20" x2="6" y2="14" />
                        </svg>
                      </div>
                      <h3 className="empty-state-title">No hay atenciones para los filtros seleccionados</h3>
                      <p className="empty-state-desc">
                        Ajuste los criterios de profesional o programa para visualizar los registros.
                      </p>
                      <button
                        onClick={handleResetFilters}
                        className="btn-action btn-action-primary"
                        style={{ marginTop: '1rem' }}
                      >
                        Restablecer filtros
                      </button>
                    </div>
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>

        {/* Footer de Paginación */}
        <div
          style={{
            padding: '1rem 1.5rem',
            borderTop: '1px solid var(--border)',
            display: 'flex',
            justifyContent: 'space-between',
            alignItems: 'center',
            backgroundColor: '#ffffff'
          }}
        >
          <span style={{ fontSize: '0.85rem', color: 'var(--text-muted)' }}>
            Mostrando <strong>{filteredRecords.length}</strong> de <strong>{initialRecords.length}</strong> atenciones del periodo
          </span>
          <div style={{ display: 'flex', gap: '0.35rem' }}>
            <button className="btn-action btn-action-secondary" disabled style={{ padding: '0.3rem 0.6rem' }}>
              « Anterior
            </button>
            <button className="btn-action btn-action-primary" style={{ padding: '0.3rem 0.75rem', minWidth: '32px' }}>
              1
            </button>
            <button className="btn-action btn-action-secondary" disabled style={{ padding: '0.3rem 0.6rem' }}>
              Siguiente »
            </button>
          </div>
        </div>
      </div>

      {/* Modal de Detalle de Atención Clínica */}
      {selectedRecord && (
        <div className="modal-overlay" onClick={() => setSelectedRecord(null)}>
          <div
            className="modal-container"
            style={{ width: '620px' }}
            onClick={(e) => e.stopPropagation()}
          >
            <div className="modal-header">
              <div style={{ display: 'flex', alignItems: 'center', gap: '0.6rem' }}>
                <div
                  style={{
                    width: '2rem',
                    height: '2rem',
                    borderRadius: 'var(--radius-sm)',
                    backgroundColor: 'var(--accent-light)',
                    color: 'var(--accent-dark)',
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                    fontWeight: 700
                  }}
                >
                  ♀
                </div>
                <div>
                  <h3 className="modal-title">Detalle de Atención Clínica</h3>
                  <span style={{ fontSize: '0.75rem', color: 'var(--text-muted)' }}>
                    Registro #{selectedRecord.id}
                  </span>
                </div>
              </div>
              <button className="btn-modal-close" onClick={() => setSelectedRecord(null)}>
                ×
              </button>
            </div>

            <div className="modal-body" style={{ display: 'flex', flexDirection: 'column', gap: '1.25rem' }}>
              <div
                style={{
                  backgroundColor: '#f8fafc',
                  border: '1px solid var(--border)',
                  borderRadius: 'var(--radius-md)',
                  padding: '1rem 1.25rem',
                  display: 'grid',
                  gridTemplateColumns: 'repeat(2, 1fr)',
                  gap: '0.75rem'
                }}
              >
                <div>
                  <span style={{ fontSize: '0.75rem', color: 'var(--text-muted)', fontWeight: 600 }}>PACIENTE:</span>
                  <div style={{ fontWeight: 700, color: 'var(--text-main)' }}>{selectedRecord.paciente}</div>
                  <span style={{ fontSize: '0.8rem', color: 'var(--text-muted)' }}>RUT: {selectedRecord.rut}</span>
                </div>
                <div>
                  <span style={{ fontSize: '0.75rem', color: 'var(--text-muted)', fontWeight: 600 }}>EDAD Y GESTACIÓN:</span>
                  <div style={{ fontWeight: 700, color: 'var(--accent-dark)' }}>{selectedRecord.semanasGestacion}</div>
                  <span style={{ fontSize: '0.8rem', color: 'var(--text-muted)' }}>{selectedRecord.edad} años</span>
                </div>
              </div>

              <div className="form-group">
                <label className="form-label">Programa Clínico</label>
                <input
                  type="text"
                  className="form-input"
                  value={selectedRecord.programa}
                  disabled
                  style={{ backgroundColor: '#f1f5f9' }}
                />
              </div>

              <div className="form-group">
                <label className="form-label">Diagnóstico e Impresión Clínica</label>
                <textarea
                  className="form-input"
                  rows="3"
                  value={selectedRecord.diagnostico}
                  disabled
                  style={{ backgroundColor: '#f1f5f9', resize: 'none' }}
                />
              </div>

              <div className="grid-2">
                <div className="form-group">
                  <label className="form-label">Profesional Tratante</label>
                  <input
                    type="text"
                    className="form-input"
                    value={`${selectedRecord.profesional} (${selectedRecord.rolProfesional})`}
                    disabled
                    style={{ backgroundColor: '#f1f5f9' }}
                  />
                </div>
                <div className="form-group">
                  <label className="form-label">Derivación / Interconsulta</label>
                  <input
                    type="text"
                    className="form-input"
                    value={selectedRecord.derivacion}
                    disabled
                    style={{ backgroundColor: '#f1f5f9' }}
                  />
                </div>
              </div>
            </div>

            <div className="modal-footer">
              <button
                type="button"
                className="btn-action btn-action-primary"
                onClick={() => setSelectedRecord(null)}
              >
                Cerrar Ficha
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

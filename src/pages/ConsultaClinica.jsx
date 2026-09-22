import { useState, useEffect } from 'react';
import { useParams, useNavigate, Link } from 'react-router-dom';
import { initialPatients } from '../data/mockPatients';
import { apiClient } from '../api/axiosConfig';

const PLANTILLAS_ANAMNESIS = {
  ingreso_maternal: "Gestante acude a control.\n- Antecedentes Mórbidos: \n- Antecedentes Quirúrgicos: \n- Hábitos: \n- Alergias: \n- Fármacos: ",
  control_ginecologico: "Paciente acude a control ginecológico.\n- FUR: \n- MAC actual: \n- PAP: \n- Mamografía: "
};

export default function ConsultaClinica() {

  const { idPaciente } = useParams();
  const navigate = useNavigate();

  // State for API POST Submission
  const [estadoEnvio, setEstadoEnvio] = useState('idle');

  // Patient Info Loading
  const [patient] = useState(() => {
    const stored = localStorage.getItem('cesfam_patients');
    const list = stored ? JSON.parse(stored) : initialPatients;
    const found = list.find(p => p.id === idPaciente);

    if (found) {
      return {
        ...found,
        prevision: found.prevision || 'FONASA B'
      };
    }
    return {
      id: idPaciente,
      rut: '19.456.789-k',
      nombre: 'Paciente de Simulación',
      edad: 28,
      prevision: 'FONASA B',
      motivo: 'Control Prenatal'
    };
  });

  // Chronometer / Timer
  const [seconds, setSeconds] = useState(0);

  // Tabs Management
  const [activeTab, setActiveTab] = useState('anamnesis');

  // Form Fields State
  const [motivoConsulta, setMotivoConsulta] = useState(() => {
    const stored = localStorage.getItem('cesfam_patients');
    const list = stored ? JSON.parse(stored) : initialPatients;
    const found = list.find(p => p.id === idPaciente);
    return found ? (found.motivo || '') : 'Control Prenatal';
  });
  const [anamnesisActual, setAnamnesisActual] = useState('');


  // Signos Vitales & Antropometría
  const [sistolica, setSistolica] = useState('');
  const [diastolica, setDiastolica] = useState('');
  const [peso, setPeso] = useState('');
  const [talla, setTalla] = useState('');
  const [frecuenciaCardiaca, setFrecuenciaCardiaca] = useState('');

  // Evaluación Obstétrica
  const [alturaUterina, setAlturaUterina] = useState('');
  const [focoFetal, setFocoFetal] = useState('No aplica');
  const [movimientosFetales, setMovimientosFetales] = useState('No aplica');
  const [examenMamas, setExamenMamas] = useState('No realizado');
  const [evaluacionFisica, setEvaluacionFisica] = useState('');

  // Diagnóstico & Plan
  const [diagnostico, setDiagnostico] = useState('');
  const [planTratamiento, setPlanTratamiento] = useState('');
  const [recetaMedica, setRecetaMedica] = useState('');
  const [ordenesExamen, setOrdenesExamen] = useState('');
  const [derivaciones, setDerivaciones] = useState('');

  // Modal de Impresión
  const [mostrarModalImpresion, setMostrarModalImpresion] = useState(false);


  // Lab Exams Modal
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [selectedExams, setSelectedExams] = useState({
    hemograma: false,
    vdrl: false,
    vih: false,
    urocultivo: false,
    glicemia: false,
    ptgo: false,
    coombs: false
  });
  const [requestedExamsSummary, setRequestedExamsSummary] = useState('');

  // Toast Alerts
  const [toastMessage, setToastMessage] = useState('');

  // Stopwatch timer interval
  useEffect(() => {
    const interval = setInterval(() => {
      setSeconds(s => s + 1);
    }, 1000);
    return () => clearInterval(interval);
  }, []);

  const formatTimer = (sec) => {
    const mins = Math.floor(sec / 60);
    const secs = sec % 60;
    return `${mins.toString().padStart(2, '0')}:${secs.toString().padStart(2, '0')}`;
  };

  // BMI (IMC) Calculation
  const calculateIMC = () => {
    const p = parseFloat(peso);
    const t = parseFloat(talla) / 100; // cm to m
    if (p > 0 && t > 0) {
      const imc = p / (t * t);
      return imc.toFixed(1);
    }
    return null;
  };

  const getIMCClassification = (imcVal) => {
    if (!imcVal) return null;
    const val = parseFloat(imcVal);
    if (val < 18.5) return { text: 'Bajo Peso', class: 'badge-warning' };
    if (val >= 18.5 && val < 25.0) return { text: 'Peso Normal', class: 'badge-success' };
    if (val >= 25.0 && val < 30.0) return { text: 'Sobrepeso', class: 'badge-warning' };
    return { text: 'Obesidad', class: 'badge-danger' };
  };

  const imc = calculateIMC();
  const imcClass = getIMCClassification(imc);

  // Toast display trigger
  const triggerToast = (message) => {
    setToastMessage(message);
    setTimeout(() => {
      setToastMessage((curr) => curr === message ? '' : curr);
    }, 5000);
  };

  // Action: Guardar Borrador
  const handleSaveBorrador = () => {
    triggerToast('💾 Borrador guardado localmente a las ' + new Date().toLocaleTimeString('es-CL'));
  };

  // Action: Guardar Atención Clínica vía API POST /atenciones/
  const guardarAtencionClinica = async (e) => {
    if (e) e.preventDefault();

    if (!diagnostico.trim()) {
      alert('Por favor, ingrese un Diagnóstico o evolución antes de finalizar la atención.');
      setActiveTab('plan');
      return;
    }

    setEstadoEnvio('cargando');

    const payload = {
      id_cita: parseInt(idPaciente, 10) || 1,
      motivo_consulta: motivoConsulta || 'Consulta médica',
      anamnesis_actual: anamnesisActual || 'Sin anamnesis detallada',
      diagnostico_principal: diagnostico,
      receta_medica: recetaMedica || null,
      ordenes_examen: ordenesExamen || null,
      derivaciones: derivaciones || null
    };

    try {
      await apiClient.post('/atenciones/', payload);
      setEstadoEnvio('exito');

      // Actualizar localStorage para sincronización local
      const stored = localStorage.getItem('cesfam_patients');
      const list = stored ? JSON.parse(stored) : initialPatients;
      const updated = list.map(p => {
        if (p.id === idPaciente) {
          return { ...p, estado: 'Atendido', llegada: true };
        }
        return p;
      });
      localStorage.setItem('cesfam_patients', JSON.stringify(updated));

      // Mostrar modal de confirmación de impresión
      setMostrarModalImpresion(true);
    } catch (err) {

      console.error('Error al enviar la atención clínica a la API:', err);
      setEstadoEnvio('error');
    }
  };

  // Modal: Confirm Exams
  const handleConfirmExams = () => {
    const list = [];
    if (selectedExams.hemograma) list.push('Hemograma');
    if (selectedExams.vdrl) list.push('VDRL / RPR');
    if (selectedExams.vih) list.push('Tamizaje VIH');
    if (selectedExams.urocultivo) list.push('Urocultivo');
    if (selectedExams.glicemia) list.push('Glicemia en ayunas');
    if (selectedExams.ptgo) list.push('PTGO');
    if (selectedExams.coombs) list.push('Grupo/Coombs');

    if (list.length === 0) {
      setRequestedExamsSummary('');
    } else {
      setRequestedExamsSummary(`Solicitados: ${list.join(', ')}.`);
      triggerToast(`📋 Solicitud de laboratorios cargada: ${list.length} examen(es)`);
    }
    setIsModalOpen(false);
  };

  const handleSelectAllExams = () => {
    const allSelected = Object.values(selectedExams).every(val => val === true);
    setSelectedExams({
      hemograma: !allSelected,
      vdrl: !allSelected,
      vih: !allSelected,
      urocultivo: !allSelected,
      glicemia: !allSelected,
      ptgo: !allSelected,
      coombs: !allSelected
    });
  };

  if (!patient) {
    return <div style={{ padding: '2rem', textAlign: 'center' }}>Cargando datos del paciente...</div>;
  }

  return (
    <div className="consulta-container" style={{ position: 'relative' }}>
      {/* Sticky Patient Summary Header */}
      <div className="consultation-sticky-header">
        <div className="patient-brief">
          <div className="patient-brief-item">
            <strong>Paciente:</strong>
            <span style={{ fontWeight: '700', fontSize: '1rem', color: 'var(--primary-dark)' }}>{patient.nombre}</span>
          </div>
          <div className="patient-brief-item">
            <strong>RUT:</strong> {patient.rut}
          </div>
          <div className="patient-brief-item">
            <strong>Edad:</strong> {patient.edad} años
          </div>
          <div className="patient-brief-item">
            <strong>Previsión:</strong> 
            <span className="badge badge-success" style={{ fontSize: '0.7rem', verticalAlign: 'middle', marginLeft: '0.25rem' }}>{patient.prevision}</span>
          </div>
        </div>

        <div className="consultation-timer" title="Tiempo transcurrido en consulta">
          <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round">
            <circle cx="12" cy="12" r="10"></circle>
            <polyline points="12 6 12 12 16 14"></polyline>
          </svg>
          <span>{formatTimer(seconds)}</span>
        </div>
      </div>

      {/* Dynamic Portal Toast Notifications */}
      {toastMessage && (
        <div className="alert-banner" style={{ backgroundColor: 'var(--primary-light)', border: '1px solid rgba(14,165,233,0.3)', color: 'var(--primary-dark)' }}>
          <span>{toastMessage}</span>
          <button className="btn-alert-close" onClick={() => setToastMessage('')}>&times;</button>
        </div>
      )}

      {/* Main Tabs Navigation */}
      <div className="tabs-navigation">
        <button 
          onClick={() => setActiveTab('anamnesis')} 
          className={`tab-btn ${activeTab === 'anamnesis' ? 'active' : ''}`}
        >
          1. Motivo y Anamnesis
        </button>
        <button 
          onClick={() => setActiveTab('signos')} 
          className={`tab-btn ${activeTab === 'signos' ? 'active' : ''}`}
        >
          2. Signos Vitales y Biometría
        </button>
        <button 
          onClick={() => setActiveTab('evaluacion')} 
          className={`tab-btn ${activeTab === 'evaluacion' ? 'active' : ''}`}
        >
          3. Examen Físico Obstétrico
        </button>
        <button 
          onClick={() => setActiveTab('plan')} 
          className={`tab-btn ${activeTab === 'plan' ? 'active' : ''}`}
        >
          4. Diagnóstico y Planificación
        </button>
      </div>

      {/* Tab Contents */}
      <div className="consultation-card">
        {activeTab === 'anamnesis' && (
          <div className="tab-pane">
            <h2 className="card-title" style={{ marginBottom: '1.5rem', fontSize: '1.25rem' }}>Anamnesis e Ingreso de Datos</h2>
            <div style={{ display: 'flex', flexDirection: 'column', gap: '1.25rem' }}>
              <div className="form-group">
                <label className="form-label" htmlFor="motivo">Motivo de Consulta</label>
                <textarea 
                  id="motivo"
                  className="form-input" 
                  rows="3" 
                  placeholder="Describa el motivo de la consulta de la paciente..."
                  value={motivoConsulta}
                  onChange={(e) => setMotivoConsulta(e.target.value)}
                />
              </div>

              <div className="form-group" style={{ width: '100%' }}>
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '0.5rem', flexWrap: 'wrap', gap: '0.5rem' }}>
                  <label className="form-label" htmlFor="anamnesis-actual" style={{ margin: 0 }}>Anamnesis e Historial Clínico</label>
                  <select 
                    className="form-input" 
                    style={{ width: 'auto', padding: '0.35rem 0.75rem', fontSize: '0.85rem' }}
                    defaultValue=""
                    onChange={(e) => {
                      const val = e.target.value;
                      if (val && PLANTILLAS_ANAMNESIS[val]) {
                        setAnamnesisActual(PLANTILLAS_ANAMNESIS[val]);
                      }
                    }}
                  >
                    <option value="">Seleccionar plantilla rápida...</option>
                    <option value="ingreso_maternal">Ingreso Maternal / Control Prenatal</option>
                    <option value="control_ginecologico">Control Ginecológico</option>
                  </select>
                </div>
                <textarea 
                  id="anamnesis-actual"
                  className="form-input" 
                  rows="10" 
                  style={{ width: '100%' }}
                  placeholder="Sintomatología actual, antecedentes clínicos, evolución, fecha última regla (FUR), controles anteriores, etc..."
                  value={anamnesisActual}
                  onChange={(e) => setAnamnesisActual(e.target.value)}
                />
              </div>

            </div>
          </div>
        )}

        {activeTab === 'signos' && (
          <div className="tab-pane">
            <h2 className="card-title" style={{ marginBottom: '1.5rem', fontSize: '1.25rem' }}>Signos Vitales y Parámetros Antropométricos</h2>
            <div style={{ display: 'flex', flexDirection: 'column', gap: '2rem' }}>
              
              <div className="grid-3">
                <div className="form-group">
                  <label className="form-label" htmlFor="presion-sis">PA Sistólica (mmHg)</label>
                  <input 
                    id="presion-sis"
                    type="number" 
                    className="form-input" 
                    placeholder="Ej: 120"
                    value={sistolica}
                    onChange={(e) => setSistolica(e.target.value)}
                  />
                </div>
                <div className="form-group">
                  <label className="form-label" htmlFor="presion-dias">PA Diastólica (mmHg)</label>
                  <input 
                    id="presion-dias"
                    type="number" 
                    className="form-input" 
                    placeholder="Ej: 80"
                    value={diastolica}
                    onChange={(e) => setDiastolica(e.target.value)}
                  />
                </div>
                <div className="form-group">
                  <label className="form-label" htmlFor="frec-card">Frecuencia Cardíaca (lpm)</label>
                  <input 
                    id="frec-card"
                    type="number" 
                    className="form-input" 
                    placeholder="Ej: 72"
                    value={frecuenciaCardiaca}
                    onChange={(e) => setFrecuenciaCardiaca(e.target.value)}
                  />
                </div>
              </div>

              <div className="grid-3">
                <div className="form-group">
                  <label className="form-label" htmlFor="peso">Peso Actual (kg)</label>
                  <input 
                    id="peso"
                    type="number" 
                    step="0.1" 
                    className="form-input" 
                    placeholder="Ej: 64.5"
                    value={peso}
                    onChange={(e) => setPeso(e.target.value)}
                  />
                </div>
                <div className="form-group">
                  <label className="form-label" htmlFor="talla">Talla / Estatura (cm)</label>
                  <input 
                    id="talla"
                    type="number" 
                    className="form-input" 
                    placeholder="Ej: 160"
                    value={talla}
                    onChange={(e) => setTalla(e.target.value)}
                  />
                </div>

                <div className="form-group" style={{ justifyContent: 'flex-end' }}>
                  {imc ? (
                    <div className="bmi-display">
                      <div className="bmi-value-group">
                        <span className="bmi-lbl">Índice Masa Corporal</span>
                        <span className="bmi-val">{imc} kg/m²</span>
                      </div>
                      <span className={`badge ${imcClass?.class}`}>{imcClass?.text}</span>
                    </div>
                  ) : (
                    <div className="bmi-display" style={{ borderStyle: 'dashed', justifyContent: 'center', height: '100%' }}>
                      <span style={{ fontSize: '0.8rem', color: 'var(--text-muted)' }}>Ingrese Peso y Talla para calcular IMC</span>
                    </div>
                  )}
                </div>
              </div>

            </div>
          </div>
        )}

        {activeTab === 'evaluacion' && (
          <div className="tab-pane">
            <h2 className="card-title" style={{ marginBottom: '1.5rem', fontSize: '1.25rem' }}>Evaluación y Examen Físico Especializado</h2>
            <div style={{ display: 'flex', flexDirection: 'column', gap: '1.5rem' }}>
              
              <div className="grid-2">
                <div className="form-group">
                  <label className="form-label" htmlFor="altura-uterina">Altura Uterina (cm)</label>
                  <input 
                    id="altura-uterina"
                    type="number" 
                    className="form-input" 
                    placeholder="Ingrese medida si aplica..."
                    value={alturaUterina}
                    onChange={(e) => setAlturaUterina(e.target.value)}
                  />
                </div>

                <div className="form-group">
                  <label className="form-label" htmlFor="examen-mamas">Examen de Mamas</label>
                  <select 
                    id="examen-mamas"
                    className="form-input"
                    value={examenMamas}
                    onChange={(e) => setExamenMamas(e.target.value)}
                  >
                    <option value="Normal">Normal</option>
                    <option value="Alterado">Alterado (Con hallazgos)</option>
                    <option value="No realizado">No realizado</option>
                  </select>
                </div>
              </div>

              <div className="grid-2">
                <div className="form-group">
                  <label className="form-label" htmlFor="foco-fetal">Foco Cardiofetal</label>
                  <select 
                    id="foco-fetal"
                    className="form-input"
                    value={focoFetal}
                    onChange={(e) => setFocoFetal(e.target.value)}
                  >
                    <option value="No aplica">No aplica (Primer trimestre / No gestante)</option>
                    <option value="Presente (Rítmico)">Presente (Rítmico / Normal)</option>
                    <option value="Ausente">Ausente (Requiere derivación urgente)</option>
                    <option value="No detectable">No detectable instrumentalmente</option>
                  </select>
                </div>

                <div className="form-group">
                  <label className="form-label" htmlFor="mov-fetales">Movimientos Fetales</label>
                  <select 
                    id="mov-fetales"
                    className="form-input"
                    value={movimientosFetales}
                    onChange={(e) => setMovimientosFetales(e.target.value)}
                  >
                    <option value="No aplica">No aplica</option>
                    <option value="Normales (Presentes)">Normales (Presentes)</option>
                    <option value="Disminuidos">Disminuidos</option>
                    <option value="Ausentes">Ausentes</option>
                  </select>
                </div>
              </div>

              <div className="form-group">
                <label className="form-label" htmlFor="eval-fisica">Observaciones del Examen Físico y Palpación</label>
                <textarea 
                  id="eval-fisica"
                  className="form-input" 
                  rows="3" 
                  placeholder="Detalles sobre especuloscopía, tacto vaginal, inspección ginecológica general o examen físico..."
                  value={evaluacionFisica}
                  onChange={(e) => setEvaluacionFisica(e.target.value)}
                />
              </div>

            </div>
          </div>
        )}

        {activeTab === 'plan' && (
          <div className="tab-pane">
            <h2 className="card-title" style={{ marginBottom: '1.5rem', fontSize: '1.25rem' }}>Evolución Diagnóstica, Indicaciones y Exámenes</h2>
            <div style={{ display: 'flex', flexDirection: 'column', gap: '1.5rem' }}>
              
              <div className="form-group">
                <label className="form-label" htmlFor="diag">Diagnóstico Clínico / Hipótesis Diagnóstica (Requerido)</label>
                <textarea 
                  id="diag"
                  className="form-input" 
                  rows="3" 
                  placeholder="Describa el diagnóstico principal de la paciente o código CIE-10 (Ej: Embarazo de 12 semanas + HTA controlada)..."
                  value={diagnostico}
                  onChange={(e) => setDiagnostico(e.target.value)}
                  required
                />
              </div>

              <div className="form-group">
                <label className="form-label" htmlFor="plan-tto">Indicaciones de Tratamiento y Seguimiento</label>
                <textarea 
                  id="plan-tto"
                  className="form-input" 
                  rows="4" 
                  placeholder="Indicar recetas de fármacos (Ácido Fólico, Fierro), citación a próximo control clínico y recomendaciones higiénico-dietéticas..."
                  value={planTratamiento}
                  onChange={(e) => setPlanTratamiento(e.target.value)}
                />
              </div>

              <div className="form-group">
                <label className="form-label" htmlFor="receta-medica">Receta Médica</label>
                <textarea 
                  id="receta-medica"
                  className="form-input" 
                  rows="3" 
                  placeholder="Detalle de medicamentos prescritos, posología y frecuencia de administración..."
                  value={recetaMedica}
                  onChange={(e) => setRecetaMedica(e.target.value)}
                />
              </div>

              <div className="form-group">
                <label className="form-label" htmlFor="ordenes-examen">Órdenes de Exámenes</label>
                <textarea 
                  id="ordenes-examen"
                  className="form-input" 
                  rows="3" 
                  placeholder="Instrucciones u órdenes específicas para exámenes adicionales o ecografías..."
                  value={ordenesExamen}
                  onChange={(e) => setOrdenesExamen(e.target.value)}
                />
              </div>

              <div className="form-group">
                <label className="form-label" htmlFor="derivaciones">Derivaciones</label>
                <textarea 
                  id="derivaciones"
                  className="form-input" 
                  rows="3" 
                  placeholder="Indique interconsultas, derivaciones a especialidad médica o centro secundario..."
                  value={derivaciones}
                  onChange={(e) => setDerivaciones(e.target.value)}
                />
              </div>


              <div className="form-group" style={{ backgroundColor: '#f8fafc', padding: '1.25rem', borderRadius: 'var(--radius-md)', border: '1px solid var(--border)' }}>
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '1rem' }}>
                  <div>
                    <h3 style={{ fontSize: '0.95rem', fontWeight: '700', marginBottom: '0.2rem' }}>Exámenes de Laboratorio Médicos</h3>
                    <p style={{ fontSize: '0.8rem', color: 'var(--text-muted)' }}>
                      {requestedExamsSummary || 'No se han seleccionado exámenes de laboratorio para esta consulta.'}
                    </p>
                  </div>
                  <button 
                    type="button" 
                    className="btn-search btn-search-primary" 
                    onClick={() => setIsModalOpen(true)}
                    style={{ fontSize: '0.825rem', padding: '0.5rem 1rem' }}
                  >
                    <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round">
                      <path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z"></path>
                      <polyline points="14 2 14 8 20 8"></polyline>
                      <line x1="16" y1="13" x2="8" y2="13"></line>
                      <line x1="16" y1="17" x2="8" y2="17"></line>
                    </svg>
                    <span>Solicitar Exámenes</span>
                  </button>
                </div>
              </div>

            </div>
          </div>
        )}

        {/* Buttons Actions Footer */}
        <div className="form-actions-footer" style={{ flexDirection: 'column', alignItems: 'flex-end', gap: '0.5rem' }}>
          <div style={{ display: 'flex', gap: '0.75rem', alignItems: 'center' }}>
            <Link to="/citados" className="btn-back" style={{ margin: 0 }}>
              Cancelar
            </Link>
            <button 
              type="button" 
              onClick={handleSaveBorrador} 
              className="btn-action btn-action-secondary"
              style={{ fontSize: '0.875rem', padding: '0.5rem 1.25rem' }}
            >
              Guardar Borrador
            </button>
            <button 
              type="button" 
              onClick={guardarAtencionClinica} 
              disabled={estadoEnvio === 'cargando'}
              className="btn-action btn-action-primary"
              style={{ 
                fontSize: '0.875rem', 
                padding: '0.5rem 1.5rem', 
                backgroundColor: 'var(--success)', 
                borderColor: 'var(--success)',
                opacity: estadoEnvio === 'cargando' ? 0.7 : 1,
                cursor: estadoEnvio === 'cargando' ? 'not-allowed' : 'pointer'
              }}
            >
              {estadoEnvio === 'cargando' ? 'Guardando...' : 'Finalizar Atención'}
            </button>
          </div>

          {estadoEnvio === 'exito' && (
            <div style={{ fontSize: '0.85rem', color: '#16a34a', fontWeight: '600', marginTop: '0.25rem' }}>
              ✓ Atención clínica registrada exitosamente. Redirigiendo...
            </div>
          )}

          {estadoEnvio === 'error' && (
            <div style={{ fontSize: '0.85rem', color: '#dc2626', fontWeight: '600', marginTop: '0.25rem' }}>
              ✕ Error al guardar la atención médica en el servidor. Intente nuevamente.
            </div>
          )}
        </div>
      </div>

      {/* Simulated Lab Exams Modal */}
      {isModalOpen && (
        <div className="modal-overlay" onClick={() => setIsModalOpen(false)}>
          <div className="modal-container" onClick={(e) => e.stopPropagation()}>
            <div className="modal-header">
              <h3 className="modal-title">Solicitud de Exámenes de Laboratorio Obstétrico</h3>
              <button className="btn-modal-close" onClick={() => setIsModalOpen(false)}>&times;</button>
            </div>
            <div className="modal-body">
              <div className="lab-exam-grid">
                <label className="lab-exam-item">
                  <input 
                    type="checkbox" 
                    checked={selectedExams.hemograma}
                    onChange={() => setSelectedExams({ ...selectedExams, hemograma: !selectedExams.hemograma })}
                  />
                  <div>
                    <strong style={{ display: 'block', fontSize: '0.9rem' }}>Hemograma Completo</strong>
                    <span style={{ fontSize: '0.75rem', color: 'var(--text-muted)' }}>Control de anemia e infecciones hematológicas</span>
                  </div>
                </label>
                
                <label className="lab-exam-item">
                  <input 
                    type="checkbox" 
                    checked={selectedExams.vdrl}
                    onChange={() => setSelectedExams({ ...selectedExams, vdrl: !selectedExams.vdrl })}
                  />
                  <div>
                    <strong style={{ display: 'block', fontSize: '0.9rem' }}>VDRL / RPR (Sífilis)</strong>
                    <span style={{ fontSize: '0.75rem', color: 'var(--text-muted)' }}>Descarte de sífilis congénita prenatal</span>
                  </div>
                </label>

                <label className="lab-exam-item">
                  <input 
                    type="checkbox" 
                    checked={selectedExams.vih}
                    onChange={() => setSelectedExams({ ...selectedExams, vih: !selectedExams.vih })}
                  />
                  <div>
                    <strong style={{ display: 'block', fontSize: '0.9rem' }}>Tamizaje de VIH (ELISA)</strong>
                    <span style={{ fontSize: '0.75rem', color: 'var(--text-muted)' }}>Obligatorio por ley en el primer control</span>
                  </div>
                </label>

                <label className="lab-exam-item">
                  <input 
                    type="checkbox" 
                    checked={selectedExams.urocultivo}
                    onChange={() => setSelectedExams({ ...selectedExams, urocultivo: !selectedExams.urocultivo })}
                  />
                  <div>
                    <strong style={{ display: 'block', fontSize: '0.9rem' }}>Urocultivo + Orina Completa</strong>
                    <span style={{ fontSize: '0.75rem', color: 'var(--text-muted)' }}>Detección de bacteriuria asintomática prenatal</span>
                  </div>
                </label>

                <label className="lab-exam-item">
                  <input 
                    type="checkbox" 
                    checked={selectedExams.glicemia}
                    onChange={() => setSelectedExams({ ...selectedExams, glicemia: !selectedExams.glicemia })}
                  />
                  <div>
                    <strong style={{ display: 'block', fontSize: '0.9rem' }}>Glicemia en Ayunas</strong>
                    <span style={{ fontSize: '0.75rem', color: 'var(--text-muted)' }}>Control metabólico inicial</span>
                  </div>
                </label>

                <label className="lab-exam-item">
                  <input 
                    type="checkbox" 
                    checked={selectedExams.ptgo}
                    onChange={() => setSelectedExams({ ...selectedExams, ptgo: !selectedExams.ptgo })}
                  />
                  <div>
                    <strong style={{ display: 'block', fontSize: '0.9rem' }}>PTGO (Test Tolerancia Glucosa)</strong>
                    <span style={{ fontSize: '0.75rem', color: 'var(--text-muted)' }}>Tamizaje de diabetes gestacional (24-28 semanas)</span>
                  </div>
                </label>

                <label className="lab-exam-item">
                  <input 
                    type="checkbox" 
                    checked={selectedExams.coombs}
                    onChange={() => setSelectedExams({ ...selectedExams, coombs: !selectedExams.coombs })}
                  />
                  <div>
                    <strong style={{ display: 'block', fontSize: '0.9rem' }}>Grupo Sanguíneo Rh y Test de Coombs</strong>
                    <span style={{ fontSize: '0.75rem', color: 'var(--text-muted)' }}>Evaluación de incompatibilidad de grupo</span>
                  </div>
                </label>
              </div>
            </div>
            <div className="modal-footer">
              <button 
                type="button" 
                onClick={handleSelectAllExams}
                className="btn-search btn-search-clear"
                style={{ fontSize: '0.85rem' }}
              >
                Seleccionar Todos
              </button>
              <button 
                type="button" 
                onClick={() => setIsModalOpen(false)}
                className="btn-back"
                style={{ margin: 0, fontSize: '0.85rem' }}
              >
                Cancelar
              </button>
              <button 
                type="button" 
                onClick={handleConfirmExams}
                className="btn-search btn-search-primary"
                style={{ fontSize: '0.85rem' }}
              >
                Confirmar Solicitudes
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Modal de Confirmación de Impresión */}
      {mostrarModalImpresion && (

        <div className="modal-overlay">
          <div className="modal-container" style={{ maxWidth: '480px', textAlign: 'center' }}>
            <div className="modal-header" style={{ justifyContent: 'center' }}>
              <h3 className="modal-title" style={{ fontSize: '1.2rem', color: 'var(--primary-dark)' }}>
                Atención Finalizada
              </h3>
            </div>
            <div className="modal-body" style={{ padding: '1.5rem 1rem' }}>
              <p style={{ fontSize: '0.95rem', color: 'var(--text-main)', margin: 0, lineHeight: '1.5' }}>
                ¿Desea imprimir los documentos generados (Receta, Órdenes, Derivaciones)?
              </p>
            </div>
            <div className="modal-footer" style={{ justifyContent: 'center', gap: '0.75rem' }}>
              <button 
                type="button" 
                className="btn-back"
                style={{ margin: 0, fontSize: '0.85rem', padding: '0.5rem 1.25rem' }}
                onClick={() => navigate('/citados')}
              >
                No, Volver
              </button>
              <button 
                type="button" 
                className="btn-action btn-action-primary"
                style={{ fontSize: '0.85rem', padding: '0.5rem 1.25rem' }}
                onClick={() => {
                  window.print();
                  navigate('/citados');
                }}
              >
                Sí, Imprimir
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}


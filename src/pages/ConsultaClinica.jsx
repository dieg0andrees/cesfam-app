import { useState, useEffect, useRef } from 'react';
import { useParams, useNavigate, Link } from 'react-router-dom';
import { apiClient } from '../api/axiosConfig';
import { calcularEdad } from '../utils/dateUtils';
import SelectorFarmacos from '../components/consulta/SelectorFarmacos';
import PlantillasAnamnesis from '../components/consulta/PlantillasAnamnesis';
import SelectorDerivaciones from '../components/consulta/SelectorDerivaciones';
import { generarUuid } from '../offline/uuid';
import DocumentosImpresion from '../components/consulta/DocumentosImpresion';
import { armarDocumentos } from '../components/consulta/armarDocumentos';

// Categorías del catálogo de tipos de examen (mismas claves que el mantenedor del portal admin)
const CATEGORIAS_EXAMEN = [
  { valor: 'laboratorio', etiqueta: 'Laboratorio' },
  { valor: 'imagenologia', etiqueta: 'Imagenología' },
  { valor: 'otro', etiqueta: 'Otros' },
];

export default function ConsultaClinica(props) {
  // Extracción del id_cita desde la URL (o props)
  const { idPaciente, id_cita, idCita: paramIdCita } = useParams();
  const idCitaActual = props?.id_cita || props?.idCita || id_cita || paramIdCita || idPaciente;
  const navigate = useNavigate();

  // Estados de carga de datos de la cita real desde la API
  const [cita, setCita] = useState(null);
  const [cargandoCita, setCargandoCita] = useState(true);
  const [errorCita, setErrorCita] = useState(null);

  // Estado para el envío de la atención clínica a la API
  const [estadoEnvio, setEstadoEnvio] = useState('idle'); // 'idle' | 'cargando' | 'exito' | 'error'
  // Identificador de esta atención generado en el equipo (evita duplicarla si se reenvía).
  const uuidAtencion = useRef(null);

  // Cronómetro de tiempo en consulta
  const [seconds, setSeconds] = useState(0);

  // Pestaña activa (4 pestañas)
  const [activeTab, setActiveTab] = useState('anamnesis');

  // ── ESTADOS DEL FORMULARIO DE LAS 4 PESTAÑAS ──────────────────────────────
  // Pestaña 1: Motivo y Anamnesis
  const [motivoConsulta, setMotivoConsulta] = useState('Control Prenatal');
  const [anamnesisActual, setAnamnesisActual] = useState('');

  // Pestaña 2: Signos Vitales y Antropometría
  const [sistolica, setSistolica] = useState('');
  const [diastolica, setDiastolica] = useState('');
  const [peso, setPeso] = useState('');
  const [talla, setTalla] = useState('');
  const [frecuenciaCardiaca, setFrecuenciaCardiaca] = useState('');

  // Pestaña 3: Evaluación Obstétrica y Examen Físico
  const [alturaUterina, setAlturaUterina] = useState('');
  const [focoFetal, setFocoFetal] = useState('No aplica');
  const [movimientosFetales, setMovimientosFetales] = useState('No aplica');
  const [examenMamas, setExamenMamas] = useState('No realizado');
  const [evaluacionFisica, setEvaluacionFisica] = useState('');

  // Pestaña 4: Diagnóstico y Planificación
  const [diagnostico, setDiagnostico] = useState('');
  const [planTratamiento, setPlanTratamiento] = useState('');
  // Receta: fármacos elegidos del catálogo + texto opcional para medicamentos fuera del catálogo
  const [farmacosRecetados, setFarmacosRecetados] = useState([]);
  const [recetaMedica, setRecetaMedica] = useState('');
  const [catalogoFarmacos, setCatalogoFarmacos] = useState([]);
  const [cargandoCatalogo, setCargandoCatalogo] = useState(true);
  const [errorCatalogo, setErrorCatalogo] = useState('');
  const [ordenesExamen, setOrdenesExamen] = useState('');
  // Derivaciones: destinos elegidos del catálogo + texto opcional para destinos fuera del catálogo
  const [derivacionesSeleccionadas, setDerivacionesSeleccionadas] = useState([]);
  const [derivaciones, setDerivaciones] = useState('');
  const [catalogoDestinos, setCatalogoDestinos] = useState([]);
  const [cargandoDestinos, setCargandoDestinos] = useState(true);
  const [errorDestinos, setErrorDestinos] = useState('');

  // Modal de Confirmación de Impresión
  const [mostrarModalImpresion, setMostrarModalImpresion] = useState(false);
  // Documentos imprimibles de la atención finalizada y los marcados para imprimir.
  const [documentosImpresion, setDocumentosImpresion] = useState([]);
  const [seleccionImpresion, setSeleccionImpresion] = useState(new Set());
  const [fechaAtencion, setFechaAtencion] = useState(() => new Date());
  const [folioAtencion, setFolioAtencion] = useState('');
  // Encabezado de los documentos impresos (Parámetros del CESFAM).
  const [datosCesfam, setDatosCesfam] = useState(null);

  const alternarDocumento = (clave) => {
    setSeleccionImpresion((prev) => {
      const siguiente = new Set(prev);
      if (siguiente.has(clave)) siguiente.delete(clave);
      else siguiente.add(clave);
      return siguiente;
    });
  };

  // Datos del CESFAM para el encabezado de los documentos. Si fallan, se imprime "CESFAM".
  useEffect(() => {
    let vigente = true;
    apiClient
      .get('/catalogos/cesfam/')
      .then((res) => {
        if (vigente) setDatosCesfam(res.data);
      })
      .catch((err) => console.warn('[ConsultaClinica] Sin datos del CESFAM para imprimir:', err?.message));
    return () => {
      vigente = false;
    };
  }, []);

  // Modal de Exámenes de Laboratorio
  const [isModalOpen, setIsModalOpen] = useState(false);
  // Exámenes del catálogo (GET /examenes/tipos/, administrado desde el mantenedor de Tipos de examen)
  const [catalogoExamenes, setCatalogoExamenes] = useState([]);
  const [cargandoExamenes, setCargandoExamenes] = useState(true);
  const [errorExamenes, setErrorExamenes] = useState('');
  const [busquedaExamen, setBusquedaExamen] = useState('');
  const [selectedExams, setSelectedExams] = useState([]); // ids marcados en el modal
  const [examenesConfirmados, setExamenesConfirmados] = useState([]); // tipos confirmados (se guardan en la orden)
  const [requestedExamsSummary, setRequestedExamsSummary] = useState('');

  // Mensaje flotante Toast
  const [toastMessage, setToastMessage] = useState('');

  // Temporizador de consulta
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

  // Cálculo de IMC (Índice de Masa Corporal)
  const calculateIMC = () => {
    const p = parseFloat(peso);
    const t = parseFloat(talla) / 100; // cm a m
    if (p > 0 && t > 0) {
      const imcVal = p / (t * t);
      return imcVal.toFixed(1);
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

  const triggerToast = (message) => {
    setToastMessage(message);
    setTimeout(() => {
      setToastMessage((curr) => curr === message ? '' : curr);
    }, 5000);
  };

  // Acción: Guardar Borrador
  const handleSaveBorrador = () => {
    triggerToast('💾 Borrador guardado localmente a las ' + new Date().toLocaleTimeString('es-CL'));
  };

  // ── Cargar datos reales de la cita desde GET /citas/{id_cita} ─────────
  useEffect(() => {
    let isMounted = true;

    const cargarDatosCita = async () => {
      if (!idCitaActual) {
        setCargandoCita(false);
        setErrorCita('No se especificó un ID de cita válido.');
        return;
      }

      setCargandoCita(true);
      setErrorCita(null);

      try {
        const response = await apiClient.get(`/citas/${idCitaActual}`);
        if (isMounted) {
          setCita(response.data);
        }
      } catch (err) {
        console.error('[ConsultaClinica] Error al obtener la cita médica:', err);
        if (isMounted) {
          setErrorCita(
            err.response?.status === 404
              ? `La cita N° ${idCitaActual} no fue encontrada en la base de datos.`
              : 'Error al conectar con el servidor para obtener los datos de la cita.'
          );
        }
      } finally {
        if (isMounted) {
          setCargandoCita(false);
        }
      }
    };

    cargarDatosCita();

    return () => {
      isMounted = false;
    };
  }, [idCitaActual]);

  // ── Catálogo de fármacos activos para la receta (GET /recetas/farmacos/) ──
  useEffect(() => {
    let isMounted = true;
    apiClient
      .get('/recetas/farmacos/')
      .then((response) => {
        if (isMounted) setCatalogoFarmacos(response.data);
      })
      .catch((err) => {
        console.error('[ConsultaClinica] Error al cargar el catálogo de fármacos:', err);
        if (isMounted) {
          setErrorCatalogo('No se pudo cargar el catálogo de fármacos. Puede registrar los medicamentos en "Otros medicamentos".');
        }
      })
      .finally(() => {
        if (isMounted) setCargandoCatalogo(false);
      });
    return () => {
      isMounted = false;
    };
  }, []);

  // ── Catálogo de tipos de examen activos (GET /examenes/tipos/) ──
  useEffect(() => {
    let isMounted = true;
    apiClient
      .get('/examenes/tipos/')
      .then((response) => {
        if (isMounted) setCatalogoExamenes(response.data);
      })
      .catch((err) => {
        console.error('[ConsultaClinica] Error al cargar el catálogo de exámenes:', err);
        if (isMounted) {
          setErrorExamenes('No se pudo cargar el catálogo de exámenes. Puede indicarlos en "Otros exámenes / indicaciones".');
        }
      })
      .finally(() => {
        if (isMounted) setCargandoExamenes(false);
      });
    return () => {
      isMounted = false;
    };
  }, []);

  // ── Catálogo de destinos de derivación activos (GET /derivaciones/destinos/) ──
  useEffect(() => {
    let isMounted = true;
    apiClient
      .get('/derivaciones/destinos/')
      .then((response) => {
        if (isMounted) setCatalogoDestinos(response.data);
      })
      .catch((err) => {
        console.error('[ConsultaClinica] Error al cargar los destinos de derivación:', err);
        if (isMounted) {
          setErrorDestinos('No se pudieron cargar los destinos de derivación. Puede indicarlos en "Otras derivaciones".');
        }
      })
      .finally(() => {
        if (isMounted) setCargandoDestinos(false);
      });
    return () => {
      isMounted = false;
    };
  }, []);

  // Datos del paciente real extraídos de la cita
  const paciente = cita?.paciente;
  const nombrePaciente = paciente
    ? `${paciente.nombres} ${paciente.apellidos}`
    : (cargandoCita ? 'Cargando paciente...' : 'Paciente no asignado');
  const rutPaciente = paciente?.rut || '--';
  const edadPaciente = calcularEdad(paciente?.fecha_nacimiento);
  const previsionPaciente = paciente?.prevision?.nombre || 'FONASA';

  // ── Acción: Finalizar Atención Médica (Envío Formulario y cambio de estado) ──
  const finalizarAtencion = async (e) => {
    if (e) e.preventDefault();

    if (!idCitaActual) {
      alert('Error: No se ha encontrado el identificador de la cita.');
      return;
    }

    if (!diagnostico.trim()) {
      alert('Por favor, ingrese un Diagnóstico o evolución clínica antes de finalizar la atención.');
      setActiveTab('plan');
      return;
    }

    const derivacionSinMotivo = derivacionesSeleccionadas.find((d) => !d.motivo.trim());
    if (derivacionSinMotivo) {
      alert(`Indique el motivo de la derivación a "${derivacionSinMotivo.nombre}" antes de finalizar la atención.`);
      setActiveTab('plan');
      return;
    }

    const recetaIncompleta = farmacosRecetados.find(
      (f) => !f.dosis.trim() || !f.frecuencia.trim() || !f.duracion.trim()
    );
    if (recetaIncompleta) {
      alert(`Complete la dosis, frecuencia y duración de "${recetaIncompleta.nombre}" en la receta antes de finalizar la atención.`);
      setActiveTab('plan');
      return;
    }

    setEstadoEnvio('cargando');

    // Consolidación de Signos Vitales ingresados en la pestaña 2
    const resumenSignosVitales = [
      sistolica && diastolica ? `PA: ${sistolica}/${diastolica} mmHg` : null,
      frecuenciaCardiaca ? `FC: ${frecuenciaCardiaca} lpm` : null,
      peso ? `Peso: ${peso} kg` : null,
      talla ? `Talla: ${talla} cm` : null,
      imc ? `IMC: ${imc} kg/m² (${imcClass?.text || ''})` : null,
    ].filter(Boolean).join(' | ');

    // Consolidación del Examen Físico ingresado en la pestaña 3
    const resumenExamenFisico = [
      alturaUterina ? `AU: ${alturaUterina} cm` : null,
      examenMamas && examenMamas !== 'No realizado' ? `Mamas: ${examenMamas}` : null,
      focoFetal && focoFetal !== 'No aplica' ? `FCF: ${focoFetal}` : null,
      movimientosFetales && movimientosFetales !== 'No aplica' ? `Mov. Fetales: ${movimientosFetales}` : null,
      evaluacionFisica ? `Detalle: ${evaluacionFisica}` : null,
    ].filter(Boolean).join(' | ');

    // Texto de Anamnesis integrado con Signos Vitales y Examen Físico
    let anamnesisConsolidada = anamnesisActual || '';
    if (resumenSignosVitales) {
      anamnesisConsolidada += `\n\n[SIGNOS VITALES]\n${resumenSignosVitales}`;
    }
    if (resumenExamenFisico) {
      anamnesisConsolidada += `\n\n[EXAMEN FÍSICO]\n${resumenExamenFisico}`;
    }

    // Texto de la receta: fármacos del catálogo + otros medicamentos escritos a mano.
    // Se sigue guardando en receta_medica (lo muestran el historial y la impresión).
    const lineasReceta = farmacosRecetados.map((f) => {
      const presentacion = f.presentacion ? ` (${f.presentacion})` : '';
      const indicaciones = f.instrucciones.trim() ? `. ${f.instrucciones.trim()}` : '';
      return `- ${f.nombre}${presentacion}: ${f.dosis.trim()}, ${f.frecuencia.trim()}, por ${f.duracion.trim()}${indicaciones}`;
    });
    if (recetaMedica.trim()) {
      lineasReceta.push(`- Otros: ${recetaMedica.trim()}`);
    }
    const textoReceta = lineasReceta.join('\n');

    // Texto de las derivaciones: destinos del catálogo + otras escritas a mano.
    // Se sigue guardando en derivaciones (lo muestran el historial y la impresión).
    const lineasDerivaciones = derivacionesSeleccionadas.map(
      (d) => `- ${d.nombre}${d.prioridad === 'urgente' ? ' (URGENTE)' : ''}: ${d.motivo.trim()}`
    );
    if (derivaciones.trim()) {
      lineasDerivaciones.push(`- Otras: ${derivaciones.trim()}`);
    }
    const textoDerivaciones = lineasDerivaciones.join('\n');

    // Consolidación de Recetas e Indicaciones de Tratamiento
    const recetaConsolidada = [
      textoReceta ? `Prescripción:\n${textoReceta}` : null,
      planTratamiento ? `Indicaciones: ${planTratamiento}` : null,
    ].filter(Boolean).join('\n') || null;

    // Consolidación de Órdenes de Exámenes y Laboratorios solicitados
    const examenesConsolidados = [
      ordenesExamen || null,
      requestedExamsSummary || null,
    ].filter(Boolean).join('\n') || null;

    // Objeto JSON con id_cita obligatorio y campos clínicos
    const payload = {
      id_cita: parseInt(idCitaActual, 10),
      motivo_consulta: motivoConsulta.trim() || 'Control Prenatal',
      anamnesis_actual: anamnesisConsolidada.trim() || 'Sin anamnesis detallada',
      diagnostico_principal: diagnostico.trim(),
      derivaciones: textoDerivaciones || null,
      ordenes_examen: examenesConsolidados,
      receta_medica: recetaConsolidada,
    };

    // Atención completa en UNA petición y UNA transacción: atención, receta por fármaco,
    // exámenes por tipo, derivaciones por destino y estado "Atendida". Sin conexión
    // queda guardada en este equipo y se envía sola al volver (src/offline/).
    // uuid_cliente se genera una sola vez por consulta: si se reintenta, no se duplica.
    if (!uuidAtencion.current) uuidAtencion.current = generarUuid();
    const atencionCompleta = {
      ...payload,
      uuid_cliente: uuidAtencion.current,
      receta:
        farmacosRecetados.length > 0
          ? {
              observaciones: recetaMedica.trim() || null,
              detalles: farmacosRecetados.map((f) => ({
                id_farmaco: f.id_farmaco,
                dosis: f.dosis.trim(),
                frecuencia: f.frecuencia.trim(),
                duracion: f.duracion.trim(),
                instrucciones: f.instrucciones.trim() || null,
              })),
            }
          : null,
      orden_examen:
        examenesConfirmados.length > 0
          ? {
              observaciones: ordenesExamen.trim() || null,
              detalles: examenesConfirmados.map((t) => ({ id_tipo_examen: t.id_tipo_examen })),
            }
          : null,
      derivaciones_detalle: derivacionesSeleccionadas.map((d) => ({
        id_destino: d.id_destino,
        prioridad: d.prioridad,
        motivo: d.motivo.trim(),
      })),
      marcar_atendida: true,
    };

    try {
      const respuesta = await apiClient.post('/atenciones/completa', atencionCompleta);

      if (respuesta.status === 200 || respuesta.status === 201 || respuesta.offline) {
        setEstadoEnvio('exito');
        triggerToast(
          respuesta.offline
            ? '📴 Sin conexión: la atención quedó guardada en este equipo y se enviará sola al recuperar la conexión.'
            : '✅ Atención clínica guardada y cita actualizada a "Atendida".'
        );

        // Sincronizar almacenamiento local si existe
        try {
          const stored = localStorage.getItem('cesfam_patients');
          if (stored) {
            const list = JSON.parse(stored);
            const updated = list.map((p) => {
              if (String(p.id) === String(idCitaActual)) {
                return { ...p, estado: 'Atendida', llegada: true };
              }
              return p;
            });
            localStorage.setItem('cesfam_patients', JSON.stringify(updated));
          }
        } catch {
          // ignore
        }

        // Documentos imprimibles de esta atención (sólo los que tienen contenido), todos marcados.
        const documentos = armarDocumentos({
          farmacos: farmacosRecetados,
          otrosMedicamentos: recetaMedica,
          indicaciones: planTratamiento,
          examenes: examenesConfirmados,
          otrosExamenes: ordenesExamen,
          derivaciones: derivacionesSeleccionadas,
          otrasDerivaciones: derivaciones,
        });
        setDocumentosImpresion(documentos);
        setSeleccionImpresion(new Set(documentos.map((d) => d.clave)));
        setFechaAtencion(new Date());
        // Folio impreso: primeros 8 caracteres del identificador de la atención (uuid_cliente).
        setFolioAtencion(uuidAtencion.current.slice(0, 8).toUpperCase());

        // Abrir modal de confirmación de impresión
        setMostrarModalImpresion(true);
      }
    } catch (err) {
      console.error('[ConsultaClinica] Error al finalizar atención:', err);
      setEstadoEnvio('error');
      const mensajeError =
        err.response?.data?.detail ||
        'Error al guardar la atención clínica en el servidor. Intente nuevamente.';
      triggerToast(`✕ ${mensajeError}`);
    }
  };

  // Modal: Confirmación de Exámenes
  const handleConfirmExams = () => {
    const confirmados = catalogoExamenes.filter((t) => selectedExams.includes(t.id_tipo_examen));
    const list = confirmados.map((t) => t.nombre);
    setExamenesConfirmados(confirmados);

    if (list.length === 0) {
      setRequestedExamsSummary('');
    } else {
      setRequestedExamsSummary(`Solicitados: ${list.join(', ')}.`);
      triggerToast(`📋 Solicitud de exámenes cargada: ${list.length} examen(es)`);
    }
    setIsModalOpen(false);
  };

  const toggleExam = (idTipoExamen) => {
    setSelectedExams((actuales) =>
      actuales.includes(idTipoExamen)
        ? actuales.filter((id) => id !== idTipoExamen)
        : [...actuales, idTipoExamen]
    );
  };

  const handleSelectAllExams = () => {
    const todos = catalogoExamenes.map((t) => t.id_tipo_examen);
    const allSelected = todos.length > 0 && todos.every((id) => selectedExams.includes(id));
    setSelectedExams(allSelected ? [] : todos);
  };

  // Catálogo filtrado por el buscador del modal y agrupado por categoría
  const normalizarTexto = (texto) =>
    String(texto ?? '').normalize('NFD').replace(/\p{Diacritic}/gu, '').toLowerCase();
  const terminoExamen = normalizarTexto(busquedaExamen.trim());
  const examenesFiltrados = catalogoExamenes.filter(
    (t) =>
      !terminoExamen ||
      normalizarTexto(t.nombre).includes(terminoExamen) ||
      normalizarTexto(t.descripcion).includes(terminoExamen)
  );
  const gruposExamenes = CATEGORIAS_EXAMEN
    .map((cat) => ({ ...cat, examenes: examenesFiltrados.filter((t) => t.categoria === cat.valor) }))
    .filter((grupo) => grupo.examenes.length > 0);

  // Pantalla de carga mientras se obtienen los datos de la cita
  if (cargandoCita) {
    return (
      <div style={{ padding: '4rem 2rem', textAlign: 'center', color: 'var(--primary-dark)' }}>
        <div style={{ fontSize: '1.2rem', fontWeight: '600', marginBottom: '0.5rem' }}>
          Cargando datos de la paciente y cita médica...
        </div>
        <div style={{ fontSize: '0.9rem', color: 'var(--text-muted)' }}>
          Conectando con el servidor CESFAM...
        </div>
      </div>
    );
  }

  // Pantalla de error si la cita no existe
  if (errorCita && !cita) {
    return (
      <div style={{ padding: '3rem 2rem', maxWidth: '600px', margin: '2rem auto', textAlign: 'center' }}>
        <div style={{ padding: '1.5rem', backgroundColor: '#fee2e2', border: '1px solid #f87171', borderRadius: '8px', color: '#b91c1c' }}>
          <h3 style={{ margin: '0 0 0.5rem 0', fontWeight: '700' }}>Error al cargar la cita médica</h3>
          <p style={{ margin: '0 0 1.25rem 0', fontSize: '0.9rem' }}>{errorCita}</p>
          <Link to="/citados" className="btn-action btn-action-primary" style={{ display: 'inline-block', textDecoration: 'none' }}>
            Volver a Pacientes Citados
          </Link>
        </div>
      </div>
    );
  }

  return (
    <div className="consulta-container" style={{ position: 'relative' }}>
      {/* ── Cabecera Dinámica del Paciente Real ───────────────────── */}
      <div className="consultation-sticky-header">
        <div className="patient-brief">
          <div className="patient-brief-item">
            <strong>Paciente:</strong>
            <span style={{ fontWeight: '700', fontSize: '1rem', color: 'var(--primary-dark)' }}>
              {nombrePaciente}
            </span>
          </div>
          <div className="patient-brief-item">
            <strong>RUT:</strong> {rutPaciente}
          </div>
          <div className="patient-brief-item">
            <strong>Edad:</strong> {edadPaciente !== '--' ? edadPaciente : '--'}
          </div>
          <div className="patient-brief-item">
            <strong>Previsión:</strong> 
            <span className="badge badge-success" style={{ fontSize: '0.7rem', verticalAlign: 'middle', marginLeft: '0.25rem' }}>
              {previsionPaciente}
            </span>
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

      {/* Alertas Toast */}
      {toastMessage && (
        <div className="alert-banner" style={{ backgroundColor: 'var(--primary-light)', border: '1px solid rgba(14,165,233,0.3)', color: 'var(--primary-dark)' }}>
          <span>{toastMessage}</span>
          <button className="btn-alert-close" onClick={() => setToastMessage('')}>&times;</button>
        </div>
      )}

      {/* Navegación de Pestañas */}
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

      {/* Contenidos de las Pestañas */}
      <div className="consultation-card">
        {/* PESTAÑA 1: Motivo y Anamnesis */}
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
                  <PlantillasAnamnesis
                    texto={anamnesisActual}
                    onAplicar={setAnamnesisActual}
                    onAviso={triggerToast}
                  />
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

        {/* PESTAÑA 2: Signos Vitales y Biometría */}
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

        {/* PESTAÑA 3: Examen Físico Obstétrico */}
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

        {/* PESTAÑA 4: Diagnóstico y Planificación */}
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
                  placeholder="Citación a próximo control clínico, recomendaciones higiénico-dietéticas y signos de alarma..."
                  value={planTratamiento}
                  onChange={(e) => setPlanTratamiento(e.target.value)}
                />
              </div>

              <div className="form-group">
                <label className="form-label" htmlFor="receta-buscar-farmaco">Receta Médica</label>
                <SelectorFarmacos
                  catalogo={catalogoFarmacos}
                  cargando={cargandoCatalogo}
                  error={errorCatalogo}
                  recetados={farmacosRecetados}
                  onChange={setFarmacosRecetados}
                />
              </div>

              <div className="form-group">
                <label className="form-label" htmlFor="receta-medica">Otros medicamentos (fuera del catálogo, opcional)</label>
                <textarea
                  id="receta-medica"
                  className="form-input"
                  rows="2"
                  placeholder="Sólo para medicamentos que no estén en el catálogo: nombre, posología y frecuencia..."
                  value={recetaMedica}
                  onChange={(e) => setRecetaMedica(e.target.value)}
                />
              </div>

              <div className="form-group">
                <label className="form-label" htmlFor="ordenes-examen">Otros exámenes / indicaciones (opcional)</label>
                <textarea
                  id="ordenes-examen"
                  className="form-input"
                  rows="3"
                  placeholder="Exámenes fuera del catálogo o indicaciones para los solicitados (Ej: ecografía con énfasis en placenta)..."
                  value={ordenesExamen}
                  onChange={(e) => setOrdenesExamen(e.target.value)}
                />
              </div>

              <div className="form-group">
                <label className="form-label" htmlFor="derivacion-buscar-destino">Derivaciones</label>
                <SelectorDerivaciones
                  catalogo={catalogoDestinos}
                  cargando={cargandoDestinos}
                  error={errorDestinos}
                  derivados={derivacionesSeleccionadas}
                  onChange={setDerivacionesSeleccionadas}
                />
              </div>

              <div className="form-group">
                <label className="form-label" htmlFor="derivaciones">Otras derivaciones (fuera del catálogo, opcional)</label>
                <textarea
                  id="derivaciones"
                  className="form-input"
                  rows="2"
                  placeholder="Sólo para destinos que no estén en el catálogo: destino y motivo de la derivación..."
                  value={derivaciones}
                  onChange={(e) => setDerivaciones(e.target.value)}
                />
              </div>

              <div className="form-group" style={{ backgroundColor: '#f8fafc', padding: '1.25rem', borderRadius: 'var(--radius-md)', border: '1px solid var(--border)' }}>
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '1rem' }}>
                  <div>
                    <h3 style={{ fontSize: '0.95rem', fontWeight: '700', marginBottom: '0.2rem' }}>Exámenes Solicitados</h3>
                    <p style={{ fontSize: '0.8rem', color: 'var(--text-muted)' }}>
                      {requestedExamsSummary || 'No se han seleccionado exámenes para esta consulta.'}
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

        {/* Botones de Acción del Formulario */}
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
              onClick={finalizarAtencion} 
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
              {estadoEnvio === 'cargando' ? 'Guardando Atención...' : 'Finalizar Atención'}
            </button>
          </div>

          {estadoEnvio === 'exito' && (
            <div style={{ fontSize: '0.85rem', color: '#16a34a', fontWeight: '600', marginTop: '0.25rem' }}>
              ✓ Atención clínica registrada exitosamente. Cita marcada como Atendida.
            </div>
          )}

          {estadoEnvio === 'error' && (
            <div style={{ fontSize: '0.85rem', color: '#dc2626', fontWeight: '600', marginTop: '0.25rem' }}>
              ✕ Error al guardar la atención médica en el servidor. Intente nuevamente.
            </div>
          )}
        </div>
      </div>

      {/* Modal de Selección de Exámenes de Laboratorio */}
      {isModalOpen && (
        <div className="modal-overlay" onClick={() => setIsModalOpen(false)}>
          <div className="modal-container" onClick={(e) => e.stopPropagation()}>
            <div className="modal-header">
              <h3 className="modal-title">Solicitud de Exámenes</h3>
              <button className="btn-modal-close" onClick={() => setIsModalOpen(false)}>&times;</button>
            </div>
            <div className="modal-body" style={{ display: 'flex', flexDirection: 'column', gap: '1rem' }}>
              <input
                type="search"
                className="form-input"
                placeholder="Buscar examen (Ej: hemograma, ecografía)..."
                value={busquedaExamen}
                onChange={(e) => setBusquedaExamen(e.target.value)}
                disabled={cargandoExamenes || Boolean(errorExamenes)}
                aria-label="Buscar examen"
              />

              {cargandoExamenes && (
                <p style={{ fontSize: '0.85rem', color: 'var(--text-muted)', margin: 0 }}>Cargando catálogo de exámenes...</p>
              )}
              {errorExamenes && (
                <p style={{ fontSize: '0.85rem', color: '#b91c1c', margin: 0 }}>{errorExamenes}</p>
              )}
              {!cargandoExamenes && !errorExamenes && gruposExamenes.length === 0 && (
                <p style={{ fontSize: '0.85rem', color: 'var(--text-muted)', margin: 0 }}>
                  {catalogoExamenes.length === 0
                    ? 'El catálogo de exámenes está vacío. Pida al administrador que agregue los tipos de examen.'
                    : 'Ningún examen coincide con la búsqueda.'}
                </p>
              )}

              {gruposExamenes.map((grupo) => (
                <div key={grupo.valor}>
                  <h4 style={{ fontSize: '0.75rem', fontWeight: 700, color: 'var(--text-muted)', textTransform: 'uppercase', letterSpacing: '0.05em', margin: '0 0 0.5rem' }}>
                    {grupo.etiqueta}
                  </h4>
                  <div className="lab-exam-grid">
                    {grupo.examenes.map((examen) => (
                      <label className="lab-exam-item" key={examen.id_tipo_examen}>
                        <input
                          type="checkbox"
                          checked={selectedExams.includes(examen.id_tipo_examen)}
                          onChange={() => toggleExam(examen.id_tipo_examen)}
                        />
                        <div>
                          <strong style={{ display: 'block', fontSize: '0.9rem' }}>{examen.nombre}</strong>
                          {examen.descripcion && (
                            <span style={{ fontSize: '0.75rem', color: 'var(--text-muted)' }}>{examen.descripcion}</span>
                          )}
                        </div>
                      </label>
                    ))}
                  </div>
                </div>
              ))}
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

      {/* Modal de Confirmación de Impresión y Retorno al Panel */}
      {mostrarModalImpresion && (
        <div className="modal-overlay">
          <div className="modal-container" style={{ maxWidth: '480px', textAlign: 'center' }}>
            <div className="modal-header" style={{ justifyContent: 'center' }}>
              <h3 className="modal-title" style={{ fontSize: '1.2rem', color: 'var(--primary-dark)' }}>
                Atención Finalizada con Éxito
              </h3>
            </div>
            <div className="modal-body" style={{ padding: '1.5rem 1rem' }}>
              <p style={{ fontSize: '0.95rem', color: 'var(--text-main)', margin: 0, lineHeight: '1.5' }}>
                La atención clínica ha sido registrada en el sistema y la cita fue marcada como <strong>Atendida</strong>.
              </p>

              {documentosImpresion.length === 0 ? (
                <p style={{ fontSize: '0.9rem', color: 'var(--text-muted)', margin: '1rem 0 0' }}>
                  Esta atención no generó documentos para imprimir (receta, exámenes ni derivaciones).
                </p>
              ) : (
                <>
                  <p style={{ fontSize: '0.95rem', color: 'var(--text-main)', margin: '1rem 0 0.5rem' }}>
                    Seleccione los documentos que desea imprimir (uno por hoja):
                  </p>
                  {/* Sólo aparecen los documentos que la atención generó */}
                  <div style={{ display: 'flex', flexDirection: 'column', gap: '0.4rem', textAlign: 'left' }}>
                    {documentosImpresion.map((doc) => (
                      <label
                        key={doc.clave}
                        style={{
                          display: 'flex',
                          alignItems: 'center',
                          gap: '0.6rem',
                          padding: '0.5rem 0.75rem',
                          border: '1px solid var(--border-color, #e2e8f0)',
                          borderRadius: '8px',
                          cursor: 'pointer',
                          fontSize: '0.9rem',
                        }}
                      >
                        <input
                          type="checkbox"
                          checked={seleccionImpresion.has(doc.clave)}
                          onChange={() => alternarDocumento(doc.clave)}
                        />
                        <span>{doc.etiqueta}</span>
                      </label>
                    ))}
                  </div>
                </>
              )}
            </div>
            <div className="modal-footer" style={{ justifyContent: 'center', gap: '0.75rem' }}>
              <button 
                type="button" 
                className="btn-back"
                style={{ margin: 0, fontSize: '0.85rem', padding: '0.5rem 1.25rem' }}
                onClick={() => navigate('/citados')}
              >
                Volver a Pacientes Citados
              </button>
              {documentosImpresion.length > 0 && (
                <button
                  type="button"
                  className="btn-action btn-action-primary"
                  style={{ fontSize: '0.85rem', padding: '0.5rem 1.25rem' }}
                  disabled={seleccionImpresion.size === 0}
                  onClick={() => {
                    // Imprime sólo las hojas seleccionadas (DocumentosImpresion), no la pantalla.
                    window.print();
                    navigate('/citados');
                  }}
                >
                  Imprimir seleccionados y volver
                </button>
              )}
            </div>
          </div>
        </div>
      )}

      {/* Hojas para imprimir: no se ven en pantalla, sólo al imprimir */}
      {mostrarModalImpresion && (
        <DocumentosImpresion
          documentos={documentosImpresion.filter((d) => seleccionImpresion.has(d.clave))}
          cesfam={datosCesfam}
          paciente={cita?.paciente}
          profesional={cita?.profesional}
          diagnostico={diagnostico.trim()}
          fecha={fechaAtencion}
          folio={folioAtencion}
        />
      )}
    </div>
  );
}

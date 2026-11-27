import { useCallback, useEffect, useState } from 'react';
import { Mail, UserPlus } from 'lucide-react';
import usuariosService from '../../services/admin/usuariosService';
import { obtenerMensajeError } from '../../services/admin/errores';
import useMantenedor from '../../hooks/useMantenedor';
import { useAuth } from '../../context/AuthContext';
import { useToast } from '../../components/admin/toastContext';
import PageHeader from '../../components/admin/PageHeader';
import DataTable from '../../components/admin/DataTable';
import SearchFilterBar from '../../components/admin/SearchFilterBar';
import Pagination from '../../components/admin/Pagination';
import EntityFormModal from '../../components/admin/EntityFormModal';
import ConfirmDialog from '../../components/admin/ConfirmDialog';
import StatusBadge from '../../components/admin/StatusBadge';
import Chip from '../../components/admin/Chip';
import RowActions from '../../components/admin/RowActions';
import FormField from '../../components/admin/FormField';
import { propsDeCampo } from '../../components/admin/propsDeCampo';
import { OPCIONES_SITUACION, coincideSituacion, opcionesConTodos } from '../../utils/adminFiltros';
import {
  LARGO_MAXIMO,
  validarEmail,
  validarLargoMaximo,
  validarRequerido,
} from '../../utils/validators';
import { ROLES } from '../../context/authConstants';

const ID_FIELD = 'id_usuario';
const CAMPOS_BUSQUEDA = ['nombre_completo', 'email', 'rut'];
const FILTROS_INICIALES = { rol: 'todos', situacion: 'todos' };
const VALORES_NUEVO = { email: '', nombres: '', apellidos: '', id_rol: '', id_profesional: '' };

const aplicarFiltros = (item, filtros) =>
  (filtros.rol === 'todos' || String(item.id_rol) === filtros.rol) && coincideSituacion(item, filtros.situacion);

// Sólo el rol Matrona se vincula a una ficha de profesional; de ella se toman nombres y apellidos.
// Secretaria, Administrador y cualquier otro rol ingresan su nombre a mano y no tienen profesional.
const esRolMatrona = (rol) => rol?.nombre?.trim().toLowerCase() === ROLES.MATRONA;
const esRolPaciente = (rol) => rol?.nombre?.trim().toLowerCase() === ROLES.PACIENTE;

const validar = (v, conProfesional) => ({
  email: validarRequerido(v.email) || validarLargoMaximo(v.email, LARGO_MAXIMO.email) || validarEmail(v.email),
  id_rol: validarRequerido(v.id_rol),
  ...(conProfesional
    ? { id_profesional: validarRequerido(v.id_profesional) && 'Seleccione el profesional vinculado.' }
    : {
        nombres: validarRequerido(v.nombres) || validarLargoMaximo(v.nombres, LARGO_MAXIMO.nombrePersona),
        apellidos: validarRequerido(v.apellidos) || validarLargoMaximo(v.apellidos, LARGO_MAXIMO.nombrePersona),
      }),
});

// El email sólo se envía al crear: es la identidad de la cuenta en Cognito y no se modifica.
const prepararDatos = (v, modo, conProfesional) => ({
  ...(modo === 'crear' && { email: v.email.trim().toLowerCase() }),
  nombres: v.nombres.trim(),
  apellidos: v.apellidos.trim(),
  id_rol: Number(v.id_rol),
  id_profesional: conProfesional && v.id_profesional ? Number(v.id_profesional) : null,
});

const describirUsuario = (u) => u.nombre_completo || u.email;
const etiquetaProfesional = (p) => `${p.nombres} ${p.apellidos} · ${p.rut}`;

export default function UsuariosPage() {
  const { user } = useAuth();
  const { mostrarError, mostrarExito } = useToast();
  const m = useMantenedor({
    servicio: usuariosService,
    idField: ID_FIELD,
    entidad: 'Usuario',
    describir: describirUsuario,
    camposBusqueda: CAMPOS_BUSQUEDA,
    filtrosIniciales: FILTROS_INICIALES,
    aplicarFiltros,
  });
  const { lista, formulario } = m;

  // Roles y profesionales sin cuenta (cambian al crear o editar usuarios).
  const [opciones, setOpciones] = useState({ roles: [], profesionales_disponibles: [] });

  // Modal para habilitar acceso al Portal Paciente desde Administración
  const [modalPaciente, setModalPaciente] = useState(false);
  const [busquedaPaciente, setBusquedaPaciente] = useState('');
  const [pacientesDisponibles, setPacientesDisponibles] = useState([]);
  const [cargandoPacientes, setCargandoPacientes] = useState(false);
  const [pacienteSeleccionado, setPacienteSeleccionado] = useState('');
  const [emailPaciente, setEmailPaciente] = useState('');
  const [errorModalPaciente, setErrorModalPaciente] = useState('');
  const [guardandoPaciente, setGuardandoPaciente] = useState(false);

  const cargarOpciones = useCallback(
    () =>
      usuariosService
        .obtenerOpciones()
        .then(setOpciones)
        .catch((error) => mostrarError(obtenerMensajeError(error, 'No fue posible cargar los roles y profesionales.'))),
    [mostrarError]
  );

  useEffect(() => {
    cargarOpciones();
  }, [cargarOpciones]);

  const cargarPacientesSinCuenta = useCallback(
    async (q = '') => {
      setCargandoPacientes(true);
      try {
        const res = await usuariosService.buscarPacientesSinCuenta(q);
        setPacientesDisponibles(res);
      } catch (error) {
        mostrarError(obtenerMensajeError(error, 'No fue posible buscar pacientes sin cuenta.'));
      } finally {
        setCargandoPacientes(false);
      }
    },
    [mostrarError]
  );

  const abrirModalPaciente = () => {
    setBusquedaPaciente('');
    setPacienteSeleccionado('');
    setEmailPaciente('');
    setErrorModalPaciente('');
    setModalPaciente(true);
    cargarPacientesSinCuenta('');
  };

  const elegirPacienteModal = (idStr) => {
    setPacienteSeleccionado(idStr);
    setErrorModalPaciente('');
    const p = pacientesDisponibles.find((x) => String(x.id_paciente) === idStr);
    if (p) setEmailPaciente(p.email || '');
  };

  const guardarAccesoPaciente = async (e) => {
    e.preventDefault();
    setErrorModalPaciente('');
    if (!pacienteSeleccionado) {
      setErrorModalPaciente('Seleccione un paciente de la lista.');
      return;
    }
    const emailErr = validarRequerido(emailPaciente) || validarEmail(emailPaciente);
    if (emailErr) {
      setErrorModalPaciente(emailErr);
      return;
    }

    setGuardandoPaciente(true);
    try {
      const creado = await usuariosService.habilitarPaciente({
        id_paciente: Number(pacienteSeleccionado),
        email: emailPaciente.trim().toLowerCase(),
      });
      setModalPaciente(false);
      lista.recargar();
      mostrarExito(`Acceso al portal habilitado para ${describirUsuario(creado)}.`);
    } catch (error) {
      setErrorModalPaciente(obtenerMensajeError(error, 'No fue posible habilitar la cuenta del paciente.'));
    } finally {
      setGuardandoPaciente(false);
    }
  };

  const esCuentaPropia = (fila) => fila[ID_FIELD] === user?.id_usuario;

  const opcionesFiltroRol = opcionesConTodos(
    opciones.roles.map((r) => ({ valor: String(r.id_rol), etiqueta: r.nombre })),
    'Todos los roles'
  );

  // Sólo se ofrecen roles activos; el rol Paciente se habilita mediante el botón "Habilitar paciente".
  const rolesParaFormulario = () => {
    const actual = formulario?.registro?.rol;
    if (formulario?.modo === 'editar' && formulario?.registro?.paciente) {
      return actual ? [actual] : [];
    }
    const rolesInternos = opciones.roles.filter((r) => !esRolPaciente(r));
    return actual && !rolesInternos.some((r) => r.id_rol === actual.id_rol)
      ? [...rolesInternos, { ...actual, nombre: `${actual.nombre} (deshabilitado)` }]
      : rolesInternos;
  };

  // En edición se agrega el profesional ya vinculado, que no figura entre los "sin cuenta".
  const profesionalesParaFormulario = () => {
    const vinculado = formulario?.registro?.profesional;
    const disponibles = opciones.profesionales_disponibles;
    return vinculado && !disponibles.some((p) => p.id_profesional === vinculado.id_profesional)
      ? [vinculado, ...disponibles]
      : disponibles;
  };

  // ¿El rol elegido en el formulario requiere profesional vinculado?
  const requiereProfesional = (idRol) =>
    esRolMatrona(rolesParaFormulario().find((r) => String(r.id_rol) === String(idRol)));

  const validarFormulario = (v) => validar(v, requiereProfesional(v.id_rol));

  const guardar = async (valores) => {
    await m.guardar(prepararDatos(valores, formulario.modo, requiereProfesional(valores.id_rol)));
    cargarOpciones();
  };

  const columnas = [
    {
      clave: 'nombre_completo',
      encabezado: 'Usuario',
      render: (fila) => (
        <div style={{ display: 'flex', flexDirection: 'column' }}>
          <strong style={{ color: 'var(--text-main)', fontSize: '0.95rem' }}>
            {fila.nombre_completo || <span style={{ color: 'var(--text-muted)', fontWeight: 500 }}>Sin nombre registrado</span>}
            {esCuentaPropia(fila) && (
              <span className="admin-pill" style={{ marginLeft: '0.5rem' }}>
                USTED
              </span>
            )}
          </strong>
          <span style={{ fontSize: '0.78rem', color: 'var(--text-muted)' }}>{fila.email}</span>
        </div>
      ),
    },
    {
      clave: 'rol',
      encabezado: 'Rol',
      ancho: '150px',
      render: (fila) => <Chip>{fila.rol?.nombre}</Chip>,
    },
    {
      clave: 'rut',
      encabezado: 'Ficha vinculada',
      ancho: '190px',
      render: (fila) =>
        fila.profesional ? (
          <div style={{ display: 'flex', flexDirection: 'column', gap: '0.1rem' }}>
            <span style={{ fontSize: '0.7rem', color: 'var(--text-muted)', fontWeight: 600 }}>Profesional</span>
            <span style={{ fontFamily: 'monospace', fontSize: '0.85rem', whiteSpace: 'nowrap' }}>{fila.profesional.rut}</span>
          </div>
        ) : fila.paciente ? (
          <div style={{ display: 'flex', flexDirection: 'column', gap: '0.1rem' }}>
            <span style={{ fontSize: '0.7rem', color: '#0284c7', fontWeight: 600 }}>Paciente</span>
            <span style={{ fontFamily: 'monospace', fontSize: '0.85rem', whiteSpace: 'nowrap' }}>{fila.paciente.rut}</span>
          </div>
        ) : (
          <span style={{ fontSize: '0.85rem', color: 'var(--text-muted)' }}>—</span>
        ),
    },
    {
      clave: 'activo',
      encabezado: 'Situación',
      ancho: '120px',
      alineacion: 'center',
      render: (fila) => <StatusBadge activo={fila.activo} />,
    },
    {
      clave: 'acciones',
      encabezado: 'Acciones',
      ancho: '340px',
      alineacion: 'center',
      render: (fila) => (
        <RowActions
          nombre={describirUsuario(fila)}
          activo={fila.activo}
          procesando={m.procesandoId === fila[ID_FIELD]}
          onEditar={() => m.abrirEditar(fila)}
          onDeshabilitar={() => m.pedirDeshabilitar(fila)}
          onHabilitar={() => m.cambiarEstado(fila, true)}
          bloqueoDeshabilitar={esCuentaPropia(fila) ? 'No puede deshabilitar su propia cuenta' : undefined}
          onEliminar={() => m.pedirEliminar(fila)}
          bloqueoEliminar={esCuentaPropia(fila) ? 'No puede eliminar su propia cuenta' : undefined}
        />
      ),
    },
  ];

  return (
    <>
      <PageHeader
        titulo="Usuarios"
        subtitulo="Cuentas de acceso al sistema. Las contraseñas las gestiona AWS Cognito."
        textoAgregar="Agregar usuario"
        onAgregar={m.abrirCrear}
      />

      <div style={{ display: 'flex', justifyContent: 'flex-end', marginBottom: '0.75rem' }}>
        <button
          type="button"
          onClick={abrirModalPaciente}
          className="admin-btn admin-btn-secondary"
          style={{ display: 'inline-flex', alignItems: 'center', gap: '0.45rem' }}
        >
          <UserPlus size={16} />
          <span>Habilitar acceso a paciente</span>
        </button>
      </div>

      <SearchFilterBar
        id="usuarios"
        busqueda={lista.busqueda}
        onBusquedaChange={lista.setBusqueda}
        etiquetaBusqueda="Buscar por nombre, correo o RUT"
        placeholder="Ej: Camila, matrona@cesfam.cl..."
        filtros={[
          { clave: 'rol', etiqueta: 'Rol', valor: lista.filtros.rol, opciones: opcionesFiltroRol },
          { clave: 'situacion', etiqueta: 'Situación', valor: lista.filtros.situacion, opciones: OPCIONES_SITUACION },
        ]}
        onFiltroChange={lista.setFiltro}
        onLimpiar={lista.limpiarFiltros}
      />

      <DataTable
        titulo="Usuarios registrados"
        columnas={columnas}
        filas={lista.itemsPagina}
        idField={ID_FIELD}
        cargando={lista.cargando}
        error={lista.errorCarga}
        onReintentar={lista.recargar}
        totalFiltrados={lista.totalFiltrados}
        totalItems={lista.items.length}
        hayFiltrosActivos={lista.hayFiltrosActivos}
        onLimpiarFiltros={lista.limpiarFiltros}
        pie={
          <Pagination
            pagina={lista.pagina}
            totalPaginas={lista.totalPaginas}
            totalItems={lista.totalFiltrados}
            tamanoPagina={lista.tamanoPagina}
            onCambiarPagina={lista.setPagina}
            etiquetaItems="usuarios"
          />
        }
      />

      {formulario && (
        <EntityFormModal
          modo={formulario.modo}
          titulo={formulario.modo === 'crear' ? 'Registrar usuario' : 'Modificar usuario'}
          textoGuardar={formulario.modo === 'crear' ? 'Crear cuenta' : undefined}
          valoresIniciales={
            formulario.modo === 'crear'
              ? VALORES_NUEVO
              : {
                  email: formulario.registro.email,
                  nombres: formulario.registro.nombres ?? '',
                  apellidos: formulario.registro.apellidos ?? '',
                  id_rol: String(formulario.registro.id_rol),
                  id_profesional: formulario.registro.profesional
                    ? String(formulario.registro.profesional.id_profesional)
                    : '',
                }
          }
          validar={validarFormulario}
          onGuardar={guardar}
          onCerrar={m.cerrarFormulario}
          renderCampos={({ valores, errores, setValor, setCampos }) => {
            const esPropia = formulario.modo === 'editar' && esCuentaPropia(formulario.registro);
            const esCuentaPaciente = formulario.modo === 'editar' && Boolean(formulario.registro?.paciente);
            const profesionales = profesionalesParaFormulario();
            const hayRol = Boolean(valores.id_rol);
            const conProfesional = requiereProfesional(valores.id_rol);

            // Los nombres de una matrona salen de su ficha de profesional.
            const elegirProfesional = (idProfesional) => {
              const p = profesionales.find((x) => String(x.id_profesional) === idProfesional);
              setCampos({ id_profesional: idProfesional, nombres: p?.nombres ?? '', apellidos: p?.apellidos ?? '' });
            };

            // Al pasar a Matrona se parte sin profesional ni nombres; al dejar de serlo se desvincula
            // el profesional y se conservan los nombres como punto de partida editable.
            const elegirRol = (idRol) => {
              const antes = conProfesional;
              const despues = requiereProfesional(idRol);
              if (antes === despues) return setValor('id_rol', idRol);
              setCampos(
                despues
                  ? { id_rol: idRol, id_profesional: '', nombres: '', apellidos: '' }
                  : { id_rol: idRol, id_profesional: '' }
              );
            };

            const estiloBloqueado = { backgroundColor: '#f1f5f9', cursor: 'not-allowed' };

            return (
              <div className="admin-form-grid">
                {/* 1. Rol: define qué datos se piden a continuación */}
                <FormField
                  etiqueta="Rol"
                  htmlFor="usuario-rol"
                  requerido
                  error={errores.id_rol}
                  ayuda={
                    esPropia
                      ? 'No puede cambiar su propio rol.'
                      : esCuentaPaciente
                      ? 'Las cuentas vinculadas a una ficha de paciente mantienen el rol Paciente.'
                      : 'Define a qué funciones del sistema accede.'
                  }
                  className="admin-span-2"
                >
                  <select
                    {...propsDeCampo('usuario-rol', errores.id_rol)}
                    value={valores.id_rol}
                    onChange={(e) => elegirRol(e.target.value)}
                    disabled={esPropia || esCuentaPaciente}
                    style={{ cursor: esPropia || esCuentaPaciente ? 'not-allowed' : 'pointer' }}
                    autoFocus={!esPropia && !esCuentaPaciente}
                  >
                    <option value="">Seleccione un rol</option>
                    {rolesParaFormulario().map((r) => (
                      <option key={r.id_rol} value={String(r.id_rol)}>
                        {r.nombre}
                      </option>
                    ))}
                  </select>
                </FormField>

                {!hayRol && (
                  <p className="admin-span-2" style={{ margin: 0, fontSize: '0.85rem', color: 'var(--text-muted)' }}>
                    Seleccione un rol para completar los datos de la cuenta.
                  </p>
                )}

                {/* 2. Profesional vinculado: sólo para Matrona */}
                {conProfesional && (
                  <FormField
                    etiqueta="Profesional vinculado"
                    htmlFor="usuario-profesional"
                    requerido
                    error={errores.id_profesional}
                    ayuda={
                      profesionales.length === 0
                        ? 'No hay profesionales sin cuenta. Regístrelo primero en el mantenedor de Profesionales.'
                        : 'Ficha de profesional de la matrona. Sus nombres se toman de esta ficha.'
                    }
                    className="admin-span-2"
                  >
                    <select
                      {...propsDeCampo('usuario-profesional', errores.id_profesional)}
                      value={valores.id_profesional}
                      onChange={(e) => elegirProfesional(e.target.value)}
                      style={{ cursor: 'pointer' }}
                    >
                      <option value="">Seleccione un profesional</option>
                      {profesionales.map((p) => (
                        <option key={p.id_profesional} value={String(p.id_profesional)}>
                          {etiquetaProfesional(p)}
                        </option>
                      ))}
                    </select>
                  </FormField>
                )}

                {/* 3. Nombres: bloqueados y autocompletados para Matrona; editables para el resto */}
                {hayRol && (
                  <>
                    <FormField
                      etiqueta="Nombres"
                      htmlFor="usuario-nombres"
                      requerido
                      error={errores.nombres}
                      ayuda={conProfesional ? 'Se obtiene del profesional vinculado.' : undefined}
                    >
                      <input
                        {...propsDeCampo('usuario-nombres', errores.nombres)}
                        type="text"
                        value={valores.nombres}
                        onChange={(e) => setValor('nombres', e.target.value)}
                        maxLength={LARGO_MAXIMO.nombrePersona}
                        placeholder={conProfesional ? 'Seleccione un profesional' : 'Ej: Camila Andrea'}
                        readOnly={conProfesional}
                        tabIndex={conProfesional ? -1 : undefined}
                        style={conProfesional ? estiloBloqueado : undefined}
                      />
                    </FormField>

                    <FormField
                      etiqueta="Apellidos"
                      htmlFor="usuario-apellidos"
                      requerido
                      error={errores.apellidos}
                      ayuda={conProfesional ? 'Se obtiene del profesional vinculado.' : undefined}
                    >
                      <input
                        {...propsDeCampo('usuario-apellidos', errores.apellidos)}
                        type="text"
                        value={valores.apellidos}
                        onChange={(e) => setValor('apellidos', e.target.value)}
                        maxLength={LARGO_MAXIMO.nombrePersona}
                        placeholder={conProfesional ? 'Seleccione un profesional' : 'Ej: Rojas Fuentes'}
                        readOnly={conProfesional}
                        tabIndex={conProfesional ? -1 : undefined}
                        style={conProfesional ? estiloBloqueado : undefined}
                      />
                    </FormField>
                  </>
                )}

                {/* 4. Correo institucional */}
                {formulario.modo === 'crear' && (
                  <div
                    className="admin-span-2"
                    style={{
                      display: 'flex',
                      gap: '0.6rem',
                      padding: '0.75rem 1rem',
                      borderRadius: 'var(--radius-sm)',
                      backgroundColor: 'var(--primary-light)',
                      color: 'var(--primary-dark)',
                      fontSize: '0.85rem',
                    }}
                  >
                    <Mail size={18} style={{ flexShrink: 0 }} />
                    <span>
                      AWS Cognito enviará a este correo una <strong>contraseña temporal</strong> (válida por 7 días). La
                      persona deberá cambiarla en su primer ingreso.
                    </span>
                  </div>
                )}

                <FormField
                  etiqueta="Correo institucional"
                  htmlFor="usuario-email"
                  requerido
                  error={errores.email}
                  ayuda={formulario.modo === 'crear' ? 'Será su usuario para iniciar sesión.' : 'El correo no se puede modificar.'}
                  className="admin-span-2"
                >
                  <input
                    {...propsDeCampo('usuario-email', errores.email)}
                    type="email"
                    value={valores.email}
                    onChange={(e) => setValor('email', e.target.value)}
                    maxLength={LARGO_MAXIMO.email}
                    placeholder="Ej: nombre.apellido@cesfam.cl"
                    disabled={formulario.modo === 'editar'}
                    style={formulario.modo === 'editar' ? estiloBloqueado : undefined}
                  />
                </FormField>
              </div>
            );
          }}
        />
      )}

      {m.porDeshabilitar && (
        <ConfirmDialog
          titulo="¿Deshabilitar usuario?"
          mensaje={
            <>
              <strong>{describirUsuario(m.porDeshabilitar)}</strong> ({m.porDeshabilitar.email}) no podrá iniciar sesión en
              el sistema. Su cuenta y sus registros se conservan y podrá habilitarla nuevamente cuando lo necesite.
            </>
          }
          textoConfirmar="Deshabilitar"
          procesando={m.procesandoId === m.porDeshabilitar[ID_FIELD]}
          onConfirmar={() => m.cambiarEstado(m.porDeshabilitar, false)}
          onCancelar={m.cancelarDeshabilitar}
        />
      )}

      {m.porEliminar && (
        <ConfirmDialog
          titulo="¿Eliminar usuario definitivamente?"
          mensaje={
            <>
              Se eliminará la cuenta de <strong>{describirUsuario(m.porEliminar)}</strong> ({m.porEliminar.email}) del sistema y
              de AWS Cognito, junto con sus plantillas de anamnesis. <strong>Esta acción no se puede deshacer.</strong>
              {m.porEliminar.profesional && ' Su ficha de profesional se conserva, sin cuenta vinculada.'}
              {m.porEliminar.paciente && ' Su ficha clínica de paciente se conserva intacta, sin acceso al portal.'} Si sólo quiere
              impedir el acceso, use Deshabilitar.
            </>
          }
          textoConfirmar="Eliminar definitivamente"
          procesando={m.procesandoId === m.porEliminar[ID_FIELD]}
          onConfirmar={async () => {
            // Al eliminar una cuenta, su profesional vuelve a quedar disponible para vincular.
            if (await m.eliminar(m.porEliminar)) cargarOpciones();
          }}
          onCancelar={m.cancelarEliminar}
        />
      )}

      {modalPaciente && (
        <div
          className="fixed inset-0 z-50 bg-slate-900/50 backdrop-blur-xs flex items-center justify-center p-4"
          role="dialog"
          aria-modal="true"
        >
          <div className="bg-white rounded-2xl shadow-2xl border border-slate-200 max-w-lg w-full p-6 space-y-4">
            <div className="flex items-center justify-between border-b border-slate-100 pb-3">
              <div>
                <h3 className="text-lg font-bold text-slate-900">Habilitar acceso a paciente</h3>
                <p className="text-xs text-slate-500">
                  Crea una cuenta con rol Paciente en Cognito y la vincula a su ficha clínica.
                </p>
              </div>
              <button
                type="button"
                onClick={() => setModalPaciente(false)}
                className="text-slate-400 hover:text-slate-600 text-lg font-bold px-2 cursor-pointer"
                aria-label="Cerrar"
              >
                ×
              </button>
            </div>

            {errorModalPaciente && (
              <div className="rounded-xl border border-rose-200 bg-rose-50 px-3.5 py-2.5 text-xs font-medium text-rose-700">
                {errorModalPaciente}
              </div>
            )}

            <form onSubmit={guardarAccesoPaciente} className="space-y-4">
              <div>
                <label htmlFor="buscar-pac-portal" className="block text-xs font-bold text-slate-600 uppercase mb-1">
                  Buscar paciente sin cuenta (RUT o nombre)
                </label>
                <div className="flex gap-2">
                  <input
                    id="buscar-pac-portal"
                    type="text"
                    value={busquedaPaciente}
                    onChange={(e) => setBusquedaPaciente(e.target.value)}
                    placeholder="Ej: 18.234.567-8 o María..."
                    className="flex-1 px-3 py-2 text-sm border border-slate-300 rounded-xl focus:outline-none focus:ring-2 focus:ring-sky-500"
                  />
                  <button
                    type="button"
                    onClick={() => cargarPacientesSinCuenta(busquedaPaciente)}
                    disabled={cargandoPacientes}
                    className="px-3.5 py-2 rounded-xl text-xs font-semibold bg-slate-100 hover:bg-slate-200 text-slate-700 cursor-pointer"
                  >
                    {cargandoPacientes ? 'Buscando...' : 'Buscar'}
                  </button>
                </div>
              </div>

              <div>
                <label htmlFor="select-pac-portal" className="block text-xs font-bold text-slate-600 uppercase mb-1">
                  Paciente *
                </label>
                <select
                  id="select-pac-portal"
                  value={pacienteSeleccionado}
                  onChange={(e) => elegirPacienteModal(e.target.value)}
                  required
                  className="w-full px-3 py-2.5 text-sm border border-slate-300 rounded-xl bg-white focus:outline-none focus:ring-2 focus:ring-sky-500"
                >
                  <option value="">
                    {cargandoPacientes
                      ? 'Cargando pacientes...'
                      : pacientesDisponibles.length === 0
                      ? 'No se encontraron pacientes sin cuenta'
                      : 'Seleccione un paciente'}
                  </option>
                  {pacientesDisponibles.map((p) => (
                    <option key={p.id_paciente} value={String(p.id_paciente)}>
                      {p.nombres} {p.apellidos} · {p.rut}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label htmlFor="email-pac-portal" className="block text-xs font-bold text-slate-600 uppercase mb-1">
                  Correo electrónico de ingreso *
                </label>
                <input
                  id="email-pac-portal"
                  type="email"
                  value={emailPaciente}
                  onChange={(e) => setEmailPaciente(e.target.value)}
                  placeholder="paciente@ejemplo.cl"
                  required
                  className="w-full px-3 py-2.5 text-sm border border-slate-300 rounded-xl focus:outline-none focus:ring-2 focus:ring-sky-500"
                />
                <p className="text-[11px] text-slate-500 mt-1">
                  AWS Cognito enviará una contraseña temporal a este correo (válida por 7 días).
                </p>
              </div>

              <div className="flex justify-end gap-2 pt-2">
                <button
                  type="button"
                  disabled={guardandoPaciente}
                  onClick={() => setModalPaciente(false)}
                  className="px-4 py-2 rounded-xl text-sm font-semibold text-slate-700 bg-slate-100 hover:bg-slate-200 cursor-pointer"
                >
                  Cancelar
                </button>
                <button
                  type="submit"
                  disabled={guardandoPaciente}
                  className="px-4 py-2 rounded-xl text-sm font-semibold text-white bg-[#00a0df] hover:bg-sky-700 cursor-pointer disabled:opacity-60"
                >
                  {guardandoPaciente ? 'Habilitando...' : 'Habilitar acceso'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </>
  );
}

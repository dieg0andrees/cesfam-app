import { useEffect, useMemo, useState } from 'react';
import profesionalesService from '../../services/admin/profesionalesService';
import especialidadesService from '../../services/admin/especialidadesService';
import { obtenerMensajeError } from '../../services/admin/errores';
import useMantenedor from '../../hooks/useMantenedor';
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
import CampoActivo from '../../components/admin/CampoActivo';
import FormField from '../../components/admin/FormField';
import { propsDeCampo } from '../../components/admin/propsDeCampo';
import { OPCIONES_SITUACION, coincideSituacion, opcionesConTodos } from '../../utils/adminFiltros';
import {
  LARGO_MAXIMO,
  formatearRut,
  validarLargoMaximo,
  validarRequerido,
  validarRut,
} from '../../utils/validators';

const ID_FIELD = 'id_profesional';
const CAMPOS_BUSQUEDA = ['rut', 'nombres', 'apellidos'];
const FILTROS_INICIALES = { especialidad: 'todos', situacion: 'todos' };
const VALORES_NUEVO = { rut: '', nombres: '', apellidos: '', especialidad_id: '', activo: true };

const aplicarFiltros = (item, filtros) =>
  (filtros.especialidad === 'todos' || String(item.especialidad_id) === filtros.especialidad) &&
  coincideSituacion(item, filtros.situacion);

const validarEdicion = (v) => ({
  nombres: validarRequerido(v.nombres) || validarLargoMaximo(v.nombres, LARGO_MAXIMO.nombrePersona),
  apellidos: validarRequerido(v.apellidos) || validarLargoMaximo(v.apellidos, LARGO_MAXIMO.nombrePersona),
  especialidad_id: validarRequerido(v.especialidad_id),
});

// El RUT sólo se valida al crear: al editar no se modifica, y registros antiguos
// podrían tener un dígito verificador inválido que impediría guardar otros cambios.
const validarCreacion = (v) => ({
  rut: validarRequerido(v.rut) || validarRut(v.rut),
  ...validarEdicion(v),
});

// El RUT no se modifica al editar: identifica a la persona y se vinculará a su cuenta de usuario.
const prepararDatos = (v, modo) => ({
  ...(modo === 'crear' && { rut: formatearRut(v.rut.trim()), activo: v.activo }),
  nombres: v.nombres.trim(),
  apellidos: v.apellidos.trim(),
  especialidad_id: Number(v.especialidad_id),
});

const nombreCompleto = (p) => `${p.nombres} ${p.apellidos}`;

export default function ProfesionalesPage() {
  const { mostrarError } = useToast();
  const m = useMantenedor({
    servicio: profesionalesService,
    idField: ID_FIELD,
    entidad: 'Profesional',
    describir: nombreCompleto,
    camposBusqueda: CAMPOS_BUSQUEDA,
    filtrosIniciales: FILTROS_INICIALES,
    aplicarFiltros,
  });
  const { lista, formulario } = m;

  // Catálogo de especialidades para el filtro, el listado y el formulario.
  const [especialidades, setEspecialidades] = useState([]);

  useEffect(() => {
    especialidadesService
      .listar()
      .then(setEspecialidades)
      .catch((error) => mostrarError(obtenerMensajeError(error, 'No fue posible cargar las especialidades.')));
  }, [mostrarError]);

  const nombrePorId = useMemo(
    () => Object.fromEntries(especialidades.map((e) => [e.id_especialidad, e.nombre])),
    [especialidades]
  );

  const opcionesFiltroEspecialidad = opcionesConTodos(
    especialidades.map((e) => ({ valor: String(e.id_especialidad), etiqueta: e.nombre })),
    'Todas las especialidades'
  );

  // En el formulario solo se ofrecen las activas, más la actual del registro si fue deshabilitada.
  const opcionesFormulario = (idActual) =>
    especialidades.filter((e) => e.activo || e.id_especialidad === Number(idActual));

  const columnas = [
    {
      clave: 'rut',
      encabezado: 'RUT',
      ancho: '140px',
      render: (fila) => <span style={{ fontFamily: 'monospace', fontSize: '0.875rem', whiteSpace: 'nowrap' }}>{fila.rut}</span>,
    },
    {
      clave: 'nombres',
      encabezado: 'Nombre',
      render: (fila) => <strong style={{ color: 'var(--text-main)', fontSize: '0.95rem' }}>{nombreCompleto(fila)}</strong>,
    },
    {
      clave: 'especialidad_id',
      encabezado: 'Especialidad',
      ancho: '200px',
      render: (fila) =>
        nombrePorId[fila.especialidad_id] ? (
          <Chip>{nombrePorId[fila.especialidad_id]}</Chip>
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
          nombre={nombreCompleto(fila)}
          activo={fila.activo}
          procesando={m.procesandoId === fila[ID_FIELD]}
          onEditar={() => m.abrirEditar(fila)}
          onDeshabilitar={() => m.pedirDeshabilitar(fila)}
          onHabilitar={() => m.cambiarEstado(fila, true)}
          onEliminar={() => m.pedirEliminar(fila)}
        />
      ),
    },
  ];

  return (
    <>
      <PageHeader
        titulo="Profesionales de matronería"
        subtitulo="Profesionales que atienden en el programa materno-infantil del CESFAM."
        textoAgregar="Agregar profesional"
        onAgregar={m.abrirCrear}
      />

      <SearchFilterBar
        id="profesionales"
        busqueda={lista.busqueda}
        onBusquedaChange={lista.setBusqueda}
        etiquetaBusqueda="Buscar por RUT, nombres o apellidos"
        placeholder="Ej: 15.234.876-2, Rojas..."
        filtros={[
          { clave: 'especialidad', etiqueta: 'Especialidad', valor: lista.filtros.especialidad, opciones: opcionesFiltroEspecialidad },
          { clave: 'situacion', etiqueta: 'Situación', valor: lista.filtros.situacion, opciones: OPCIONES_SITUACION },
        ]}
        onFiltroChange={lista.setFiltro}
        onLimpiar={lista.limpiarFiltros}
      />

      <DataTable
        titulo="Profesionales registrados"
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
            etiquetaItems="profesionales"
          />
        }
      />

      {formulario && (
        <EntityFormModal
          modo={formulario.modo}
          titulo={formulario.modo === 'crear' ? 'Registrar profesional' : 'Modificar profesional'}
          valoresIniciales={
            formulario.modo === 'crear'
              ? VALORES_NUEVO
              : {
                  rut: formulario.registro.rut,
                  nombres: formulario.registro.nombres,
                  apellidos: formulario.registro.apellidos,
                  especialidad_id: formulario.registro.especialidad_id ? String(formulario.registro.especialidad_id) : '',
                  activo: formulario.registro.activo,
                }
          }
          validar={formulario.modo === 'crear' ? validarCreacion : validarEdicion}
          onGuardar={(valores) => m.guardar(prepararDatos(valores, formulario.modo))}
          onCerrar={m.cerrarFormulario}
          renderCampos={({ valores, errores, setValor }) => (
            <div className="admin-form-grid">
              <FormField
                etiqueta="RUT"
                htmlFor="profesional-rut"
                requerido
                error={errores.rut}
                ayuda={formulario.modo === 'crear' ? 'Con dígito verificador. Ej: 15.234.876-2' : 'El RUT no se puede modificar.'}
              >
                <input
                  {...propsDeCampo('profesional-rut', errores.rut)}
                  type="text"
                  value={valores.rut}
                  onChange={(e) => setValor('rut', e.target.value)}
                  onBlur={() => !validarRut(valores.rut) && valores.rut && setValor('rut', formatearRut(valores.rut))}
                  maxLength={12}
                  placeholder="Ej: 15.234.876-2"
                  disabled={formulario.modo === 'editar'}
                  style={formulario.modo === 'editar' ? { backgroundColor: '#f1f5f9', cursor: 'not-allowed' } : undefined}
                  autoFocus={formulario.modo === 'crear'}
                />
              </FormField>

              <FormField etiqueta="Especialidad" htmlFor="profesional-especialidad" requerido error={errores.especialidad_id}>
                <select
                  {...propsDeCampo('profesional-especialidad', errores.especialidad_id)}
                  value={valores.especialidad_id}
                  onChange={(e) => setValor('especialidad_id', e.target.value)}
                  style={{ cursor: 'pointer' }}
                >
                  <option value="">Seleccione una especialidad</option>
                  {opcionesFormulario(valores.especialidad_id).map((e) => (
                    <option key={e.id_especialidad} value={String(e.id_especialidad)}>
                      {e.nombre}
                      {!e.activo ? ' (deshabilitada)' : ''}
                    </option>
                  ))}
                </select>
              </FormField>

              <FormField
                etiqueta="Nombres"
                htmlFor="profesional-nombres"
                requerido
                error={errores.nombres}
              >
                <input
                  {...propsDeCampo('profesional-nombres', errores.nombres)}
                  type="text"
                  value={valores.nombres}
                  onChange={(e) => setValor('nombres', e.target.value)}
                  maxLength={LARGO_MAXIMO.nombrePersona}
                  placeholder="Ej: Camila Andrea"
                  autoFocus={formulario.modo === 'editar'}
                />
              </FormField>

              <FormField
                etiqueta="Apellidos"
                htmlFor="profesional-apellidos"
                requerido
                error={errores.apellidos}
              >
                <input
                  {...propsDeCampo('profesional-apellidos', errores.apellidos)}
                  type="text"
                  value={valores.apellidos}
                  onChange={(e) => setValor('apellidos', e.target.value)}
                  maxLength={LARGO_MAXIMO.nombrePersona}
                  placeholder="Ej: Rojas Fuentes"
                />
              </FormField>

              <CampoActivo
                modo={formulario.modo}
                activo={valores.activo}
                onChange={(activo) => setValor('activo', activo)}
                etiqueta="Habilitado para recibir citas"
              />
            </div>
          )}
        />
      )}

      {m.porDeshabilitar && (
        <ConfirmDialog
          titulo="¿Deshabilitar profesional?"
          mensaje={
            <>
              <strong>{nombreCompleto(m.porDeshabilitar)}</strong> dejará de estar disponible para agendarle citas.
              Su historial de atenciones se conserva y podrá habilitarlo nuevamente cuando lo necesite.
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
          titulo="¿Eliminar profesional definitivamente?"
          mensaje={
            <>
              Se eliminará a <strong>{nombreCompleto(m.porEliminar)}</strong> ({m.porEliminar.rut}) del sistema.
              {m.porEliminar.id_usuario && ' También se eliminará su cuenta de usuario (ya no podrá iniciar sesión).'}{' '}
              <strong>Esta acción no se puede deshacer.</strong> Si tiene citas registradas no se podrá eliminar, para no
              perder su historial clínico: en ese caso, deshabilítelo.
            </>
          }
          textoConfirmar="Eliminar definitivamente"
          procesando={m.procesandoId === m.porEliminar[ID_FIELD]}
          onConfirmar={() => m.eliminar(m.porEliminar)}
          onCancelar={m.cancelarEliminar}
        />
      )}
    </>
  );
}

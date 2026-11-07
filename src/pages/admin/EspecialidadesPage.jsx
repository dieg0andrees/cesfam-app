import especialidadesService from '../../services/admin/especialidadesService';
import useMantenedor from '../../hooks/useMantenedor';
import PageHeader from '../../components/admin/PageHeader';
import DataTable from '../../components/admin/DataTable';
import SearchFilterBar from '../../components/admin/SearchFilterBar';
import Pagination from '../../components/admin/Pagination';
import EntityFormModal from '../../components/admin/EntityFormModal';
import ConfirmDialog from '../../components/admin/ConfirmDialog';
import StatusBadge from '../../components/admin/StatusBadge';
import RowActions from '../../components/admin/RowActions';
import CampoActivo from '../../components/admin/CampoActivo';
import FormField from '../../components/admin/FormField';
import { propsDeCampo } from '../../components/admin/propsDeCampo';
import { OPCIONES_SITUACION, coincideSituacion } from '../../utils/adminFiltros';
import { LARGO_MAXIMO, validarLargoMaximo, validarRequerido } from '../../utils/validators';

const ID_FIELD = 'id_especialidad';
const CAMPOS_BUSQUEDA = ['nombre', 'descripcion'];
const FILTROS_INICIALES = { situacion: 'todos' };
const VALORES_NUEVO = { nombre: '', descripcion: '', activo: true };

const aplicarFiltros = (item, filtros) => coincideSituacion(item, filtros.situacion);

const validar = (v) => ({
  nombre: validarRequerido(v.nombre) || validarLargoMaximo(v.nombre, LARGO_MAXIMO.nombre),
  descripcion: validarLargoMaximo(v.descripcion, LARGO_MAXIMO.descripcion),
});

const prepararDatos = (v, modo) => ({
  nombre: v.nombre.trim(),
  descripcion: v.descripcion.trim(),
  ...(modo === 'crear' && { activo: v.activo }),
});

export default function EspecialidadesPage() {
  const m = useMantenedor({
    servicio: especialidadesService,
    idField: ID_FIELD,
    entidad: 'Especialidad',
    femenino: true,
    camposBusqueda: CAMPOS_BUSQUEDA,
    filtrosIniciales: FILTROS_INICIALES,
    aplicarFiltros,
  });
  const { lista, formulario } = m;

  const columnas = [
    {
      clave: 'nombre',
      encabezado: 'Especialidad',
      ancho: '220px',
      render: (fila) => <strong style={{ color: 'var(--text-main)', fontSize: '0.95rem' }}>{fila.nombre}</strong>,
    },
    {
      clave: 'descripcion',
      encabezado: 'Descripción',
      render: (fila) =>
        fila.descripcion ? (
          <span style={{ fontSize: '0.875rem' }}>{fila.descripcion}</span>
        ) : (
          <span style={{ fontSize: '0.85rem', color: 'var(--text-muted)' }}>Sin descripción</span>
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
      ancho: '250px',
      alineacion: 'center',
      render: (fila) => (
        <RowActions
          nombre={fila.nombre}
          activo={fila.activo}
          procesando={m.procesandoId === fila[ID_FIELD]}
          onEditar={() => m.abrirEditar(fila)}
          onDeshabilitar={() => m.pedirDeshabilitar(fila)}
          onHabilitar={() => m.cambiarEstado(fila, true)}
        />
      ),
    },
  ];

  return (
    <>
      <PageHeader
        titulo="Especialidades médicas"
        subtitulo="Especialidades que se asignan a los profesionales del CESFAM."
        textoAgregar="Agregar especialidad"
        onAgregar={m.abrirCrear}
      />

      <SearchFilterBar
        id="especialidades"
        busqueda={lista.busqueda}
        onBusquedaChange={lista.setBusqueda}
        etiquetaBusqueda="Buscar por nombre o descripción"
        placeholder="Ej: Matronería, Nutrición..."
        filtros={[{ clave: 'situacion', etiqueta: 'Situación', valor: lista.filtros.situacion, opciones: OPCIONES_SITUACION }]}
        onFiltroChange={lista.setFiltro}
        onLimpiar={lista.limpiarFiltros}
      />

      <DataTable
        titulo="Especialidades registradas"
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
            etiquetaItems="especialidades"
          />
        }
      />

      {formulario && (
        <EntityFormModal
          modo={formulario.modo}
          titulo={formulario.modo === 'crear' ? 'Registrar especialidad' : 'Modificar especialidad'}
          valoresIniciales={
            formulario.modo === 'crear'
              ? VALORES_NUEVO
              : {
                  nombre: formulario.registro.nombre,
                  descripcion: formulario.registro.descripcion ?? '',
                  activo: formulario.registro.activo,
                }
          }
          validar={validar}
          onGuardar={(valores) => m.guardar(prepararDatos(valores, formulario.modo))}
          onCerrar={m.cerrarFormulario}
          renderCampos={({ valores, errores, setValor }) => (
            <div className="admin-form-grid">
              <FormField
                etiqueta="Nombre"
                htmlFor="especialidad-nombre"
                requerido
                error={errores.nombre}
                ayuda={`Máximo ${LARGO_MAXIMO.nombre} caracteres.`}
                className="admin-span-2"
              >
                <input
                  {...propsDeCampo('especialidad-nombre', errores.nombre)}
                  type="text"
                  value={valores.nombre}
                  onChange={(e) => setValor('nombre', e.target.value)}
                  maxLength={LARGO_MAXIMO.nombre}
                  placeholder="Ej: Matronería"
                  autoFocus
                />
              </FormField>

              <FormField
                etiqueta="Descripción"
                htmlFor="especialidad-descripcion"
                error={errores.descripcion}
                ayuda="Opcional."
                className="admin-span-2"
              >
                <textarea
                  {...propsDeCampo('especialidad-descripcion', errores.descripcion)}
                  rows={3}
                  maxLength={LARGO_MAXIMO.descripcion}
                  value={valores.descripcion}
                  onChange={(e) => setValor('descripcion', e.target.value)}
                  placeholder="Ej: Control prenatal, puerperio, salud sexual y reproductiva."
                  style={{ resize: 'vertical' }}
                />
              </FormField>

              <CampoActivo
                modo={formulario.modo}
                activo={valores.activo}
                onChange={(activo) => setValor('activo', activo)}
                etiqueta="Habilitada para asignarse a profesionales"
              />
            </div>
          )}
        />
      )}

      {m.porDeshabilitar && (
        <ConfirmDialog
          titulo="¿Deshabilitar especialidad?"
          mensaje={
            <>
              La especialidad <strong>"{m.porDeshabilitar.nombre}"</strong> dejará de estar disponible para asignarse a
              profesionales. Los profesionales que ya la tienen la conservan y podrá habilitarla nuevamente cuando lo necesite.
            </>
          }
          textoConfirmar="Deshabilitar"
          procesando={m.procesandoId === m.porDeshabilitar[ID_FIELD]}
          onConfirmar={() => m.cambiarEstado(m.porDeshabilitar, false)}
          onCancelar={m.cancelarDeshabilitar}
        />
      )}
    </>
  );
}

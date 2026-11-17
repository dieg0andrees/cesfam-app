import destinosDerivacionService, { TIPOS_DESTINO } from '../../services/admin/destinosDerivacionService';
import useMantenedor from '../../hooks/useMantenedor';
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
import {
  OPCIONES_SITUACION,
  coincideSituacion,
  etiquetaDe,
  opcionesConTodos,
} from '../../utils/adminFiltros';
import { LARGO_MAXIMO, validarLargoMaximo, validarRequerido } from '../../utils/validators';

const ID_FIELD = 'id_destino';
const CAMPOS_BUSQUEDA = ['nombre'];
const FILTROS_INICIALES = { tipo: 'todos', situacion: 'todos' };
const OPCIONES_TIPO = opcionesConTodos(TIPOS_DESTINO, 'Todos los tipos');
const VALORES_NUEVO = { nombre: '', tipo: '', activo: true };

const aplicarFiltros = (item, filtros) =>
  (filtros.tipo === 'todos' || item.tipo === filtros.tipo) && coincideSituacion(item, filtros.situacion);

const validar = (v) => ({
  nombre: validarRequerido(v.nombre) || validarLargoMaximo(v.nombre, LARGO_MAXIMO.nombre),
  tipo: validarRequerido(v.tipo),
});

const prepararDatos = (v, modo) => ({
  nombre: v.nombre.trim(),
  tipo: v.tipo,
  ...(modo === 'crear' && { activo: v.activo }),
});

export default function DestinosDerivacionPage() {
  const m = useMantenedor({
    servicio: destinosDerivacionService,
    idField: ID_FIELD,
    entidad: 'Destino de derivación',
    camposBusqueda: CAMPOS_BUSQUEDA,
    filtrosIniciales: FILTROS_INICIALES,
    aplicarFiltros,
  });
  const { lista, formulario } = m;

  const columnas = [
    {
      clave: 'nombre',
      encabezado: 'Destino',
      render: (fila) => <strong style={{ color: 'var(--text-main)', fontSize: '0.95rem' }}>{fila.nombre}</strong>,
    },
    {
      clave: 'tipo',
      encabezado: 'Tipo',
      ancho: '240px',
      render: (fila) => <Chip>{etiquetaDe(TIPOS_DESTINO, fila.tipo)}</Chip>,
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
        titulo="Destinos de derivación"
        subtitulo="Servicios y centros a los que la matrona puede derivar a la paciente desde la consulta."
        textoAgregar="Agregar destino"
        onAgregar={m.abrirCrear}
      />

      <SearchFilterBar
        id="destinos-derivacion"
        busqueda={lista.busqueda}
        onBusquedaChange={lista.setBusqueda}
        etiquetaBusqueda="Buscar por nombre"
        placeholder="Ej: Nutrición, ARO..."
        filtros={[
          { clave: 'tipo', etiqueta: 'Tipo', valor: lista.filtros.tipo, opciones: OPCIONES_TIPO },
          { clave: 'situacion', etiqueta: 'Situación', valor: lista.filtros.situacion, opciones: OPCIONES_SITUACION },
        ]}
        onFiltroChange={lista.setFiltro}
        onLimpiar={lista.limpiarFiltros}
      />

      <DataTable
        titulo="Destinos registrados"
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
            etiquetaItems="destinos"
          />
        }
      />

      {formulario && (
        <EntityFormModal
          modo={formulario.modo}
          titulo={formulario.modo === 'crear' ? 'Registrar destino de derivación' : 'Modificar destino de derivación'}
          valoresIniciales={
            formulario.modo === 'crear'
              ? VALORES_NUEVO
              : { nombre: formulario.registro.nombre, tipo: formulario.registro.tipo, activo: formulario.registro.activo }
          }
          validar={validar}
          onGuardar={(valores) => m.guardar(prepararDatos(valores, formulario.modo))}
          onCerrar={m.cerrarFormulario}
          renderCampos={({ valores, errores, setValor }) => (
            <div className="admin-form-grid">
              <FormField
                etiqueta="Nombre"
                htmlFor="destino-nombre"
                requerido
                error={errores.nombre}
                ayuda={`Máximo ${LARGO_MAXIMO.nombre} caracteres.`}
              >
                <input
                  {...propsDeCampo('destino-nombre', errores.nombre)}
                  type="text"
                  value={valores.nombre}
                  onChange={(e) => setValor('nombre', e.target.value)}
                  maxLength={LARGO_MAXIMO.nombre}
                  placeholder="Ej: Alto Riesgo Obstétrico (ARO)"
                  autoFocus
                />
              </FormField>

              <FormField etiqueta="Tipo" htmlFor="destino-tipo" requerido error={errores.tipo}>
                <select
                  {...propsDeCampo('destino-tipo', errores.tipo)}
                  value={valores.tipo}
                  onChange={(e) => setValor('tipo', e.target.value)}
                  style={{ cursor: 'pointer' }}
                >
                  <option value="">Seleccione un tipo</option>
                  {TIPOS_DESTINO.map((t) => (
                    <option key={t.valor} value={t.valor}>
                      {t.etiqueta}
                    </option>
                  ))}
                </select>
              </FormField>

              <CampoActivo
                modo={formulario.modo}
                activo={valores.activo}
                onChange={(activo) => setValor('activo', activo)}
                etiqueta="Disponible para derivar en la consulta"
              />
            </div>
          )}
        />
      )}

      {m.porDeshabilitar && (
        <ConfirmDialog
          titulo="¿Deshabilitar destino de derivación?"
          mensaje={
            <>
              <strong>"{m.porDeshabilitar.nombre}"</strong> dejará de ofrecerse al derivar en la consulta. Las derivaciones ya
              registradas se conservan y podrá habilitarlo nuevamente cuando lo necesite.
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

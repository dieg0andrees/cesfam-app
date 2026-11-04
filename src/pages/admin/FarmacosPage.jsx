import farmacosService, { CATEGORIAS_FARMACO, VIAS_ADMINISTRACION } from '../../services/admin/farmacosService';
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
import {
  LARGO_MAXIMO,
  validarCodigo,
  validarLargoMaximo,
  validarRequerido,
} from '../../utils/validators';

const ID_FIELD = 'id_farmaco';
const CAMPOS_BUSQUEDA = ['nombre', 'codigo_interno', 'codigo_minsal', 'presentacion'];
const FILTROS_INICIALES = { categoria: 'todos', via: 'todos', situacion: 'todos' };
const OPCIONES_CATEGORIA = opcionesConTodos(CATEGORIAS_FARMACO, 'Todas las categorías');
const OPCIONES_VIA = opcionesConTodos(VIAS_ADMINISTRACION, 'Todas las vías');
const VALORES_NUEVO = {
  codigo_interno: '',
  codigo_minsal: '',
  nombre: '',
  categoria: '',
  via: '',
  presentacion: '',
  activo: true,
};

const aplicarFiltros = (item, filtros) =>
  (filtros.categoria === 'todos' || item.categoria === filtros.categoria) &&
  (filtros.via === 'todos' || item.via === filtros.via) &&
  coincideSituacion(item, filtros.situacion);

const validarCodigoCompleto = (valor) =>
  validarRequerido(valor) || validarLargoMaximo(valor, LARGO_MAXIMO.codigo) || validarCodigo(valor);

const validar = (v) => ({
  codigo_interno: validarCodigoCompleto(v.codigo_interno),
  codigo_minsal: validarCodigoCompleto(v.codigo_minsal),
  nombre: validarRequerido(v.nombre) || validarLargoMaximo(v.nombre, LARGO_MAXIMO.nombreFarmaco),
  categoria: validarRequerido(v.categoria),
  via: validarRequerido(v.via),
  presentacion: validarRequerido(v.presentacion) || validarLargoMaximo(v.presentacion, LARGO_MAXIMO.presentacion),
});

const prepararDatos = (v, modo) => ({
  codigo_interno: v.codigo_interno.trim().toUpperCase(),
  codigo_minsal: v.codigo_minsal.trim().toUpperCase(),
  nombre: v.nombre.trim(),
  categoria: v.categoria,
  via: v.via,
  presentacion: v.presentacion.trim(),
  ...(modo === 'crear' && { activo: v.activo }),
});

export default function FarmacosPage() {
  const m = useMantenedor({
    servicio: farmacosService,
    idField: ID_FIELD,
    entidad: 'Fármaco',
    camposBusqueda: CAMPOS_BUSQUEDA,
    filtrosIniciales: FILTROS_INICIALES,
    aplicarFiltros,
  });
  const { lista, formulario } = m;

  const columnas = [
    {
      clave: 'codigo_interno',
      encabezado: 'Código',
      ancho: '110px',
      render: (fila) => <Chip variante="codigo">{fila.codigo_interno}</Chip>,
    },
    {
      clave: 'nombre',
      encabezado: 'Nombre / Principio activo',
      render: (fila) => (
        <div style={{ display: 'flex', flexDirection: 'column' }}>
          <strong style={{ color: 'var(--text-main)', fontSize: '0.95rem' }}>{fila.nombre}</strong>
          <span style={{ fontSize: '0.75rem', color: 'var(--text-muted)' }}>Código MINSAL: {fila.codigo_minsal}</span>
        </div>
      ),
    },
    {
      clave: 'categoria',
      encabezado: 'Categoría clínica',
      render: (fila) => <Chip>{etiquetaDe(CATEGORIAS_FARMACO, fila.categoria)}</Chip>,
    },
    {
      clave: 'presentacion',
      encabezado: 'Presentación y vía',
      render: (fila) => (
        <div style={{ display: 'flex', flexDirection: 'column', fontSize: '0.85rem' }}>
          <span>{fila.presentacion}</span>
          <span style={{ fontSize: '0.75rem', color: 'var(--text-muted)', fontWeight: 600 }}>
            Vía: {etiquetaDe(VIAS_ADMINISTRACION, fila.via)}
          </span>
        </div>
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
        titulo="Fármacos"
        subtitulo="Catálogo de medicamentos disponibles para prescripción en el CESFAM."
        textoAgregar="Agregar fármaco"
        onAgregar={m.abrirCrear}
      />

      <SearchFilterBar
        id="farmacos"
        busqueda={lista.busqueda}
        onBusquedaChange={lista.setBusqueda}
        etiquetaBusqueda="Buscar por nombre, código o presentación"
        placeholder="Ej: Ácido fólico, MED-001, MIN-77012..."
        filtros={[
          { clave: 'categoria', etiqueta: 'Categoría', valor: lista.filtros.categoria, opciones: OPCIONES_CATEGORIA },
          { clave: 'via', etiqueta: 'Vía', valor: lista.filtros.via, opciones: OPCIONES_VIA },
          { clave: 'situacion', etiqueta: 'Situación', valor: lista.filtros.situacion, opciones: OPCIONES_SITUACION },
        ]}
        onFiltroChange={lista.setFiltro}
        onLimpiar={lista.limpiarFiltros}
      />

      <DataTable
        titulo="Fármacos registrados"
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
            etiquetaItems="fármacos"
          />
        }
      />

      {formulario && (
        <EntityFormModal
          modo={formulario.modo}
          titulo={formulario.modo === 'crear' ? 'Registrar fármaco' : 'Modificar fármaco'}
          valoresIniciales={
            formulario.modo === 'crear'
              ? VALORES_NUEVO
              : {
                  codigo_interno: formulario.registro.codigo_interno,
                  codigo_minsal: formulario.registro.codigo_minsal,
                  nombre: formulario.registro.nombre,
                  categoria: formulario.registro.categoria,
                  via: formulario.registro.via,
                  presentacion: formulario.registro.presentacion,
                  activo: formulario.registro.activo,
                }
          }
          validar={validar}
          onGuardar={(valores) => m.guardar(prepararDatos(valores, formulario.modo))}
          onCerrar={m.cerrarFormulario}
          renderCampos={({ valores, errores, setValor }) => (
            <div className="admin-form-grid">
              <FormField
                etiqueta="Código interno"
                htmlFor="farmaco-codigo-interno"
                requerido
                error={errores.codigo_interno}
                ayuda="Letras, números y guiones."
              >
                <input
                  {...propsDeCampo('farmaco-codigo-interno', errores.codigo_interno)}
                  type="text"
                  value={valores.codigo_interno}
                  onChange={(e) => setValor('codigo_interno', e.target.value)}
                  maxLength={LARGO_MAXIMO.codigo}
                  placeholder="Ej: MED-012"
                  style={{ textTransform: 'uppercase' }}
                  autoFocus
                />
              </FormField>

              <FormField
                etiqueta="Código MINSAL"
                htmlFor="farmaco-codigo-minsal"
                requerido
                error={errores.codigo_minsal}
                ayuda="Letras, números y guiones."
              >
                <input
                  {...propsDeCampo('farmaco-codigo-minsal', errores.codigo_minsal)}
                  type="text"
                  value={valores.codigo_minsal}
                  onChange={(e) => setValor('codigo_minsal', e.target.value)}
                  maxLength={LARGO_MAXIMO.codigo}
                  placeholder="Ej: MIN-77012"
                  style={{ textTransform: 'uppercase' }}
                />
              </FormField>

              <FormField
                etiqueta="Nombre / Principio activo"
                htmlFor="farmaco-nombre"
                requerido
                error={errores.nombre}
                ayuda={`Incluya la concentración. Máximo ${LARGO_MAXIMO.nombreFarmaco} caracteres.`}
                className="admin-span-2"
              >
                <input
                  {...propsDeCampo('farmaco-nombre', errores.nombre)}
                  type="text"
                  value={valores.nombre}
                  onChange={(e) => setValor('nombre', e.target.value)}
                  maxLength={LARGO_MAXIMO.nombreFarmaco}
                  placeholder="Ej: Ácido fólico 1 mg"
                />
              </FormField>

              <FormField etiqueta="Categoría clínica" htmlFor="farmaco-categoria" requerido error={errores.categoria}>
                <select
                  {...propsDeCampo('farmaco-categoria', errores.categoria)}
                  value={valores.categoria}
                  onChange={(e) => setValor('categoria', e.target.value)}
                  style={{ cursor: 'pointer' }}
                >
                  <option value="">Seleccione una categoría</option>
                  {CATEGORIAS_FARMACO.map((c) => (
                    <option key={c.valor} value={c.valor}>
                      {c.etiqueta}
                    </option>
                  ))}
                </select>
              </FormField>

              <FormField etiqueta="Vía de administración" htmlFor="farmaco-via" requerido error={errores.via}>
                <select
                  {...propsDeCampo('farmaco-via', errores.via)}
                  value={valores.via}
                  onChange={(e) => setValor('via', e.target.value)}
                  style={{ cursor: 'pointer' }}
                >
                  <option value="">Seleccione una vía</option>
                  {VIAS_ADMINISTRACION.map((v) => (
                    <option key={v.valor} value={v.valor}>
                      {v.etiqueta}
                    </option>
                  ))}
                </select>
              </FormField>

              <FormField
                etiqueta="Presentación"
                htmlFor="farmaco-presentacion"
                requerido
                error={errores.presentacion}
                className="admin-span-2"
              >
                <input
                  {...propsDeCampo('farmaco-presentacion', errores.presentacion)}
                  type="text"
                  value={valores.presentacion}
                  onChange={(e) => setValor('presentacion', e.target.value)}
                  maxLength={LARGO_MAXIMO.presentacion}
                  placeholder="Ej: Comprimidos recubiertos"
                />
              </FormField>

              <CampoActivo
                modo={formulario.modo}
                activo={valores.activo}
                onChange={(activo) => setValor('activo', activo)}
                etiqueta="Disponible para prescripción"
              />
            </div>
          )}
        />
      )}

      {m.porDeshabilitar && (
        <ConfirmDialog
          titulo="¿Deshabilitar fármaco?"
          mensaje={
            <>
              El fármaco <strong>"{m.porDeshabilitar.nombre}"</strong> dejará de estar disponible para prescribirse.
              Las recetas existentes se conservan y podrá habilitarlo nuevamente cuando lo necesite.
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

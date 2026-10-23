import tiposExamenService, { CATEGORIAS_EXAMEN } from '../../services/admin/tiposExamenService';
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
import {
  OPCIONES_SITUACION,
  coincideSituacion,
  etiquetaDe,
  opcionesConTodos,
} from '../../utils/adminFiltros';
import { LARGO_MAXIMO, validarLargoMaximo, validarRequerido } from '../../utils/validators';

const ID_FIELD = 'id_tipo_examen';
const CAMPOS_BUSQUEDA = ['nombre', 'descripcion'];
const FILTROS_INICIALES = { categoria: 'todos', situacion: 'todos' };
const OPCIONES_CATEGORIA = opcionesConTodos(CATEGORIAS_EXAMEN, 'Todas las categorías');
const VALORES_NUEVO = { nombre: '', categoria: '', descripcion: '', activo: true };

const aplicarFiltros = (item, filtros) =>
  (filtros.categoria === 'todos' || item.categoria === filtros.categoria) &&
  coincideSituacion(item, filtros.situacion);

const validar = (v) => ({
  nombre: validarRequerido(v.nombre) || validarLargoMaximo(v.nombre, LARGO_MAXIMO.nombre),
  categoria: validarRequerido(v.categoria),
  descripcion: validarLargoMaximo(v.descripcion, LARGO_MAXIMO.descripcion),
});

const prepararDatos = (v, modo) => ({
  nombre: v.nombre.trim(),
  categoria: v.categoria,
  descripcion: v.descripcion.trim(),
  ...(modo === 'crear' && { activo: v.activo }),
});

export default function TiposExamenPage() {
  const m = useMantenedor({
    servicio: tiposExamenService,
    idField: ID_FIELD,
    entidad: 'Tipo de examen',
    camposBusqueda: CAMPOS_BUSQUEDA,
    filtrosIniciales: FILTROS_INICIALES,
    aplicarFiltros,
  });
  const { lista, formulario } = m;

  const columnas = [
    {
      clave: 'nombre',
      encabezado: 'Nombre del examen',
      render: (fila) => <strong style={{ color: 'var(--text-main)', fontSize: '0.95rem' }}>{fila.nombre}</strong>,
    },
    {
      clave: 'categoria',
      encabezado: 'Categoría',
      ancho: '150px',
      render: (fila) => (
        <span
          style={{
            fontSize: '0.8rem',
            color: '#475569',
            backgroundColor: '#f1f5f9',
            padding: '0.25rem 0.6rem',
            borderRadius: 'var(--radius-sm)',
            border: '1px solid var(--border)',
            fontWeight: 500,
            whiteSpace: 'nowrap',
          }}
        >
          {etiquetaDe(CATEGORIAS_EXAMEN, fila.categoria)}
        </span>
      ),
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
        titulo="Tipos de examen"
        subtitulo="Catálogo de exámenes que se pueden solicitar durante la atención clínica."
        textoAgregar="Agregar tipo de examen"
        onAgregar={m.abrirCrear}
      />

      <SearchFilterBar
        id="tipos-examen"
        busqueda={lista.busqueda}
        onBusquedaChange={lista.setBusqueda}
        etiquetaBusqueda="Buscar por nombre o descripción"
        placeholder="Ej: Hemograma, Ecografía..."
        filtros={[
          { clave: 'categoria', etiqueta: 'Categoría', valor: lista.filtros.categoria, opciones: OPCIONES_CATEGORIA },
          { clave: 'situacion', etiqueta: 'Situación', valor: lista.filtros.situacion, opciones: OPCIONES_SITUACION },
        ]}
        onFiltroChange={lista.setFiltro}
        onLimpiar={lista.limpiarFiltros}
      />

      <DataTable
        titulo="Tipos de examen registrados"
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
            etiquetaItems="tipos de examen"
          />
        }
      />

      {formulario && (
        <EntityFormModal
          modo={formulario.modo}
          titulo={formulario.modo === 'crear' ? 'Registrar tipo de examen' : 'Modificar tipo de examen'}
          valoresIniciales={
            formulario.modo === 'crear'
              ? VALORES_NUEVO
              : {
                  nombre: formulario.registro.nombre,
                  categoria: formulario.registro.categoria,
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
                htmlFor="examen-nombre"
                requerido
                error={errores.nombre}
                ayuda={`Máximo ${LARGO_MAXIMO.nombre} caracteres.`}
              >
                <input
                  {...propsDeCampo('examen-nombre', errores.nombre)}
                  type="text"
                  value={valores.nombre}
                  onChange={(e) => setValor('nombre', e.target.value)}
                  maxLength={LARGO_MAXIMO.nombre}
                  placeholder="Ej: Hemograma completo"
                  autoFocus
                />
              </FormField>

              <FormField etiqueta="Categoría" htmlFor="examen-categoria" requerido error={errores.categoria}>
                <select
                  {...propsDeCampo('examen-categoria', errores.categoria)}
                  value={valores.categoria}
                  onChange={(e) => setValor('categoria', e.target.value)}
                  style={{ cursor: 'pointer' }}
                >
                  <option value="">Seleccione una categoría</option>
                  {CATEGORIAS_EXAMEN.map((c) => (
                    <option key={c.valor} value={c.valor}>
                      {c.etiqueta}
                    </option>
                  ))}
                </select>
              </FormField>

              <FormField
                etiqueta="Descripción"
                htmlFor="examen-descripcion"
                error={errores.descripcion}
                ayuda="Opcional. Indicaciones o momento en que se solicita."
                className="admin-span-2"
              >
                <textarea
                  {...propsDeCampo('examen-descripcion', errores.descripcion)}
                  rows={3}
                  maxLength={LARGO_MAXIMO.descripcion}
                  value={valores.descripcion}
                  onChange={(e) => setValor('descripcion', e.target.value)}
                  placeholder="Ej: Tamizaje de diabetes gestacional en primer control."
                  style={{ resize: 'vertical' }}
                />
              </FormField>

              <CampoActivo
                modo={formulario.modo}
                activo={valores.activo}
                onChange={(activo) => setValor('activo', activo)}
                etiqueta="Habilitado para solicitarse en atenciones"
              />
            </div>
          )}
        />
      )}

      {m.porDeshabilitar && (
        <ConfirmDialog
          titulo="¿Deshabilitar tipo de examen?"
          mensaje={
            <>
              El examen <strong>"{m.porDeshabilitar.nombre}"</strong> dejará de estar disponible para solicitarse.
              Los registros existentes se conservan y podrá habilitarlo nuevamente cuando lo necesite.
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

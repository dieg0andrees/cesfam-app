import plantillasAnamnesisService, { TIPOS_ATENCION } from '../../services/admin/plantillasAnamnesisService';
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

const ID_FIELD = 'id_plantilla';
const CAMPOS_BUSQUEDA = ['nombre'];
const FILTROS_INICIALES = { tipo_atencion: 'todos', situacion: 'todos' };
const OPCIONES_TIPO = opcionesConTodos(TIPOS_ATENCION, 'Todos los tipos');
const VALORES_NUEVO = { nombre: '', tipo_atencion: '', contenido: '', activo: true };

const aplicarFiltros = (item, filtros) =>
  (filtros.tipo_atencion === 'todos' || item.tipo_atencion === filtros.tipo_atencion) &&
  coincideSituacion(item, filtros.situacion);

const validar = (v) => ({
  nombre: validarRequerido(v.nombre) || validarLargoMaximo(v.nombre, LARGO_MAXIMO.nombre),
  tipo_atencion: validarRequerido(v.tipo_atencion),
  contenido: validarRequerido(v.contenido) || validarLargoMaximo(v.contenido, LARGO_MAXIMO.contenidoPlantilla),
});

// El contenido conserva sus saltos de línea; solo se quitan espacios al inicio y final.
const prepararDatos = (v, modo) => ({
  nombre: v.nombre.trim(),
  tipo_atencion: v.tipo_atencion,
  contenido: v.contenido.trim(),
  ...(modo === 'crear' && { activo: v.activo }),
});

export default function PlantillasAnamnesisPage() {
  const m = useMantenedor({
    servicio: plantillasAnamnesisService,
    idField: ID_FIELD,
    entidad: 'Plantilla',
    femenino: true,
    camposBusqueda: CAMPOS_BUSQUEDA,
    filtrosIniciales: FILTROS_INICIALES,
    aplicarFiltros,
  });
  const { lista, formulario } = m;

  // El listado muestra solo nombre, tipo y estado; el contenido se ve al editar.
  const columnas = [
    {
      clave: 'nombre',
      encabezado: 'Nombre de la plantilla',
      render: (fila) => <strong style={{ color: 'var(--text-main)', fontSize: '0.95rem' }}>{fila.nombre}</strong>,
    },
    {
      clave: 'tipo_atencion',
      encabezado: 'Tipo de atención',
      ancho: '220px',
      render: (fila) => <Chip>{etiquetaDe(TIPOS_ATENCION, fila.tipo_atencion)}</Chip>,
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
        titulo="Plantillas de anamnesis"
        subtitulo="Textos base que la matrona puede cargar al registrar la anamnesis según el tipo de atención."
        textoAgregar="Agregar plantilla"
        onAgregar={m.abrirCrear}
      />

      <SearchFilterBar
        id="plantillas"
        busqueda={lista.busqueda}
        onBusquedaChange={lista.setBusqueda}
        etiquetaBusqueda="Buscar por nombre"
        placeholder="Ej: Ingreso, Puerperio..."
        filtros={[
          { clave: 'tipo_atencion', etiqueta: 'Tipo de atención', valor: lista.filtros.tipo_atencion, opciones: OPCIONES_TIPO },
          { clave: 'situacion', etiqueta: 'Situación', valor: lista.filtros.situacion, opciones: OPCIONES_SITUACION },
        ]}
        onFiltroChange={lista.setFiltro}
        onLimpiar={lista.limpiarFiltros}
      />

      <DataTable
        titulo="Plantillas registradas"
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
            etiquetaItems="plantillas"
          />
        }
      />

      {formulario && (
        <EntityFormModal
          modo={formulario.modo}
          titulo={formulario.modo === 'crear' ? 'Registrar plantilla de anamnesis' : 'Modificar plantilla de anamnesis'}
          valoresIniciales={
            formulario.modo === 'crear'
              ? VALORES_NUEVO
              : {
                  nombre: formulario.registro.nombre,
                  tipo_atencion: formulario.registro.tipo_atencion,
                  contenido: formulario.registro.contenido,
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
                htmlFor="plantilla-nombre"
                requerido
                error={errores.nombre}
                ayuda={`Máximo ${LARGO_MAXIMO.nombre} caracteres.`}
              >
                <input
                  {...propsDeCampo('plantilla-nombre', errores.nombre)}
                  type="text"
                  value={valores.nombre}
                  onChange={(e) => setValor('nombre', e.target.value)}
                  maxLength={LARGO_MAXIMO.nombre}
                  placeholder="Ej: Ingreso a control prenatal"
                  autoFocus
                />
              </FormField>

              <FormField etiqueta="Tipo de atención" htmlFor="plantilla-tipo" requerido error={errores.tipo_atencion}>
                <select
                  {...propsDeCampo('plantilla-tipo', errores.tipo_atencion)}
                  value={valores.tipo_atencion}
                  onChange={(e) => setValor('tipo_atencion', e.target.value)}
                  style={{ cursor: 'pointer' }}
                >
                  <option value="">Seleccione un tipo</option>
                  {TIPOS_ATENCION.map((t) => (
                    <option key={t.valor} value={t.valor}>
                      {t.etiqueta}
                    </option>
                  ))}
                </select>
              </FormField>

              <FormField
                etiqueta="Contenido"
                htmlFor="plantilla-contenido"
                requerido
                error={errores.contenido}
                ayuda={`${valores.contenido.length} / ${LARGO_MAXIMO.contenidoPlantilla} caracteres. Use una línea por cada ítem a completar.`}
                className="admin-span-2"
              >
                <textarea
                  {...propsDeCampo('plantilla-contenido', errores.contenido)}
                  rows={10}
                  maxLength={LARGO_MAXIMO.contenidoPlantilla}
                  value={valores.contenido}
                  onChange={(e) => setValor('contenido', e.target.value)}
                  placeholder={'Ej:\nFUM: \nEdad gestacional: \nAntecedentes mórbidos: '}
                  style={{ resize: 'vertical', lineHeight: 1.5 }}
                />
              </FormField>

              <CampoActivo
                modo={formulario.modo}
                activo={valores.activo}
                onChange={(activo) => setValor('activo', activo)}
                etiqueta="Disponible para usarse en atenciones"
              />
            </div>
          )}
        />
      )}

      {m.porDeshabilitar && (
        <ConfirmDialog
          titulo="¿Deshabilitar plantilla?"
          mensaje={
            <>
              La plantilla <strong>"{m.porDeshabilitar.nombre}"</strong> dejará de estar disponible al registrar anamnesis.
              Las atenciones ya registradas no cambian y podrá habilitarla nuevamente cuando lo necesite.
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

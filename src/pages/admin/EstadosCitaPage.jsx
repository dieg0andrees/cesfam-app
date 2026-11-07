import { Check } from 'lucide-react';
import estadosCitaService from '../../services/admin/estadosCitaService';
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
import {
  LARGO_MAXIMO,
  validarColorHex,
  validarLargoMaximo,
  validarRequerido,
} from '../../utils/validators';

const ID_FIELD = 'id_estado_cita';
const CAMPOS_BUSQUEDA = ['nombre', 'descripcion'];
const FILTROS_INICIALES = { situacion: 'todos' };

const COLORES = [
  { valor: '#f59e0b', nombre: 'Ámbar' },
  { valor: '#0ea5e9', nombre: 'Celeste' },
  { valor: '#3b82f6', nombre: 'Azul' },
  { valor: '#8b5cf6', nombre: 'Violeta' },
  { valor: '#10b981', nombre: 'Verde' },
  { valor: '#ef4444', nombre: 'Rojo' },
  { valor: '#ec4899', nombre: 'Rosa' },
  { valor: '#64748b', nombre: 'Gris' },
];

const VALORES_NUEVO = { nombre: '', descripcion: '', color: COLORES[0].valor, activo: true };

// Para estados sin color guardado (ej. creados antes de la migración 002).
const COLOR_POR_DEFECTO = '#64748b';

const aplicarFiltros = (item, filtros) => coincideSituacion(item, filtros.situacion);

const validar = (v) => ({
  nombre: validarRequerido(v.nombre) || validarLargoMaximo(v.nombre, LARGO_MAXIMO.nombre),
  descripcion: validarLargoMaximo(v.descripcion, LARGO_MAXIMO.descripcion),
  color: validarRequerido(v.color) || validarColorHex(v.color),
});

const prepararDatos = (v, modo) => ({
  nombre: v.nombre.trim(),
  descripcion: v.descripcion.trim(),
  color: v.color,
  ...(modo === 'crear' && { activo: v.activo }),
});

export default function EstadosCitaPage() {
  const m = useMantenedor({
    servicio: estadosCitaService,
    idField: ID_FIELD,
    entidad: 'Estado de cita',
    camposBusqueda: CAMPOS_BUSQUEDA,
    filtrosIniciales: FILTROS_INICIALES,
    aplicarFiltros,
  });
  const { lista, formulario } = m;

  const columnas = [
    {
      clave: 'nombre',
      encabezado: 'Estado de cita',
      ancho: '220px',
      render: (fila) => <StatusBadge etiqueta={fila.nombre} color={fila.color || COLOR_POR_DEFECTO} />,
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
        titulo="Estados de cita"
        subtitulo="Estados que puede tomar una cita en el flujo de atención y el color con que se muestran."
        textoAgregar="Agregar estado"
        onAgregar={m.abrirCrear}
      />

      <SearchFilterBar
        id="estados-cita"
        busqueda={lista.busqueda}
        onBusquedaChange={lista.setBusqueda}
        etiquetaBusqueda="Buscar por nombre o descripción"
        placeholder="Ej: Agendada, Ausente..."
        filtros={[{ clave: 'situacion', etiqueta: 'Situación', valor: lista.filtros.situacion, opciones: OPCIONES_SITUACION }]}
        onFiltroChange={lista.setFiltro}
        onLimpiar={lista.limpiarFiltros}
      />

      <DataTable
        titulo="Estados registrados"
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
            etiquetaItems="estados"
          />
        }
      />

      {formulario && (
        <EntityFormModal
          modo={formulario.modo}
          titulo={formulario.modo === 'crear' ? 'Registrar estado de cita' : 'Modificar estado de cita'}
          valoresIniciales={
            formulario.modo === 'crear'
              ? VALORES_NUEVO
              : {
                  nombre: formulario.registro.nombre,
                  descripcion: formulario.registro.descripcion ?? '',
                  color: formulario.registro.color || COLOR_POR_DEFECTO,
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
                htmlFor="estado-nombre"
                requerido
                error={errores.nombre}
                ayuda={`Máximo ${LARGO_MAXIMO.nombre} caracteres.`}
                className="admin-span-2"
              >
                <input
                  {...propsDeCampo('estado-nombre', errores.nombre)}
                  type="text"
                  value={valores.nombre}
                  onChange={(e) => setValor('nombre', e.target.value)}
                  maxLength={LARGO_MAXIMO.nombre}
                  placeholder="Ej: En sala de espera"
                  autoFocus
                />
              </FormField>

              <FormField
                etiqueta="Descripción"
                htmlFor="estado-descripcion"
                error={errores.descripcion}
                ayuda="Opcional. Explica cuándo se usa este estado."
                className="admin-span-2"
              >
                <textarea
                  {...propsDeCampo('estado-descripcion', errores.descripcion)}
                  rows={3}
                  maxLength={LARGO_MAXIMO.descripcion}
                  value={valores.descripcion}
                  onChange={(e) => setValor('descripcion', e.target.value)}
                  placeholder="Ej: La paciente confirmó su llegada en recepción."
                  style={{ resize: 'vertical' }}
                />
              </FormField>

              <FormField
                etiqueta="Color del badge"
                htmlFor="estado-color"
                requerido
                error={errores.color}
                className="admin-span-2"
              >
                <div
                  id="estado-color"
                  className="admin-color-options"
                  role="radiogroup"
                  aria-label="Color del badge"
                  aria-describedby={errores.color ? 'estado-color-error' : undefined}
                >
                  {COLORES.map((c) => {
                    const seleccionado = valores.color === c.valor;
                    return (
                      <button
                        key={c.valor}
                        type="button"
                        role="radio"
                        aria-checked={seleccionado}
                        aria-label={c.nombre}
                        title={c.nombre}
                        className={`admin-color-swatch ${seleccionado ? 'selected' : ''}`}
                        style={{ backgroundColor: c.valor }}
                        onClick={() => setValor('color', c.valor)}
                      >
                        {seleccionado && <Check size={16} strokeWidth={3} />}
                      </button>
                    );
                  })}
                </div>
                <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', marginTop: '0.25rem' }}>
                  <span className="admin-field-hint">Vista previa:</span>
                  <StatusBadge etiqueta={valores.nombre.trim() || 'Nombre del estado'} color={valores.color} />
                </div>
              </FormField>

              <CampoActivo
                modo={formulario.modo}
                activo={valores.activo}
                onChange={(activo) => setValor('activo', activo)}
                etiqueta="Habilitado para usarse en nuevas citas"
              />
            </div>
          )}
        />
      )}

      {m.porDeshabilitar && (
        <ConfirmDialog
          titulo="¿Deshabilitar estado de cita?"
          mensaje={
            <>
              El estado <strong>"{m.porDeshabilitar.nombre}"</strong> dejará de estar disponible para asignarse a citas.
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

import rolesService from '../../services/admin/rolesService';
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

const ID_FIELD = 'id_rol';
const CAMPOS_BUSQUEDA = ['nombre', 'descripcion'];
const FILTROS_INICIALES = { situacion: 'todos' };
const VALORES_NUEVO = { nombre: '', descripcion: '', activo: true };

const aplicarFiltros = (item, filtros) => coincideSituacion(item, filtros.situacion);

const AYUDA_ROL_SISTEMA =
  'Rol del sistema: lo usan los permisos del backend, por eso no se puede renombrar ni deshabilitar.';

const validar = (v) => ({
  nombre: validarRequerido(v.nombre) || validarLargoMaximo(v.nombre, LARGO_MAXIMO.nombre),
  descripcion: validarLargoMaximo(v.descripcion, LARGO_MAXIMO.descripcion),
});

const prepararDatos = (v, modo) => ({
  nombre: v.nombre.trim(),
  descripcion: v.descripcion.trim(),
  ...(modo === 'crear' && { activo: v.activo }),
});

export default function RolesPage() {
  const m = useMantenedor({
    servicio: rolesService,
    idField: ID_FIELD,
    entidad: 'Rol',
    camposBusqueda: CAMPOS_BUSQUEDA,
    filtrosIniciales: FILTROS_INICIALES,
    aplicarFiltros,
  });
  const { lista, formulario } = m;

  const columnas = [
    {
      clave: 'nombre',
      encabezado: 'Rol',
      ancho: '220px',
      render: (fila) => (
        <strong style={{ color: 'var(--text-main)', fontSize: '0.95rem', whiteSpace: 'nowrap' }}>
          {fila.nombre}
          {fila.es_sistema && (
            <span className="admin-pill" style={{ marginLeft: '0.5rem' }} title={AYUDA_ROL_SISTEMA}>
              SISTEMA
            </span>
          )}
        </strong>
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
          bloqueoDeshabilitar={fila.es_sistema ? 'Los roles del sistema no se pueden deshabilitar' : undefined}
        />
      ),
    },
  ];

  return (
    <>
      <PageHeader
        titulo="Roles"
        subtitulo="Perfiles de acceso que se asignan a los usuarios del sistema."
        textoAgregar="Agregar rol"
        onAgregar={m.abrirCrear}
      />

      <SearchFilterBar
        id="roles"
        busqueda={lista.busqueda}
        onBusquedaChange={lista.setBusqueda}
        etiquetaBusqueda="Buscar por nombre o descripción"
        placeholder="Ej: Matrona, Secretaria..."
        filtros={[{ clave: 'situacion', etiqueta: 'Situación', valor: lista.filtros.situacion, opciones: OPCIONES_SITUACION }]}
        onFiltroChange={lista.setFiltro}
        onLimpiar={lista.limpiarFiltros}
      />

      <DataTable
        titulo="Roles registrados"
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
            etiquetaItems="roles"
          />
        }
      />

      {formulario && (
        <EntityFormModal
          modo={formulario.modo}
          titulo={formulario.modo === 'crear' ? 'Registrar rol' : 'Modificar rol'}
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
          renderCampos={({ valores, errores, setValor }) => {
            const esSistema = formulario.modo === 'editar' && formulario.registro.es_sistema;
            return (
            <div className="admin-form-grid">
              {formulario.modo === 'crear' && (
                <div
                  className="admin-span-2"
                  style={{
                    padding: '0.75rem 1rem',
                    borderRadius: 'var(--radius-sm)',
                    backgroundColor: 'var(--warning-light)',
                    color: '#92400e',
                    fontSize: '0.85rem',
                  }}
                >
                  Un rol nuevo <strong>no tiene permisos</strong> en el sistema hasta que un desarrollador los habilite en
                  el backend. Los usuarios con este rol no podrán acceder a ninguna función mientras tanto.
                </div>
              )}

              <FormField
                etiqueta="Nombre"
                htmlFor="rol-nombre"
                requerido
                error={errores.nombre}
                ayuda={esSistema ? AYUDA_ROL_SISTEMA : `Máximo ${LARGO_MAXIMO.nombre} caracteres.`}
                className="admin-span-2"
              >
                <input
                  {...propsDeCampo('rol-nombre', errores.nombre)}
                  type="text"
                  value={valores.nombre}
                  onChange={(e) => setValor('nombre', e.target.value)}
                  maxLength={LARGO_MAXIMO.nombre}
                  placeholder="Ej: Kinesiólogo"
                  disabled={esSistema}
                  style={esSistema ? { backgroundColor: '#f1f5f9', cursor: 'not-allowed' } : undefined}
                  autoFocus={!esSistema}
                />
              </FormField>

              <FormField
                etiqueta="Descripción"
                htmlFor="rol-descripcion"
                error={errores.descripcion}
                ayuda="Opcional. Resume qué puede hacer este rol."
                className="admin-span-2"
              >
                <textarea
                  {...propsDeCampo('rol-descripcion', errores.descripcion)}
                  rows={3}
                  maxLength={LARGO_MAXIMO.descripcion}
                  value={valores.descripcion}
                  onChange={(e) => setValor('descripcion', e.target.value)}
                  placeholder="Ej: Registra atenciones clínicas del programa materno-infantil."
                  style={{ resize: 'vertical' }}
                />
              </FormField>

              <CampoActivo
                modo={formulario.modo}
                activo={valores.activo}
                onChange={(activo) => setValor('activo', activo)}
                etiqueta="Habilitado para asignarse a usuarios"
              />
            </div>
            );
          }}
        />
      )}

      {m.porDeshabilitar && (
        <ConfirmDialog
          titulo="¿Deshabilitar rol?"
          mensaje={
            <>
              El rol <strong>"{m.porDeshabilitar.nombre}"</strong> dejará de estar disponible para asignarse a usuarios.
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

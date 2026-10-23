import { useMemo } from 'react';
import boxService from '../../services/admin/boxService';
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
import { OPCIONES_SITUACION, coincideSituacion, opcionesConTodos } from '../../utils/adminFiltros';
import {
  LARGO_MAXIMO,
  validarCodigo,
  validarLargoMaximo,
  validarRequerido,
} from '../../utils/validators';

const ID_FIELD = 'id_box';
const CAMPOS_BUSQUEDA = ['codigo', 'nombre', 'ubicacion'];
const FILTROS_INICIALES = { ubicacion: 'todos', situacion: 'todos' };
const VALORES_NUEVO = { codigo: '', nombre: '', ubicacion: '', activo: true };

const aplicarFiltros = (item, filtros) =>
  (filtros.ubicacion === 'todos' || item.ubicacion === filtros.ubicacion) &&
  coincideSituacion(item, filtros.situacion);

const validar = (v) => ({
  codigo: validarRequerido(v.codigo) || validarLargoMaximo(v.codigo, LARGO_MAXIMO.codigo) || validarCodigo(v.codigo),
  nombre: validarRequerido(v.nombre) || validarLargoMaximo(v.nombre, LARGO_MAXIMO.nombre),
  ubicacion: validarRequerido(v.ubicacion) || validarLargoMaximo(v.ubicacion, LARGO_MAXIMO.ubicacion),
});

const prepararDatos = (v, modo) => ({
  codigo: v.codigo.trim().toUpperCase(),
  nombre: v.nombre.trim(),
  ubicacion: v.ubicacion.trim(),
  ...(modo === 'crear' && { activo: v.activo }),
});

const describirBox = (box) => `${box.codigo} · ${box.nombre}`;

export default function BoxPage() {
  const m = useMantenedor({
    servicio: boxService,
    idField: ID_FIELD,
    entidad: 'Box',
    describir: describirBox,
    camposBusqueda: CAMPOS_BUSQUEDA,
    filtrosIniciales: FILTROS_INICIALES,
    aplicarFiltros,
  });
  const { lista, formulario } = m;

  // Las ubicaciones son texto libre: el filtro se arma con las existentes.
  const ubicaciones = useMemo(() => [...new Set(lista.items.map((b) => b.ubicacion))].sort(), [lista.items]);
  const opcionesUbicacion = opcionesConTodos(
    ubicaciones.map((u) => ({ valor: u, etiqueta: u })),
    'Todas las ubicaciones'
  );

  const columnas = [
    {
      clave: 'codigo',
      encabezado: 'Código',
      ancho: '120px',
      render: (fila) => (
        <span
          style={{
            fontFamily: 'monospace',
            fontWeight: 700,
            fontSize: '0.825rem',
            color: 'var(--primary-dark)',
            backgroundColor: 'var(--primary-light)',
            padding: '0.2rem 0.45rem',
            borderRadius: '4px',
            whiteSpace: 'nowrap',
          }}
        >
          {fila.codigo}
        </span>
      ),
    },
    {
      clave: 'nombre',
      encabezado: 'Nombre',
      render: (fila) => <strong style={{ color: 'var(--text-main)', fontSize: '0.95rem' }}>{fila.nombre}</strong>,
    },
    {
      clave: 'ubicacion',
      encabezado: 'Ubicación / Sector',
      render: (fila) => <span style={{ fontSize: '0.875rem' }}>{fila.ubicacion}</span>,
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
        titulo="Box de atención"
        subtitulo="Boxes y salas del CESFAM donde se realizan las atenciones."
        textoAgregar="Agregar box"
        onAgregar={m.abrirCrear}
      />

      <SearchFilterBar
        id="box"
        busqueda={lista.busqueda}
        onBusquedaChange={lista.setBusqueda}
        etiquetaBusqueda="Buscar por código, nombre o ubicación"
        placeholder="Ej: BOX-01, Ecografía, Sector Azul..."
        filtros={[
          { clave: 'ubicacion', etiqueta: 'Ubicación', valor: lista.filtros.ubicacion, opciones: opcionesUbicacion },
          { clave: 'situacion', etiqueta: 'Situación', valor: lista.filtros.situacion, opciones: OPCIONES_SITUACION },
        ]}
        onFiltroChange={lista.setFiltro}
        onLimpiar={lista.limpiarFiltros}
      />

      <DataTable
        titulo="Boxes registrados"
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
            etiquetaItems="boxes"
          />
        }
      />

      {formulario && (
        <EntityFormModal
          modo={formulario.modo}
          titulo={formulario.modo === 'crear' ? 'Registrar box de atención' : 'Modificar box de atención'}
          valoresIniciales={
            formulario.modo === 'crear'
              ? VALORES_NUEVO
              : {
                  codigo: formulario.registro.codigo,
                  nombre: formulario.registro.nombre,
                  ubicacion: formulario.registro.ubicacion,
                  activo: formulario.registro.activo,
                }
          }
          validar={validar}
          onGuardar={(valores) => m.guardar(prepararDatos(valores, formulario.modo))}
          onCerrar={m.cerrarFormulario}
          renderCampos={({ valores, errores, setValor }) => (
            <div className="admin-form-grid">
              <FormField
                etiqueta="Código"
                htmlFor="box-codigo"
                requerido
                error={errores.codigo}
                ayuda="Letras, números y guiones. Se guarda en mayúsculas."
              >
                <input
                  {...propsDeCampo('box-codigo', errores.codigo)}
                  type="text"
                  value={valores.codigo}
                  onChange={(e) => setValor('codigo', e.target.value)}
                  maxLength={LARGO_MAXIMO.codigo}
                  placeholder="Ej: BOX-09"
                  style={{ textTransform: 'uppercase' }}
                  autoFocus
                />
              </FormField>

              <FormField
                etiqueta="Nombre"
                htmlFor="box-nombre"
                requerido
                error={errores.nombre}
                ayuda={`Máximo ${LARGO_MAXIMO.nombre} caracteres.`}
              >
                <input
                  {...propsDeCampo('box-nombre', errores.nombre)}
                  type="text"
                  value={valores.nombre}
                  onChange={(e) => setValor('nombre', e.target.value)}
                  maxLength={LARGO_MAXIMO.nombre}
                  placeholder="Ej: Box Matrona 4"
                />
              </FormField>

              <FormField
                etiqueta="Ubicación / Sector"
                htmlFor="box-ubicacion"
                requerido
                error={errores.ubicacion}
                className="admin-span-2"
              >
                <input
                  {...propsDeCampo('box-ubicacion', errores.ubicacion)}
                  type="text"
                  value={valores.ubicacion}
                  onChange={(e) => setValor('ubicacion', e.target.value)}
                  maxLength={LARGO_MAXIMO.ubicacion}
                  placeholder="Ej: Sector Azul - Piso 1"
                  list="box-ubicaciones"
                />
                <datalist id="box-ubicaciones">
                  {ubicaciones.map((u) => (
                    <option key={u} value={u} />
                  ))}
                </datalist>
              </FormField>

              <CampoActivo
                modo={formulario.modo}
                activo={valores.activo}
                onChange={(activo) => setValor('activo', activo)}
                etiqueta="Habilitado para asignarse a profesionales y citas"
              />
            </div>
          )}
        />
      )}

      {m.porDeshabilitar && (
        <ConfirmDialog
          titulo="¿Deshabilitar box de atención?"
          mensaje={
            <>
              El box <strong>"{describirBox(m.porDeshabilitar)}"</strong> dejará de estar disponible para asignarse.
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

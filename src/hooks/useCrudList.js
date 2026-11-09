import { useCallback, useEffect, useMemo, useState } from 'react';
import { obtenerMensajeError } from '../services/admin/errores';

const SIN_FILTROS = {};
const ACEPTAR_TODOS = () => true;

const normalizar = (valor) =>
  String(valor ?? '')
    .normalize('NFD')
    .replace(/\p{Diacritic}/gu, '')
    .toLowerCase();

/**
 * useCrudList — Carga un listado desde un servicio y aplica búsqueda,
 * filtros y paginación en el cliente.
 *
 * @param {object}   config
 * @param {object}   config.servicio        Servicio con método async listar().
 * @param {string}   config.idField         Campo identificador de cada registro.
 * @param {string[]} config.camposBusqueda  Campos sobre los que busca el texto libre.
 * @param {object}   [config.filtrosIniciales] Valores iniciales de los filtros (ej. { estado: 'todos' }).
 * @param {(item: object, filtros: object) => boolean} [config.aplicarFiltros]
 * @param {number}   [config.tamanoPagina]
 */
export default function useCrudList({
  servicio,
  idField,
  camposBusqueda,
  filtrosIniciales = SIN_FILTROS,
  aplicarFiltros = ACEPTAR_TODOS,
  tamanoPagina = 10,
}) {
  const [items, setItems] = useState([]);
  const [cargando, setCargando] = useState(true);
  const [errorCarga, setErrorCarga] = useState('');
  const [busqueda, setBusquedaState] = useState('');
  // Se fijan al montar para que "Limpiar" siempre vuelva a los mismos valores.
  const [filtrosBase] = useState(filtrosIniciales);
  const [filtros, setFiltros] = useState(filtrosIniciales);
  const [pagina, setPagina] = useState(1);

  const cargar = useCallback(
    () =>
      servicio
        .listar()
        .then((datos) => {
          setItems(datos);
          setErrorCarga('');
        })
        .catch((error) => {
          setErrorCarga(obtenerMensajeError(error, 'No fue posible cargar el listado.'));
        })
        .finally(() => setCargando(false)),
    [servicio]
  );

  useEffect(() => {
    cargar();
  }, [cargar]);

  const recargar = useCallback(() => {
    setCargando(true);
    return cargar();
  }, [cargar]);

  /** Inserta o reemplaza un registro devuelto por crear/actualizar/cambiarEstado. */
  const guardarItemLocal = useCallback(
    (registro) => {
      setItems((actuales) => {
        const existe = actuales.some((i) => i[idField] === registro[idField]);
        return existe
          ? actuales.map((i) => (i[idField] === registro[idField] ? registro : i))
          : [...actuales, registro];
      });
    },
    [idField]
  );

  /** Quita un registro eliminado del listado (sin volver a consultar la API). */
  const quitarItemLocal = useCallback(
    (id) => setItems((actuales) => actuales.filter((i) => i[idField] !== id)),
    [idField]
  );

  // Cualquier cambio de búsqueda o filtro vuelve a la primera página.
  const setBusqueda = useCallback((valor) => {
    setBusquedaState(valor);
    setPagina(1);
  }, []);

  const setFiltro = useCallback((clave, valor) => {
    setFiltros((actuales) => ({ ...actuales, [clave]: valor }));
    setPagina(1);
  }, []);

  const limpiarFiltros = useCallback(() => {
    setBusquedaState('');
    setFiltros(filtrosBase);
    setPagina(1);
  }, [filtrosBase]);

  const filtrados = useMemo(() => {
    const termino = normalizar(busqueda.trim());
    return items.filter((item) => {
      const coincideTexto =
        !termino || camposBusqueda.some((campo) => normalizar(item[campo]).includes(termino));
      return coincideTexto && aplicarFiltros(item, filtros);
    });
  }, [items, busqueda, filtros, camposBusqueda, aplicarFiltros]);

  const totalPaginas = Math.max(1, Math.ceil(filtrados.length / tamanoPagina));
  // Si se reduce el listado (ej. al filtrar), no quedar en una página vacía.
  const paginaActual = Math.min(pagina, totalPaginas);
  const itemsPagina = filtrados.slice((paginaActual - 1) * tamanoPagina, paginaActual * tamanoPagina);

  const hayFiltrosActivos =
    busqueda.trim() !== '' ||
    Object.keys(filtrosBase).some((clave) => filtros[clave] !== filtrosBase[clave]);

  return {
    items,
    itemsPagina,
    totalFiltrados: filtrados.length,
    cargando,
    errorCarga,
    recargar,
    guardarItemLocal,
    quitarItemLocal,
    busqueda,
    setBusqueda,
    filtros,
    setFiltro,
    limpiarFiltros,
    hayFiltrosActivos,
    pagina: paginaActual,
    setPagina,
    totalPaginas,
    tamanoPagina,
  };
}

import { useCallback, useState } from 'react';
import useCrudList from './useCrudList';
import { useToast } from '../components/admin/toastContext';
import { obtenerMensajeError } from '../services/admin/errores';

const NOMBRE_POR_DEFECTO = (registro) => registro.nombre;

/**
 * useMantenedor — Estado y acciones comunes de una página de mantenedor:
 * listado (useCrudList), modal de registro/modificación, confirmación de
 * deshabilitar y habilitar/deshabilitar con mensajes de éxito o error.
 *
 * @param {object}   config
 * @param {object}   config.servicio   Servicio con listar/crear/actualizar/cambiarEstado.
 * @param {string}   config.idField
 * @param {string}   config.entidad    Nombre singular para los mensajes (ej. 'Rol').
 * @param {boolean}  [config.femenino] Concordancia de los mensajes ("registrada" / "registrado").
 * @param {(registro) => string} [config.describir] Texto que identifica al registro en los mensajes.
 * @param {string[]} config.camposBusqueda
 * @param {object}   [config.filtrosIniciales]
 * @param {Function} [config.aplicarFiltros]
 */
export default function useMantenedor({
  servicio,
  idField,
  entidad,
  femenino = false,
  describir = NOMBRE_POR_DEFECTO,
  camposBusqueda,
  filtrosIniciales,
  aplicarFiltros,
}) {
  const lista = useCrudList({ servicio, idField, camposBusqueda, filtrosIniciales, aplicarFiltros });
  const { guardarItemLocal } = lista;
  const { mostrarExito, mostrarError } = useToast();

  // null | { modo: 'crear' } | { modo: 'editar', registro }
  const [formulario, setFormulario] = useState(null);
  const [porDeshabilitar, setPorDeshabilitar] = useState(null);
  const [procesandoId, setProcesandoId] = useState(null);

  const o = femenino ? 'a' : 'o';

  const abrirCrear = useCallback(() => setFormulario({ modo: 'crear' }), []);
  const abrirEditar = useCallback((registro) => setFormulario({ modo: 'editar', registro }), []);
  const cerrarFormulario = useCallback(() => setFormulario(null), []);
  const pedirDeshabilitar = useCallback((registro) => setPorDeshabilitar(registro), []);
  const cancelarDeshabilitar = useCallback(() => setPorDeshabilitar(null), []);

  /** Crea o actualiza según el modo del formulario. Los errores los muestra EntityFormModal. */
  const guardar = async (datos) => {
    const esNuevo = formulario.modo === 'crear';
    const guardado = esNuevo
      ? await servicio.crear(datos)
      : await servicio.actualizar(formulario.registro[idField], datos);

    guardarItemLocal(guardado);
    setFormulario(null);
    mostrarExito(`${entidad} "${describir(guardado)}" ${esNuevo ? 'registrad' : 'actualizad'}${o} correctamente.`);
  };

  const cambiarEstado = async (registro, activo) => {
    setProcesandoId(registro[idField]);
    try {
      const actualizado = await servicio.cambiarEstado(registro[idField], activo);
      guardarItemLocal(actualizado);
      mostrarExito(`${entidad} "${describir(actualizado)}" ${activo ? 'habilitad' : 'deshabilitad'}${o}.`);
    } catch (error) {
      mostrarError(obtenerMensajeError(error, 'No fue posible cambiar el estado del registro.'));
    } finally {
      setProcesandoId(null);
      setPorDeshabilitar(null);
    }
  };

  return {
    lista,
    formulario,
    abrirCrear,
    abrirEditar,
    cerrarFormulario,
    guardar,
    porDeshabilitar,
    pedirDeshabilitar,
    cancelarDeshabilitar,
    cambiarEstado,
    procesandoId,
  };
}

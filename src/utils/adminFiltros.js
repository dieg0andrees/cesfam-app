/**
 * adminFiltros.js — Filtros reutilizados por los mantenedores del portal de administración.
 */

export const OPCIONES_SITUACION = [
  { valor: 'todos', etiqueta: 'Todos' },
  { valor: 'activos', etiqueta: 'Solo activos' },
  { valor: 'inactivos', etiqueta: 'Solo inactivos' },
];

/** Filtro por campo `activo` según el valor de OPCIONES_SITUACION. */
export function coincideSituacion(item, situacion) {
  if (situacion === 'activos') return item.activo;
  if (situacion === 'inactivos') return !item.activo;
  return true;
}

/**
 * Construye las opciones de un filtro select a partir de un catálogo
 * [{ valor, etiqueta }], anteponiendo la opción "todos".
 */
export function opcionesConTodos(catalogo, etiquetaTodos) {
  return [{ valor: 'todos', etiqueta: etiquetaTodos }, ...catalogo];
}

/** Etiqueta legible de un valor de catálogo [{ valor, etiqueta }]. */
export function etiquetaDe(catalogo, valor) {
  return catalogo.find((c) => c.valor === valor)?.etiqueta ?? valor;
}

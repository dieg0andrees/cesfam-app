/**
 * Citas del profesional de la sesión. GET /citas/ devuelve las de TODOS los
 * profesionales del día; la matrona sólo debe ver (y contar) las suyas.
 * Si la cuenta no tiene ficha de profesional vinculada, se devuelven todas.
 */
export function citasDelProfesional(citas, idProfesional) {
  const lista = Array.isArray(citas) ? citas : [];
  if (!idProfesional) return lista;
  return lista.filter((c) => c.profesional_id === idProfesional);
}

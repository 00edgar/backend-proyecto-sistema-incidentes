/** Quita espacios al inicio y al final si el valor es texto; lo demás se devuelve igual. */
export function limpiarTexto(valor) {
  return typeof valor === 'string' ? valor.trim() : valor;
}

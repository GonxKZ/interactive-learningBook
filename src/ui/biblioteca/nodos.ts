/** Crea un elemento con su clase, su texto y lo que lleve dentro. El texto nunca se lee como HTML. */
export function nodo<Etiqueta extends keyof HTMLElementTagNameMap>(
  etiqueta: Etiqueta,
  clase: string,
  ...dentro: readonly (Node | string)[]
): HTMLElementTagNameMap[Etiqueta] {
  const elemento = document.createElement(etiqueta);
  if (clase !== '') elemento.className = clase;
  elemento.append(...dentro);
  return elemento;
}

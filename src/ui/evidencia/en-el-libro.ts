/** Lo que un visor necesita del libro en el que está: si una parte suya se ve, y cómo llegar a ella. */

/** Si algo cae en las páginas abiertas. Las demás del libro están a un lado, fuera de la vista. */
export function seVe(nodo: Element): boolean {
  const { left, right, width } = nodo.getBoundingClientRect();
  const hoja = nodo.closest('.paginas')?.getBoundingClientRect() ?? { left: 0, right: innerWidth };
  return width > 0 && left >= hoja.left - 1 && right <= hoja.right + 1;
}

/**
 * Lo que se mueve tiene que verse. Si el dibujo está en otra página, el libro va a ella como con cualquier enlace, y
 * lo que iba a pasar espera a que la hoja caiga.
 */
export function llevarA(lamina: HTMLElement, luego: () => void): void {
  const libro = lamina.closest('[data-libro]');
  if (libro === null || seVe(lamina)) {
    luego();
    return;
  }
  libro.addEventListener('libro:pagina-quieta', luego, { once: true });
  const enlace = document.createElement('a');
  enlace.href = `#${lamina.id}`;
  enlace.hidden = true;
  lamina.append(enlace);
  enlace.click();
  enlace.remove();
}

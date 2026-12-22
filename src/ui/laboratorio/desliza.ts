/** Lo que se recorre por dentro en una lámina: una parte del dibujo o una nota que no cabe en la página. */
const DESLIZAN = '.banco__desliza, .nota__cara';

/**
 * Si lo que se toca está en algo que se desliza por ese lado. Entonces el gesto es suyo, también al llegar al final: el
 * libro no le pasa la hoja a quien solo quería ver el resto.
 */
export function seDesliza(tocado: EventTarget | null, lado: 'ancho' | 'alto'): boolean {
  const parte = tocado instanceof Element ? tocado.closest(DESLIZAN) : null;
  if (parte === null) return false;
  return lado === 'ancho'
    ? parte.scrollWidth > parte.clientWidth + 1
    : parte.scrollHeight > parte.clientHeight + 1;
}

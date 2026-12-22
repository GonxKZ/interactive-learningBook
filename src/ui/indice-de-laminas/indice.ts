/** El índice de láminas en el navegador: se levantan como en los capítulos, y en la hoja solo hay una en el aire. */
import { prepararLevantables } from '#ui/libro/levantable.ts';

prepararLevantables();

document.addEventListener(
  'pointerup',
  ({ target }) => {
    const tocada = target instanceof Element ? target.closest('.levantable') : null;
    if (tocada === null) return;
    // Su número es el camino de vuelta al papel.
    for (const numero of document.querySelectorAll<HTMLElement>('.levantable[data-levantada] .entera'))
      if (!tocada.contains(numero)) numero.click();
  },
  { capture: true },
);

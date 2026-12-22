/**
 * El índice de láminas en el navegador. Se levantan como en los capítulos, con dos diferencias: las piezas de cada una
 * llegan cuando se ve su hoja, y solo hay una en el aire.
 */
import { prepararLevantables } from '#ui/libro/levantable.ts';

const traidas = new WeakMap<HTMLElement, Promise<void>>();

async function traer(entrada: HTMLElement): Promise<void> {
  const [{ piezas = '' }, hueco] = [entrada.dataset, entrada.querySelector('.entrada__piezas')];
  const respuesta = await fetch(piezas);
  if (!respuesta.ok || hueco === null)
    throw new Error(`No llegan las piezas de «${entrada.dataset['lamina']}»`);
  hueco.innerHTML = await respuesta.text();
  delete entrada.dataset['viva'];
  prepararLevantables();
}

/** Una vez por lámina. Si falla, se vuelve a pedir la próxima vez que se toque. */
function pedir(entrada: HTMLElement): Promise<void> {
  const pedida = traidas.get(entrada) ?? traer(entrada);
  traidas.set(entrada, pedida);
  pedida.catch(() => traidas.delete(entrada));
  return pedida;
}

const vigia = new IntersectionObserver((vistas) => {
  for (const { isIntersecting, target } of vistas) {
    if (!isIntersecting || !(target instanceof HTMLElement)) continue;
    vigia.unobserve(target);
    pedir(target).catch(() => undefined);
  }
});
for (const entrada of document.querySelectorAll<HTMLElement>('.entrada[data-piezas]')) vigia.observe(entrada);

// La de la portadilla se levanta en su hoja, así que sus piezas hacen falta desde el principio.
for (const { dataset } of document.querySelectorAll<HTMLElement>('a[data-de-lamina]')) {
  const entrada = document.querySelector<HTMLElement>(`.entrada[data-lamina="${dataset['deLamina'] ?? ''}"]`);
  if (entrada !== null) pedir(entrada).catch(() => undefined);
}

document.addEventListener(
  'click',
  ({ target, isTrusted }) => {
    // Los toques que da este mismo código no cuentan.
    if (!isTrusted) return;
    const entrada = target instanceof Element ? target.closest<HTMLElement>('.entrada[data-piezas]') : null;
    if (entrada === null) return;
    // La que estuviera levantada vuelve al papel. Su número es el camino de vuelta.
    for (const numero of document.querySelectorAll<HTMLElement>('.levantable[data-levantada] .entera'))
      if (!entrada.contains(numero)) numero.click();
    // Se ha tocado antes de que lleguen sus piezas: se levanta en cuanto estén.
    if (entrada.dataset['viva'] !== 'espera' || !(target instanceof Element)) return;
    if (target.closest('.estampa, .entera') === null) return;
    const levantar = (): void => entrada.querySelector<HTMLElement>('.entera')?.click();
    pedir(entrada).then(levantar, () => undefined);
  },
  { capture: true },
);

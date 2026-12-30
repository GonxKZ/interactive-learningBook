/** Va en lugar de `herramientas/auditoria/rendimiento.ts`, solo para medir: cuántos renglones quedan libres antes de cada lámina. */
import { existsSync, readdirSync, readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { chromium } from '@playwright/test';
import { servirCarpeta } from './navegador/servidor.ts';

const SITIO = fileURLToPath(new URL('../../dist/', import.meta.url));
const LIBRO = `${SITIO}libro/`;
const conLamina = readdirSync(LIBRO).filter((capitulo) => {
  const pagina = `${LIBRO}${capitulo}/index.html`;
  return existsSync(pagina) && readFileSync(pagina, 'utf8').includes('class="levantable"');
});
const VENTANAS = [
  { width: 1366, height: 768 },
  { width: 1440, height: 900 },
  { width: 390, height: 844 },
  { width: 320, height: 640 },
  { width: 844, height: 390 },
];
const servidor = await servirCarpeta(SITIO);
const navegador = await chromium.launch({ channel: 'chrome' });
const mirar = async () => {
  await document.fonts.ready;
  for (let i = 0; i < 8; i += 1) await new Promise((listo) => requestAnimationFrame(listo));
  const paginas = document.querySelector<HTMLElement>('.paginas')!;
  const libro = document.querySelector('[data-libro]')!;
  const hojas = getComputedStyle(libro).getPropertyValue('--hojas').trim() === '2' ? 2 : 1;
  const ancho = paginas.clientWidth / hojas;
  const { left: principio, bottom } = paginas.getBoundingClientRect();
  const suelo = bottom - Number.parseFloat(getComputedStyle(paginas).paddingBottom);
  const seVe = (uno: Element | null): uno is HTMLElement => uno instanceof HTMLElement && uno.getClientRects().length > 0;
  const altoDe = (uno: Element): number => [...uno.getClientRects()].reduce((suma, { height }) => suma + height, 0);
  const paginaDe = (x: number): number => Math.floor((x - principio + paginas.scrollLeft) / ancho) + 1;
  const base = Number.parseFloat(getComputedStyle(paginas.querySelector(':scope > p') ?? paginas).lineHeight);
  const dice = (uno: Element | null): string =>
    uno === null
      ? '-'
      : `${uno.tagName.toLowerCase()}${typeof uno.className === 'string' && uno.className !== '' ? `.${uno.className.split(' ')[0] ?? ''}` : ''} ${(altoDe(uno) / base).toFixed(1)}${getComputedStyle(uno).breakInside === 'avoid' ? ' entero' : ''}`;
  return [...paginas.querySelectorAll<HTMLElement>(':scope > :is(.levantable, [data-flota], es-ejecucion)')].flatMap((lamina) => {
    if (lamina.matches('es-ejecucion') && getComputedStyle(lamina).breakBefore !== 'column') return [];
    let antes = lamina.previousElementSibling;
    while (antes !== null && !seVe(antes)) antes = antes.previousElementSibling;
    let detras = lamina.nextElementSibling;
    while (detras !== null && (!seVe(detras) || detras.matches('.otra-mitad'))) detras = detras.nextElementSibling;
    if (antes === null || detras === null) return [];
    const suyo = [...antes.getClientRects()].at(-1);
    if (suyo === undefined || !seVe(lamina)) return [];
    const pagina = paginaDe(lamina.getClientRects()[0]!.left);
    if (paginaDe(suyo.left) === pagina) return [];
    const enBlanco = antes.matches('.otra-mitad, .levantable') ? 1 : 0;
    let segundo = detras.nextElementSibling;
    while (segundo !== null && !seVe(segundo)) segundo = segundo.nextElementSibling;
    return [{ id: lamina.dataset['lamina'] ?? lamina.tagName, libres: enBlanco === 1 ? 0 : (suelo - suyo.bottom) / base, enBlanco: antes.hasAttribute('data-en-blanco'), antes: dice(antes), detras: dice(detras), segundo: dice(segundo), texto: detras.textContent!.trim().replaceAll(/\s+/gu, ' ').slice(0, 46), pagina, saltan: pagina - paginaDe(suyo.left) }];
  });
};
const cola = [...conLamina];
const huecos: string[] = [];
const obrero = async (): Promise<void> => {
  const contexto = await navegador.newContext({ locale: 'es-ES' });
  for (let capitulo = cola.shift(); capitulo !== undefined; capitulo = cola.shift()) {
    const page = await contexto.newPage();
    await page.setViewportSize(VENTANAS[0]!);
    await page.goto(`${servidor.origen}/libro/${capitulo}/`, { waitUntil: 'load', timeout: 120_000 });
    for (const ventana of VENTANAS) {
      await page.setViewportSize(ventana);
      for (const { id, libres, enBlanco, antes, detras, segundo, texto, pagina, saltan } of await page.evaluate(mirar))
        huecos.push([`${String(ventana.width)}x${String(ventana.height)}`, capitulo, id, String(pagina), enBlanco ? 'EN BLANCO' : libres.toFixed(1), String(saltan), antes, detras, segundo, texto].join('\t'));
    }
    await page.close();
  }
};
await Promise.all([obrero(), obrero(), obrero()]);
console.log(`medida / ${String(conLamina.length)} capítulos con lámina`);
for (const uno of huecos.toSorted()) console.log(`HUECO\t${uno}`);
await navegador.close();
await servidor.cerrar();

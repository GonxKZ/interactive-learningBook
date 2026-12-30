/** Va en lugar de `herramientas/auditoria/rendimiento.ts`, solo para medir: las páginas casi vacías que dejan las láminas. */
import { existsSync, readdirSync, readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { chromium } from '@playwright/test';
import type { Page } from '@playwright/test';
import { servirCarpeta } from './navegador/servidor.ts';

const SITIO = fileURLToPath(new URL('../../dist/', import.meta.url));
const LIBRO = `${SITIO}libro/`;
const conLamina = readdirSync(LIBRO).filter((capitulo) => {
  const pagina = `${LIBRO}${capitulo}/index.html`;
  return existsSync(pagina) && readFileSync(pagina, 'utf8').includes('class="levantable"');
});
const VENTANAS = [
  { width: 390, height: 844 },
  { width: 1366, height: 768 },
  { width: 320, height: 640 },
  { width: 1440, height: 900 },
  { width: 844, height: 390 },
  { width: 390, height: 844 },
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
  const { left: principio, top, bottom } = paginas.getBoundingClientRect();
  const { paddingTop, paddingBottom } = getComputedStyle(paginas);
  const cabe = bottom - top - Number.parseFloat(paddingTop) - Number.parseFloat(paddingBottom);
  const base = Number.parseFloat(getComputedStyle(paginas.querySelector(':scope > p') ?? paginas).lineHeight);
  const paginaDe = (x: number): number => Math.floor((x - principio + paginas.scrollLeft) / ancho) + 1;
  const esLamina = (uno: Element): boolean =>
    uno.matches('.levantable, .otra-mitad') || (uno.matches('es-ejecucion') && getComputedStyle(uno).breakBefore === 'column');
  interface Hoja { alto: number; lamina: string | null; dice: string[]; blanco: boolean }
  const hojasDe = new Map<number, Hoja>();
  const suya = (cual: number): Hoja => {
    const ya = hojasDe.get(cual) ?? { alto: 0, lamina: null, dice: [], blanco: false };
    hojasDe.set(cual, ya);
    return ya;
  };
  const orden: string[] = [];
  let ultimaDeTexto = 0;
  const rastro: string[] = [];
  for (const uno of paginas.children) {
    if (!(uno instanceof HTMLElement)) continue;
    const trozos = [...uno.getClientRects()].filter(({ width, height }) => width > 0 && height > 0);
    if (trozos.length === 0) continue;
    if (uno.matches('.levantable')) orden.push(uno.id);
    for (const { left, height, top: arriba } of trozos) {
      const cual = paginaDe(left);
      const hoja = suya(cual);
      rastro.push([cual, Math.round(arriba - top), Math.round(height)].join(' '));
      if (uno.hasAttribute('data-en-blanco')) hoja.blanco = true;
      else if (esLamina(uno)) hoja.lamina ??= uno.id === '' ? uno.className : uno.id;
      else {
        hoja.alto += height;
        hoja.dice.push(`${uno.tagName.toLowerCase()}${uno.className === '' ? '' : `.${String(uno.className).split(' ')[0] ?? ''}`} ${(height / base).toFixed(1)}${'sigue' in uno.dataset ? ' sigue' : ''}`);
        ultimaDeTexto = Math.max(ultimaDeTexto, cual);
      }
    }
  }
  const total = Math.max(...hojasDe.keys());
  const vacias: { cual: number; renglones: number; caben: number; antes: string; detras: string; dice: string; ultima: boolean }[] = [];
  for (let cual = 1; cual <= total; cual += 1) {
    const hoja = hojasDe.get(cual);
    const [antes, detras] = [hojasDe.get(cual - 1), hojasDe.get(cual + 1)];
    if (hoja !== undefined && hoja.lamina !== null) continue;
    const renglones = (hoja?.alto ?? 0) / base;
    if (renglones > 4) continue;
    vacias.push({ cual, renglones, caben: cabe / base, antes: antes?.lamina ?? (antes === undefined ? '-' : 'texto'), detras: detras?.lamina ?? (detras === undefined ? '-' : 'texto'), dice: hoja?.blanco === true ? 'EN BLANCO' : (hoja?.dice.join(' + ') ?? 'nada'), ultima: cual === ultimaDeTexto });
  }
  // Lo que se separa mal al partir un párrafo.
  const renglonesDe = (mitad: Element): number =>
    [...mitad.getClientRects()].reduce((suma, { height }) => suma + height, 0) / Number.parseFloat(getComputedStyle(mitad).lineHeight);
  const mitades = [...paginas.querySelectorAll(':scope > :is([data-partido], [data-sigue])')];
  const malPartidos = mitades.filter((mitad) => renglonesDe(mitad) < 1.5).map((mitad) => mitad.textContent.trim().slice(0, 50));
  // La primera mitad acaba en el borde de la derecha: si no, el corte ha caído a mitad de un renglón.
  const cortas = mitades.flatMap((mitad) => {
    if (!mitad.matches('[data-partido]')) return [];
    const texto = document.createRange();
    texto.selectNodeContents(mitad);
    const caja = [...mitad.getClientRects()].at(-1);
    const trozos = [...texto.getClientRects()].filter(({ width }) => width > 1);
    const fin = trozos.at(-1);
    if (caja === undefined || fin === undefined) return [];
    const falta = caja.right - Math.max(...trozos.filter(({ bottom: suelo }) => suelo > fin.top + 2).map(({ right }) => right).filter((x) => x <= caja.right + 4));
    return falta > 60 ? [`${falta.toFixed(0)} de ${caja.width.toFixed(0)}: ${mitad.textContent.trim().slice(-50)}`] : [];
  });
  const solos = [...paginas.querySelectorAll(':scope > .levantable')].flatMap((lamina) => {
    let antes = lamina.previousElementSibling;
    while (antes !== null && antes.getClientRects().length === 0) antes = antes.previousElementSibling;
    return antes !== null && /^H[1-6]$/u.test(antes.tagName) ? [antes.textContent.slice(0, 50)] : [];
  });
  const enteros = [...paginas.querySelectorAll(':scope > p:not([data-partido], [data-sigue])')].map((uno) => uno.innerHTML);
  return { vacias, orden, malPartidos, cortas, solos, rastro: rastro.join('|'), enteros, partidos: mitades.length / 2 };
};
const cola = [...conLamina];
const salen: string[] = [];
const suma = { layouts: 0, estilos: 0, capitulos: 0 };
const metricas = async (page: Page) => {
  const chrome = await page.context().newCDPSession(page);
  await chrome.send('Performance.enable');
  const { metrics } = await chrome.send('Performance.getMetrics');
  await chrome.detach();
  const de = (cual: string): number => metrics.find(({ name }) => name === cual)?.value ?? 0;
  return { layouts: de('LayoutCount'), estilos: de('RecalcStyleCount'), tarda: de('LayoutDuration') + de('RecalcStyleDuration') };
};
const obrero = async (): Promise<void> => {
  const contexto = await navegador.newContext({ locale: 'es-ES' });
  for (let capitulo = cola.shift(); capitulo !== undefined; capitulo = cola.shift()) {
    const page = await contexto.newPage();
    try {
      let primera: { rastro: string; orden: readonly string[] } | null = null;
      let escritos: readonly string[] = [];
      const suyas = [...readFileSync(`${LIBRO}${capitulo}/index.html`, 'utf8').matchAll(/<[a-z-]+[^>]*class="levantable"[^>]*>/gu)].flatMap(([etiqueta]) => /\sid="([^"]+)"/u.exec(etiqueta)?.[1] ?? []);
      for (const [vez, ventana] of VENTANAS.entries()) {
        await page.setViewportSize(ventana);
        if (vez === 0) await page.goto(`${servidor.origen}/libro/${capitulo}/`, { waitUntil: 'load', timeout: 120_000 });
        const { vacias, orden, malPartidos, cortas, solos, rastro, enteros, partidos } = await page.evaluate(mirar);
        const donde = `${String(ventana.width)}x${String(ventana.height)}\t${capitulo}`;
        if (vez === 0) {
          const { layouts, estilos, tarda } = await metricas(page);
          salen.push(`ABRIR\t${donde}\t${String(layouts)}\t${String(estilos)}\t${(tarda * 1000).toFixed(0)}`);
          suma.layouts += layouts;
          suma.estilos += estilos;
          suma.capitulos += 1;
          escritos = await page.evaluate(async () => {
            const suyo = new DOMParser().parseFromString(await (await fetch(location.pathname)).text(), 'text/html');
            return [...suyo.querySelectorAll('.paginas > p')].map((uno) => uno.innerHTML);
          });
        }
        for (const { cual, renglones, caben, antes, detras, dice, ultima } of vacias)
          salen.push(`VACIA\t${donde}\t${String(cual)}\t${renglones.toFixed(1)}\t${caben.toFixed(0)}\t${antes}\t${detras}\t${ultima ? 'ultima' : ''}\t${dice}`);
        for (const uno of malPartidos) salen.push(`MAL\t${donde}\t${uno}`);
        for (const uno of cortas) salen.push(`CORTA\t${donde}\t${uno}`);
        for (const uno of solos) salen.push(`TITULO\t${donde}\t${uno}`);
        salen.push(`PARTIDOS\t${donde}\t${String(partidos)}`);
        if (orden.join() !== suyas.join()) salen.push(`ORDEN\t${donde}\t${orden.join()}\t${suyas.join()}`);
        const quedan = new Set(escritos);
        const cambiados = enteros.filter((uno) => !quedan.has(uno));
        if (cambiados.length > 0) salen.push(`CAMBIADO\t${donde}\t${String(vez)}\t${String(cambiados.length)}\t${cambiados[0]?.slice(0, 300).replaceAll(/\s+/gu, ' ') ?? ''}`);
        if (vez === 0) primera = { rastro, orden };
        if (vez === VENTANAS.length - 1 && primera?.rastro !== rastro) {
          const [a, b] = [primera?.rastro.split('|') ?? [], rastro.split('|')];
          const lugar = a.findIndex((uno, i) => uno !== b[i]);
          salen.push(`VUELTA\t${donde}\t${String(a.length)}\t${String(b.length)}\t${String(lugar)}\t${a.slice(lugar, lugar + 3).join('|')}\t${b.slice(lugar, lugar + 3).join('|')}`);
        }
      }
    } catch (error) {
      salen.push(`FALLO\t${capitulo}\t${String(error).slice(0, 200).replaceAll(/\s+/gu, ' ')}`);
    }
    await page.close();
  }
};
await Promise.all([obrero(), obrero(), obrero()]);
console.log(`medida / ${String(conLamina.length)} capítulos con lámina, ${JSON.stringify(suma)}`);
for (const uno of salen.toSorted()) console.log(uno);
await navegador.close();
await servidor.cerrar();

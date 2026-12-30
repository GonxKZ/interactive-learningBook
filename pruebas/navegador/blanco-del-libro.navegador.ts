/** De usar y tirar: con cada manera de elegir el final de página, cuánto blanco queda en el libro y cuánto se aleja cada lámina. */
import { execFileSync } from 'node:child_process';
import { existsSync, readdirSync, readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { expect, test } from '@playwright/test';
import { servirCarpeta } from '#herramientas/auditoria/navegador/servidor.ts';
import type { Servidor } from '#herramientas/auditoria/navegador/servidor.ts';

const SITIO = fileURLToPath(new URL('../../dist/', import.meta.url));
if (!existsSync(`${SITIO}libro/`)) execFileSync('pnpm', ['build'], { stdio: 'inherit', env: { ...process.env, ESTRATOS_BORRADOR: '1' } });
const LIBRO = `${SITIO}libro/`;
const conLamina = (existsSync(LIBRO) ? readdirSync(LIBRO) : []).filter((capitulo) => {
  const pagina = `${LIBRO}${capitulo}/index.html`;
  return existsSync(pagina) && readFileSync(pagina, 'utf8').includes('class="levantable"');
});
const VENTANAS = [
  { width: 1366, height: 768 },
  { width: 1440, height: 900 },
  { width: 390, height: 844 },
];
let servidor: Servidor | null = null;
test.beforeAll(async () => {
  servidor = await servirCarpeta(SITIO);
});
test.afterAll(() => servidor?.cerrar());

for (const [i, capitulo] of conLamina.entries())
  test(`cuánto blanco queda (${i % 2 === 0 ? 'par' : 'impar'}) en «${capitulo}»`, async ({ page }) => {
    test.setTimeout(120_000);
    for (const manera of ['cerca', 'lleno', 'de-mas']) {
      await page.addInitScript((cual) => {
        Reflect.set(globalThis, 'MANERA', cual);
        Reflect.set(globalThis, 'MEDIDAS', 0);
      }, manera);
      await page.setViewportSize({ width: 1366, height: 768 });
      await page.goto(`${servidor?.origen ?? ''}/libro/${capitulo}/`);
      await expect(page.locator('[data-libro]')).toHaveAttribute('data-abierto', '');
      for (const ventana of VENTANAS) {
        await page.setViewportSize(ventana);
        const visto = await page.evaluate(async () => {
          await document.fonts.ready;
          for (let i = 0; i < 6; i += 1) await new Promise((listo) => requestAnimationFrame(listo));
          const medidas: unknown = Reflect.get(globalThis, 'MEDIDAS');
          Reflect.set(globalThis, 'MEDIDAS', 0);
          const paginas = document.querySelector('.paginas');
          const libro = document.querySelector('[data-libro]');
          if (paginas === null || libro === null) throw new Error('No hay libro');
          const hojas = getComputedStyle(libro).getPropertyValue('--hojas').trim() === '2' ? 2 : 1;
          const ancho = paginas.clientWidth / hojas;
          const marco = paginas.getBoundingClientRect();
          const suelo = marco.bottom - Number.parseFloat(getComputedStyle(paginas).paddingBottom);
          const renglon = Number.parseFloat(getComputedStyle(paginas).lineHeight);
          const paginaDe = (caja: DOMRect): number => Math.floor((caja.left - marco.left + paginas.scrollLeft) / ancho) + 1;
          const fines = new Map<number, number>();
          for (const uno of paginas.children) {
            if (uno.matches('.levantable, .otra-mitad')) continue;
            for (const caja of uno.getClientRects())
              if (caja.width > 0 && caja.height > 0) fines.set(paginaDe(caja), Math.max(fines.get(paginaDe(caja)) ?? 0, caja.bottom));
          }
          const ultima = Math.max(...fines.keys());
          const libres = new Map([...fines].filter(([pagina]) => pagina !== ultima).map(([pagina, fin]) => [pagina, Math.max(0, (suelo - fin) / renglon)]));
          const laminas = [...paginas.querySelectorAll(':scope > .levantable')].map((lamina) => {
            const suya = paginaDe(lamina.getBoundingClientRect());
            const origen: unknown = Reflect.get(lamina, 'origen');
            let antes: Node | null = origen instanceof Node ? origen.previousSibling : null;
            while (antes !== null && !(antes instanceof Element && !antes.matches('.levantable, .otra-mitad') && antes.getClientRects().length > 0)) antes = antes.previousSibling;
            const fin = antes instanceof Element ? [...antes.getClientRects()].at(-1) : undefined;
            const detras = lamina.nextElementSibling?.nextElementSibling ?? null;
            return {
              suya,
              lejos: fin === undefined ? null : suya - paginaDe(fin),
              antes: Number((libres.get(suya - 1) ?? -1).toFixed(1)),
              detras: detras === null ? '' : `${detras.tagName} ${getComputedStyle(detras).marginBlockStart} ${getComputedStyle(detras).textIndent}`,
            };
          });
          return {
            medidas,
            laminas,
            enBlanco: paginas.querySelectorAll('[data-en-blanco]').length,
            blanco: Number([...libres.values()].reduce((suma, uno) => suma + uno, 0).toFixed(1)),
            con6: [...libres.values()].filter((uno) => uno >= 6).length,
            con10: [...libres.values()].filter((uno) => uno >= 10).length,
            paginas: fines.size,
          };
        });
        console.log(`BLANCO ${JSON.stringify({ capitulo, manera, ventana: `${String(ventana.width)}x${String(ventana.height)}`, ...visto })}`);
      }
    }
  });

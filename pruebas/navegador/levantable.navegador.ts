/**
 * Una lámina dentro de su capítulo, abierto en Chrome, y lo que le cuesta al libro tenerla. Una lámina ocupa siempre
 * su página entera, así que ni pasar hojas la cambia a ella ni tocarla cambia de sitio el texto.
 */
import { fileURLToPath } from 'node:url';
import { devices, expect, test } from '@playwright/test';
import type { Page } from '@playwright/test';
import { servirCarpeta } from '#herramientas/auditoria/navegador/servidor.ts';
import type { Servidor } from '#herramientas/auditoria/navegador/servidor.ts';
import { construir } from '../construccion/construir.ts';

const RAIZ = new URL('../../', import.meta.url);
const PARRAFO =
  'El condensador guarda la carga, la puerta deja pasar la corriente y la línea de bit la lleva hasta el amplificador. ';
const TEXTO = Array.from({ length: 14 }, () => PARRAFO.repeat(6)).join('\n\n');

test.describe.configure({ mode: 'serial' });
let servidor: Servidor;
test.beforeAll(async () => {
  test.setTimeout(240_000);
  const { bien, avisos } = await construir('levantable', {
    'v2/dram.mdx': `${TEXTO}\n\n<Lamina id="lam-celda-dram" />\n\n${TEXTO}\n`,
  });
  expect(bien, avisos).toBe(true);
  servidor = await servirCarpeta(fileURLToPath(new URL('.cache/construccion/levantable/dist/', RAIZ)));
});
test.afterAll(() => servidor.cerrar());

interface Cuenta {
  /** Lo que ha cambiado dentro de la lámina. */
  readonly cambios: readonly string[];
  /** Las veces que el libro ha vuelto a repartir el texto en páginas. */
  readonly compuesto: number;
}

/** Empieza a contar en cuanto el libro se queda quieto. Lo que devuelve para la cuenta y la da. */
async function contar(pagina: Page): Promise<() => Promise<Cuenta>> {
  const cuenta = await pagina.evaluateHandle(async () => {
    await document.fonts.ready;
    for (let i = 0; i < 4; i += 1) await new Promise((listo) => requestAnimationFrame(listo));
    const [libro, lamina] = [document.querySelector('[data-libro]'), document.querySelector('.levantable')];
    if (libro === null || lamina === null) throw new Error('No hay lámina en el libro');
    const cambios: string[] = [];
    let compuesto = 0;
    const deLaLamina = new MutationObserver((vistos) => {
      for (const { type, target, attributeName } of vistos)
        cambios.push(`${type} ${attributeName ?? ''} ${target.nodeName}`);
    });
    deLaLamina.observe(lamina, { attributes: true, childList: true, characterData: true, subtree: true });
    // Al componer, el libro borra cuántos pliegos tiene y los vuelve a escribir.
    const delLibro = new MutationObserver((vistos) => {
      compuesto += vistos.length;
    });
    delLibro.observe(libro, { attributes: true, attributeFilter: ['style'] });
    return () => ({ cambios, compuesto });
  });
  return () => cuenta.evaluate((dar) => dar());
}

const pasar = (pagina: Page, tecla: string): Promise<void> =>
  pagina.evaluate(async (cual) => {
    const libro = document.querySelector('[data-libro]');
    const quieta = new Promise((listo) => {
      libro?.addEventListener('libro:pagina-quieta', listo, { once: true });
    });
    document.dispatchEvent(new KeyboardEvent('keydown', { key: cual, bubbles: true }));
    await quieta;
    // Lo que se haya pedido para el fotograma siguiente también cuenta.
    for (let i = 0; i < 3; i += 1) await new Promise((listo) => requestAnimationFrame(listo));
  }, tecla);

const { defaultBrowserType: _, ...TELEFONO } = devices['Pixel 7'];
const SITIOS = [
  { donde: 'en un ordenador', opciones: { viewport: { width: 1280, height: 800 } } },
  { donde: 'en un teléfono', opciones: TELEFONO },
];

for (const { donde, opciones } of SITIOS) {
  test.describe(donde, () => {
    test.use(opciones);

    test('pasar una hoja en la que no está la lámina no cambia nada en ella ni recompone el libro', async ({
      page,
    }) => {
      await page.goto(`${servidor.origen}/libro/dram/`);
      const dar = await contar(page);
      await pasar(page, 'ArrowRight');
      await pasar(page, 'ArrowLeft');
      expect(await dar()).toEqual({ cambios: [], compuesto: 0 });
    });

    test('leer una pieza en la lámina no recompone el libro, y al pasar la hoja se olvida', async ({
      page,
    }) => {
      await page.goto(`${servidor.origen}/libro/dram/#lam-celda-dram`);
      const dar = await contar(page);
      const lamina = page.locator('.levantable');
      const nombre = lamina.locator('.plancha a[data-senala]').first();
      if (donde === 'en un teléfono') {
        const caja = await nombre.boundingBox();
        if (caja === null) throw new Error('El nombre no se ve');
        await page.touchscreen.tap(caja.x + caja.width / 2, caja.y + caja.height / 2);
      } else await nombre.click();
      await expect(lamina).toHaveAttribute('data-contando', '');
      await pasar(page, 'ArrowRight');
      await expect(lamina).not.toHaveAttribute('data-contando');
      expect((await dar()).compuesto).toBe(0);
    });
  });
}

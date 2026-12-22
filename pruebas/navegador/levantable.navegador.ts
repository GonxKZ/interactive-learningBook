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
/** Un título, el párrafo que presenta un listado y el listado, que se parte entre dos páginas. */
const LISTADO = `## El listado

${PARRAFO}

\`\`\`c
${Array.from({ length: 34 }, (_, i) => `int linea_${String(i)} = ${String(i)};`).join('\n')}
\`\`\``;
const LAMINA = '<Lamina id="lam-celda-dram" />';

test.describe.configure({ mode: 'serial' });
let servidor: Servidor;
test.beforeAll(async () => {
  // Con el equipo ocupado, construir el libro lleva varios minutos.
  test.setTimeout(600_000);
  const { bien, avisos } = await construir('levantable', {
    'v1/dram.mdx': `${TEXTO}\n\n${LAMINA}\n\n${TEXTO}\n`,
    'v1/cache.mdx': `${TEXTO}\n\n${LISTADO}\n\n${LAMINA}\n\n${TEXTO}\n`,
    // Detrás no hay texto que llene la página.
    'v2/procesos.mdx': `${TEXTO}\n\n${LAMINA}\n`,
    'v2/hilos.mdx': `${PARRAFO}\n\n${LAMINA}\n`,
    // La que más tarda en dibujarse.
    'v1/fuera-de-orden.mdx': `${PARRAFO}\n\n<Lamina id="lam-nucleo-superescalar-zen-4" />\n`,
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
      // Levantarla trae el motor y compila sus sombreadores: sin tarjeta gráfica tarda.
      test.slow();
      await page.goto(`${servidor.origen}/libro/dram/#lam-celda-dram`);
      const dar = await contar(page);
      const lamina = page.locator('.levantable');
      // En un teléfono los nombres no van sobre el dibujo, sino en su lista.
      const nombre = lamina.locator('a[data-senala]').filter({ visible: true }).first();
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

/**
 * Lo que mide la hoja decide en qué línea cae todo lo de delante. Con muchas alturas se pasa por todos los casos: que
 * el listado acabe en una izquierda, en una derecha o justo al final.
 */
test('empiece donde empiece el texto, la lámina abre siempre un pliego', async ({ page }) => {
  test.setTimeout(120_000);
  for (const capitulo of ['cache', 'procesos', 'hilos']) {
    await page.setViewportSize({ width: 1366, height: 700 });
    await page.goto(`${servidor.origen}/libro/${capitulo}/`);
    const sitios: number[] = [];
    for (let alto = 700; alto <= 960; alto += 20) {
      await page.setViewportSize({ width: 1366, height: alto });
      sitios.push(
        await page.evaluate(async () => {
          await document.fonts.ready;
          for (let i = 0; i < 6; i += 1) await new Promise((listo) => requestAnimationFrame(listo));
          const [paginas, lamina] = [
            document.querySelector('.paginas'),
            document.querySelector('.levantable'),
          ];
          if (paginas === null || lamina === null) throw new Error('No hay lámina en el libro');
          const hasta = lamina.getBoundingClientRect().left - paginas.getBoundingClientRect().left;
          return Math.floor((hasta + paginas.scrollLeft) / (paginas.clientWidth / 2)) + 1;
        }),
      );
    }
    expect(
      sitios.filter((cual) => cual % 2 === 0),
      `${capitulo}: ${sitios.join(' ')}`,
    ).toEqual([]);
  }
});

test('de cerca lleva siempre su filete, también si el equipo se para a mitad de camino', async ({ page }) => {
  test.setTimeout(240_000);
  await page.setViewportSize({ width: 1366, height: 768 });
  await page.goto(`${servidor.origen}/libro/fuera-de-orden/#lam-nucleo-superescalar-zen-4`);
  const lamina = page.locator('.levantable');
  const estampa = lamina.locator('.vista.ancho');
  await expect(estampa).toBeInViewport({ ratio: 0.99 });
  const caja = await estampa.boundingBox();
  if (caja === null) throw new Error('La estampa no se ve');
  const capa = page.locator('.capa-de-lamina');
  for (let vez = 1; vez <= 10; vez += 1) {
    await page.mouse.click(caja.x + caja.width / 2, caja.y + caja.height / 2);
    await expect(lamina).toHaveAttribute('data-levantada', '', { timeout: 30_000 });
    // Una vez de cada dos, el equipo se queda parado y se pierde casi todo el viaje de la cámara.
    if (vez % 2 === 0)
      await page.evaluate(() => {
        const desde = performance.now();
        while (performance.now() - desde < 2500);
      });
    await expect(capa, `la vez ${String(vez)}`).toHaveAttribute('style', /--cerca: 1\.000/u, {
      timeout: 15_000,
    });
    await page.keyboard.press('Escape');
    await expect(capa).toHaveCount(0, { timeout: 15_000 });
  }
});

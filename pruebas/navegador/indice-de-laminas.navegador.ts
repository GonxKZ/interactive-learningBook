/**
 * El índice de láminas, construido de verdad y abierto en Chrome: cada lámina lleva a su sitio en el capítulo con el
 * número que tiene allí, todo cabe en su hoja, y al tocar una se levanta y vuelve al papel la que estuviera en el aire.
 */
import { fileURLToPath } from 'node:url';
import AxeBuilder from '@axe-core/playwright';
import { expect, test } from '@playwright/test';
import type { Locator, Page } from '@playwright/test';
import { servirCarpeta } from '#herramientas/auditoria/navegador/servidor.ts';
import type { Servidor } from '#herramientas/auditoria/navegador/servidor.ts';
import { construir } from '../construccion/construir.ts';

const RAIZ = new URL('../../', import.meta.url);
const capitulo = (...laminas: readonly string[]): string =>
  `Este capítulo tiene láminas.\n\n${laminas.map((id) => `<Lamina id="lam-${id}" />`).join('\n\n')}\n`;
/** Los textos más largos, una lámina que sale en dos capítulos y tres que no se levantan. */
const CAPITULOS = {
  'v1/leer-un-programa.mdx': capitulo('del-texto-al-programa', 'mapa-de-construcciones'),
  'v1/circuitos-con-memoria.mdx': capitulo(
    'biestable-sr-con-nand',
    'maquina-de-estados-en-hardware',
    'celda-sram-de-seis-transistores',
  ),
  'v1/dram.mdx': capitulo('organizacion-de-la-dram', 'celda-dram'),
  'v1/interrupciones.mdx': capitulo('carrera-con-un-manejador', 'camino-de-una-interrupcion'),
  'v2/llamadas-al-sistema.mdx': capitulo('tres-puertas-al-nucleo'),
  'v2/nucleo-y-privilegios.mdx': capitulo(
    'modos-del-procesador-y-puertas-de-entrada',
    'donde-vive-cada-servicio',
  ),
  'v2/arenas-pools-y-slabs.mdx': capitulo('slab-con-colores', 'cinco-asignadores-una-secuencia'),
  'v2/errores-de-memoria.mdx': capitulo('celda-dram', 'la-misma-direccion-otro-objeto'),
};
const VENTANAS = [
  { width: 320, height: 568 },
  { width: 390, height: 844 },
  { width: 820, height: 1180 },
  { width: 1024, height: 768 },
  { width: 1366, height: 768 },
  { width: 1440, height: 900 },
  { width: 1920, height: 1080 },
  { width: 844, height: 390 },
] as const;

test.describe.configure({ mode: 'serial' });
// Con la tarjeta gráfica del equipo. Donde no la hay, como en la CI, lo pinta el procesador.
test.use({ launchOptions: { args: ['--use-angle=gl', '--enable-gpu', '--ignore-gpu-blocklist'] } });
let servidor: Servidor;
test.beforeAll(async () => {
  // Con el equipo ocupado, construir el libro lleva varios minutos.
  test.setTimeout(900_000);
  const { bien, avisos } = await construir('indice-de-laminas', CAPITULOS);
  expect(bien, avisos).toBe(true);
  servidor = await servirCarpeta(fileURLToPath(new URL('.cache/construccion/indice-de-laminas/dist/', RAIZ)));
});
test.afterAll(() => servidor.cerrar());

const lamina = (pagina: Page, id: string): Locator => pagina.locator(`.paginas [data-lamina="lam-${id}"]`);
const levantadas = (pagina: Page): Promise<readonly (string | null)[]> =>
  pagina
    .locator('.paginas [data-levantada]')
    .evaluateAll((todas) => todas.map((una) => una.getAttribute('data-lamina')));

async function abrir(pagina: Page): Promise<void> {
  await pagina.goto(`${servidor.origen}/laminas/`);
  await pagina.evaluate(() => document.fonts.ready);
}

test('van en el orden del libro, y cada una lleva a su sitio con el número que tiene en su capítulo', async ({
  page,
}) => {
  test.setTimeout(120_000);
  await abrir(page);
  const filas = await page.locator('.paginas .entrada').evaluateAll((entradas) =>
    entradas.map((entrada) => ({
      id: entrada.getAttribute('data-lamina') ?? '',
      numero: entrada.querySelector('.entera')?.textContent?.trim() ?? null,
      donde: entrada.querySelector('.entrada__donde a')?.getAttribute('href') ?? '',
    })),
  );
  // `celda-dram` sale en dos capítulos, y aquí solo una vez.
  expect(filas.map(({ id }) => id.replace('lam-', ''))).toEqual([
    'del-texto-al-programa',
    'mapa-de-construcciones',
    'biestable-sr-con-nand',
    'maquina-de-estados-en-hardware',
    'celda-sram-de-seis-transistores',
    'organizacion-de-la-dram',
    'celda-dram',
    'carrera-con-un-manejador',
    'camino-de-una-interrupcion',
    'modos-del-procesador-y-puertas-de-entrada',
    'donde-vive-cada-servicio',
    'tres-puertas-al-nucleo',
    'slab-con-colores',
    'cinco-asignadores-una-secuencia',
    'la-misma-direccion-otro-objeto',
  ]);
  expect(filas.filter(({ numero }) => numero !== null).length).toBeGreaterThan(5);
  for (const [ruta, suyas] of Map.groupBy(filas, ({ donde }) => donde.split('#')[0] ?? '')) {
    await page.goto(`${servidor.origen}${ruta}`, { waitUntil: 'domcontentloaded' });
    for (const { id, numero, donde } of suyas) {
      const alli = page.locator(`main [id="${donde.split('#')[1] ?? ''}"]`);
      await expect(alli, `${id} no está en ${donde}`).toHaveCount(1);
      if (numero !== null)
        await expect(alli).toHaveAttribute('aria-label', new RegExp(`^${numero.replace('.', '\\.')}`, 'u'));
    }
  }
});

for (const ventana of VENTANAS) {
  test(`a ${ventana.width} × ${ventana.height} cada lámina cabe en su hoja`, async ({ page }) => {
    await page.setViewportSize(ventana);
    await abrir(page);
    const problemas = await page.evaluate(() => {
      const paginas = document.querySelector('.paginas');
      const hojas = document.querySelector('.hojas')?.getBoundingClientRect();
      if (paginas === null || hojas === undefined) return ['No hay libro'];
      const mide = (elemento: Element | null): DOMRect => elemento?.getBoundingClientRect() ?? new DOMRect();
      const ancho = Number.parseFloat(getComputedStyle(paginas).columnWidth);
      return [...paginas.querySelectorAll('.fila')].flatMap((fila) => {
        const nombre = fila.querySelector('.entrada')?.getAttribute('data-lamina') ?? '';
        const [caja, lectura, pregunta, donde, vista] = [
          fila,
          fila.querySelector('.entrada__lectura'),
          fila.querySelector('.entrada__pregunta'),
          fila.querySelector('.entrada__donde'),
          fila.querySelector('.vista'),
        ].map(mide);
        if (!caja || !lectura || !pregunta || !donde || !vista) return [nombre];
        return [
          caja.width > ancho + 1 ? 'se parte entre dos páginas' : '',
          caja.bottom > hojas.bottom ? 'se sale de la hoja' : '',
          pregunta.bottom > lectura.bottom + 1 ? 'la pregunta pisa el capítulo' : '',
          donde.bottom > caja.bottom + 1 ? 'el capítulo se sale de su sitio' : '',
          vista.width < 120 ? `el grabado mide ${Math.round(vista.width)} px` : '',
        ].flatMap((mal) => (mal === '' ? [] : [`${nombre}: ${mal}`]));
      });
    });
    expect(problemas).toEqual([]);
  });
}

test('sus grabados se ven, y los de otras hojas no se piden', async ({ page }) => {
  await abrir(page);
  const primero = lamina(page, 'del-texto-al-programa').locator('img[data-papel="claro"]');
  await expect.poll(() => primero.evaluate((img: HTMLImageElement) => img.naturalWidth)).toBe(280);
  const oscuros = await page.evaluate(() =>
    performance.getEntriesByType('resource').filter(({ name }) => name.includes('-oscuro.svg')),
  );
  expect(oscuros).toEqual([]);
});

test('con el teclado se levanta por su número, y vuelve al papel con Escape', async ({ page }) => {
  await abrir(page);
  const una = lamina(page, 'del-texto-al-programa');
  const numero = una.getByRole('button', { name: 'Lámina 1.' });
  await numero.focus();
  await page.keyboard.press('Enter');
  await expect(una).toHaveAttribute('data-contando', '');
  await expect(una.locator('.relato[data-presente]')).toBeVisible();
  await expect(una.locator('.entrada__pregunta')).toBeHidden();
  await page.keyboard.press('Escape');
  await expect(una).not.toHaveAttribute('data-contando');
  await expect(una.locator('.entrada__pregunta')).toBeVisible();
});

test('sin JavaScript están los grabados, las preguntas y el camino al capítulo', async ({ browser }) => {
  const pagina = await (await browser.newContext({ javaScriptEnabled: false })).newPage();
  await pagina.goto(`${servidor.origen}/laminas/`);
  const una = lamina(pagina, 'del-texto-al-programa');
  await expect(una.locator('img[data-papel="claro"]')).toBeVisible();
  await expect(una.locator('.entrada__pregunta')).toBeVisible();
  await expect(una.getByRole('link', { name: /^Capítulo 1·/u })).toBeVisible();
  await pagina.context().close();
});

test('no hay faltas de accesibilidad', async ({ page }) => {
  await abrir(page);
  const { violations } = await new AxeBuilder({ page }).analyze();
  expect(violations.map(({ id, nodes }) => `${id}: ${nodes[0]?.html ?? ''}`)).toEqual([]);
});

test.describe('con el dedo', () => {
  test.use({
    viewport: { width: 390, height: 844 },
    hasTouch: true,
    isMobile: true,
  });

  test('se levanta la que se toca, y la que estaba en el aire vuelve al papel', async ({ page }) => {
    test.setTimeout(120_000);
    await abrir(page);
    // La segunda hoja, que lleva dos láminas.
    await lamina(page, 'mapa-de-construcciones').scrollIntoViewIfNeeded();
    await page.waitForTimeout(800);
    await lamina(page, 'mapa-de-construcciones').locator('.estampa').tap();
    await expect.poll(() => levantadas(page), { timeout: 40_000 }).toEqual(['lam-mapa-de-construcciones']);
    await page.waitForTimeout(1500);
    await lamina(page, 'biestable-sr-con-nand').locator('.estampa').tap();
    await expect.poll(() => levantadas(page), { timeout: 40_000 }).toEqual(['lam-biestable-sr-con-nand']);
  });

  test('arrastrar encima de un grabado pasa la hoja y no levanta nada', async ({ page }) => {
    await abrir(page);
    await lamina(page, 'mapa-de-construcciones').scrollIntoViewIfNeeded();
    await page.waitForTimeout(800);
    const grabado = lamina(page, 'mapa-de-construcciones').locator('.estampa');
    const caja = await grabado.boundingBox();
    if (caja === null) throw new Error('No se ve el grabado');
    const chrome = await page.context().newCDPSession(page);
    const y = caja.y + caja.height / 2;
    const dedo = (type: 'touchStart' | 'touchMove' | 'touchEnd', x?: number): Promise<unknown> =>
      chrome.send('Input.dispatchTouchEvent', { type, touchPoints: x === undefined ? [] : [{ x, y }] });
    const [desde, hasta] = [caja.x + caja.width - 20, caja.x + 10];
    await dedo('touchStart', desde);
    for (let paso = 1; paso <= 10; paso += 1) {
      await dedo('touchMove', desde + ((hasta - desde) * paso) / 10);
      await page.waitForTimeout(16);
    }
    await dedo('touchEnd');
    await expect.poll(async () => (await grabado.boundingBox())?.x ?? 0).toBeLessThan(0);
    expect(await levantadas(page)).toEqual([]);
  });
});

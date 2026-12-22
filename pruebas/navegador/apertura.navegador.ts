/**
 * La tapa y el primer pliego, construidos de verdad y abiertos en Chrome: se abre con el ratón, con el dedo y con el
 * teclado, todo cabe en su página en cualquier ventana, y sin JavaScript o sin movimiento se lee lo mismo.
 */
import { fileURLToPath } from 'node:url';
import AxeBuilder from '@axe-core/playwright';
import { expect, test } from '@playwright/test';
import type { Page } from '@playwright/test';
import { servirCarpeta } from '#herramientas/auditoria/navegador/servidor.ts';
import type { Servidor } from '#herramientas/auditoria/navegador/servidor.ts';
import { construir } from '../construccion/construir.ts';

const RAIZ = new URL('../../', import.meta.url);
const VENTANAS = [
  { width: 320, height: 568 },
  { width: 390, height: 844 },
  { width: 820, height: 1180 },
  { width: 1024, height: 768 },
  { width: 1280, height: 720 },
  { width: 1920, height: 1080 },
] as const;

test.describe.configure({ mode: 'serial' });
let servidor: Servidor;
test.beforeAll(async () => {
  test.setTimeout(180_000);
  const { bien, registro } = await construir('apertura', {
    'v2/hilos.mdx': 'Un proceso puede tener varios hilos.',
  });
  expect(bien, registro).toBe(true);
  servidor = await servirCarpeta(fileURLToPath(new URL('.cache/construccion/apertura/dist/', RAIZ)));
});
test.afterAll(() => servidor.cerrar());

const abierto = (pagina: Page) => expect(pagina.locator('html')).toHaveAttribute('data-abierto', '');
const cerrado = (pagina: Page) => expect(pagina.locator('html')).not.toHaveAttribute('data-abierto');
const tapa = (pagina: Page) => pagina.getByRole('button', { name: /Abrir el libro/u });

test('el libro empieza cerrado, y debajo de la tapa no se puede tocar nada', async ({ page }) => {
  await page.goto(servidor.origen);
  await cerrado(page);
  await expect(tapa(page)).toBeVisible();
  await expect(page.locator('[data-libro]')).toHaveAttribute('inert', '');
  await page.keyboard.press('ArrowLeft');
  await page.waitForTimeout(200);
  await cerrado(page);
});

test('se abre con un toque, y al volver sigue abierto', async ({ page }) => {
  await page.goto(servidor.origen);
  await tapa(page).click();
  await abierto(page);
  await expect(page.getByRole('heading', { level: 1, name: 'Estratos' })).toBeVisible();
  await expect(page.locator('[data-libro]')).not.toHaveAttribute('inert');
  await page.reload();
  await abierto(page);
});

test('la flecha abre la tapa y no pasa ninguna página', async ({ page }) => {
  await page.goto(servidor.origen);
  await page.keyboard.press('ArrowRight');
  await abierto(page);
  await expect(page.getByRole('heading', { level: 1, name: 'Estratos' })).toBeInViewport();
});

test('si se suelta la tapa a medio levantar, se cierra; pasada la mitad, se abre', async ({ page }) => {
  await page.setViewportSize({ width: 1440, height: 900 });
  await page.goto(servidor.origen);
  const caja = await tapa(page).boundingBox();
  if (caja === null) throw new Error('la tapa no se ve');
  const [borde, medio] = [caja.x + caja.width - 40, caja.y + caja.height / 2];
  const llevar = async (hasta: number): Promise<void> => {
    await page.mouse.move(borde, medio);
    await page.mouse.down();
    await page.mouse.move(hasta, medio, { steps: 12 });
    await page.waitForTimeout(120);
    await page.mouse.move(hasta - 1, medio);
    await page.mouse.up();
  };
  await llevar(caja.x + caja.width * 0.6);
  await page.waitForTimeout(1500);
  await cerrado(page);
  await llevar(caja.x - caja.width * 0.3);
  await abierto(page);
});

test('sin movimiento, la tapa se quita de golpe y la línea ya está escrita', async ({ browser }) => {
  const contexto = await browser.newContext({ reducedMotion: 'reduce' });
  const pagina = await contexto.newPage();
  await pagina.goto(servidor.origen);
  await tapa(pagina).click();
  await abierto(pagina);
  const invisibles = await pagina
    .locator('.paginas .letras text:not(.respuesta)')
    .evaluateAll((letras) => letras.filter((letra) => getComputedStyle(letra).opacity !== '1').length);
  expect(invisibles).toBe(0);
  await contexto.close();
});

test('sin JavaScript no hay tapa: están el título, los seis grabados y lo que se ha cambiado', async ({
  browser,
}) => {
  const contexto = await browser.newContext({ javaScriptEnabled: false });
  const pagina = await contexto.newPage();
  await pagina.goto(servidor.origen);
  await expect(tapa(pagina)).toBeHidden();
  await expect(pagina.getByRole('heading', { level: 1, name: 'Estratos' })).toBeVisible();
  await expect(pagina.locator('.parada figcaption')).toHaveCount(6);
  await expect(pagina.locator('[data-intro]').first()).toBeHidden();
  await contexto.close();
});

for (const ventana of VENTANAS)
  test(`a ${ventana.width} × ${ventana.height} cada cosa cabe en su página`, async ({ page }) => {
    await page.setViewportSize(ventana);
    await page.goto(`${servidor.origen}#p1`);
    await abierto(page);
    const fuera = await page.evaluate(() => {
      const hoja = document.querySelector('.hojas')?.getBoundingClientRect();
      const lamina = document.querySelector('.pliego__lamina')?.getBoundingClientRect();
      if (hoja === undefined || lamina === undefined) return ['no hay libro'];
      const dentro = [
        ...document.querySelectorAll<HTMLElement>('.paginas .pliego :is(h1, p:not(.solo-lectores))'),
      ];
      return dentro.flatMap((texto) => {
        const caja = texto.getBoundingClientRect();
        const alPie = texto.closest('.pliego__pie') !== null;
        const malo =
          caja.bottom > hoja.bottom - 4 || caja.top < hoja.top || (alPie ? caja.top < lamina.bottom : false);
        return malo
          ? [`${texto.textContent.trim().slice(0, 40)}: ${Math.round(caja.bottom - hoja.bottom)}`]
          : [];
      });
    });
    expect(fuera).toEqual([]);
    expect(
      await page.evaluate(() => document.documentElement.scrollWidth <= document.documentElement.clientWidth),
    ).toBe(true);
  });

test('la tecla del dibujo se puede pulsar con el dedo', async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto(`${servidor.origen}#p1`);
  const caja = await page.locator('.paginas .plancha[data-cual="de-pie"] [data-intro]').boundingBox();
  expect(caja?.width).toBeGreaterThanOrEqual(44);
  expect(caja?.height).toBeGreaterThanOrEqual(40);
});

test('al pulsar Intro sale la película o, si aquí no se puede pintar, se llega a los grabados', async ({
  page,
}) => {
  test.setTimeout(90_000);
  await page.setViewportSize({ width: 1280, height: 720 });
  await page.goto(`${servidor.origen}#p1`);
  await page.keyboard.press('Enter');
  await page.waitForFunction(
    () => document.documentElement.dataset['rodando'] !== undefined || location.hash === '#descenso',
    null,
    { timeout: 60_000 },
  );
  if ((await page.locator('html[data-rodando]').count()) === 0) return;
  await page.keyboard.press('Escape');
  await expect(page.locator('html')).not.toHaveAttribute('data-rodando');
  await expect(page.locator('.escenario canvas')).toHaveCount(0);
});

test('no hay faltas de accesibilidad, ni con el libro cerrado ni abierto', async ({ page }) => {
  await page.goto(servidor.origen);
  expect((await new AxeBuilder({ page }).analyze()).violations).toEqual([]);
  await tapa(page).click();
  await abierto(page);
  expect((await new AxeBuilder({ page }).analyze()).violations).toEqual([]);
});

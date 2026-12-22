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

type Punto = readonly [x: number, y: number];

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

// Sin tarjeta gráfica, cada imagen de la tapa cuesta mucho: se le da tiempo.
const abierto = (pagina: Page) =>
  expect(pagina.locator('html')).toHaveAttribute('data-abierto', '', { timeout: 15_000 });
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
        // El pie de la izquierda y el de la derecha no se ven siempre a la vez.
        if (caja.height === 0) return [];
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

/** Lleva un dedo de un sitio a otro. Playwright solo sabe dar toques. */
async function arrastrar(pagina: Page, [x0, y0]: Punto, [x1, y1]: Punto): Promise<void> {
  const cdp = await pagina.context().newCDPSession(pagina);
  const dedo = (type: 'touchStart' | 'touchMove', x: number, y: number) =>
    cdp.send('Input.dispatchTouchEvent', { type, touchPoints: [{ x, y }] });
  await dedo('touchStart', x0, y0);
  for (let i = 1; i <= 12; i += 1)
    await dedo('touchMove', x0 + ((x1 - x0) * i) / 12, y0 + ((y1 - y0) * i) / 12);
  // Parado un momento antes de soltar: que no cuente como un empujón.
  await pagina.waitForTimeout(150);
  await dedo('touchMove', x1, y1);
  await cdp.send('Input.dispatchTouchEvent', { type: 'touchEnd', touchPoints: [] });
  await cdp.detach();
}

test.describe('con el dedo', () => {
  test.use({ hasTouch: true, isMobile: true, viewport: { width: 390, height: 844 } });

  /** Toca la tecla Intro del dibujo. Donde no se puede pintar en 3D lleva a los grabados, y no hay más que probar. */
  async function ponerLaPelicula(pagina: Page): Promise<void> {
    await pagina.goto(`${servidor.origen}#p2`);
    const tecla = await pagina.locator('.paginas .plancha[data-cual="de-pie"] [data-intro]').boundingBox();
    if (tecla === null) throw new Error('la tecla no se ve');
    await pagina.touchscreen.tap(tecla.x + tecla.width / 2, tecla.y + tecla.height / 2);
    await pagina.waitForFunction(
      () => document.documentElement.dataset['rodando'] !== undefined || location.hash === '#descenso',
      null,
      { timeout: 60_000 },
    );
    test.skip((await pagina.locator('html[data-rodando]').count()) === 0, 'aquí no se puede pintar en 3D');
  }

  test('un toque abre la tapa', async ({ page }) => {
    await page.goto(servidor.origen);
    await page.touchscreen.tap(195, 500);
    await abierto(page);
    await expect(page.getByRole('heading', { level: 1, name: 'Estratos' })).toBeInViewport();
  });

  test('la tapa se lleva con el dedo: a medias se cierra y del todo se abre', async ({ page }) => {
    await page.goto(servidor.origen);
    await arrastrar(page, [360, 420], [250, 420]);
    await page.waitForTimeout(1500);
    await cerrado(page);
    await arrastrar(page, [360, 420], [5, 420]);
    await abierto(page);
  });

  test('tocar la película la para y dice qué se ha tocado; tocarlo otra vez la sigue', async ({ page }) => {
    test.setTimeout(120_000);
    await ponerLaPelicula(page);
    await page.waitForTimeout(400);
    await page.touchscreen.tap(195, 330);
    const rotulo = page.locator('.escenario .rotulo');
    await expect(rotulo).toBeVisible();
    await expect(rotulo).not.toBeEmpty();
    const perfil = page.locator('.paginas [data-perfil]');
    const parada = await perfil.getAttribute('aria-valuenow');
    await page.waitForTimeout(600);
    expect(await perfil.getAttribute('aria-valuenow')).toBe(parada);
    await page.touchscreen.tap(195, 330);
    await expect(rotulo).toHaveCount(0);
  });

  test('con el dedo se gira la película y no se pasa la página', async ({ page }) => {
    test.setTimeout(120_000);
    await ponerLaPelicula(page);
    const donde = page.url();
    await arrastrar(page, [300, 300], [80, 320]);
    await page.waitForTimeout(700);
    expect(page.url()).toBe(donde);
    await expect(page.locator('html')).toHaveAttribute('data-rodando', '');
  });

  test('un toque en el perfil lleva la película a ese momento', async ({ page }) => {
    test.setTimeout(120_000);
    await ponerLaPelicula(page);
    const perfil = page.locator('.paginas [data-perfil]');
    const caja = await perfil.boundingBox();
    if (caja === null) throw new Error('el perfil no se ve');
    await page.touchscreen.tap(caja.x + caja.width * 0.5, caja.y + caja.height / 2);
    await expect
      .poll(async () => Number(await perfil.getAttribute('aria-valuenow')), { timeout: 30_000 })
      .toBeGreaterThan(14);
  });
});

test('no hay faltas de accesibilidad, ni con el libro cerrado ni abierto', async ({ page }) => {
  await page.goto(servidor.origen);
  expect((await new AxeBuilder({ page }).analyze()).violations).toEqual([]);
  await tapa(page).click();
  await abierto(page);
  expect((await new AxeBuilder({ page }).analyze()).violations).toEqual([]);
});

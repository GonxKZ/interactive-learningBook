/**
 * El visor de texto y tiempo en Chrome: que las barras crecen con el dedo, que cada nombre enciende su objeto y que
 * las seis escenas caben, del teléfono a la pantalla grande.
 */
import AxeBuilder from '@axe-core/playwright';
import { expect, test } from '@playwright/test';
import type { Locator, Page } from '@playwright/test';
import { servirMuestra } from '../laboratorio/sitio.ts';
import type { Sitio } from '../laboratorio/sitio.ts';

test.describe.configure({ mode: 'default', timeout: 90_000 });
let sitio: Sitio | null = null;
test.beforeAll(async () => {
  test.setTimeout(120_000);
  sitio = await servirMuestra('/src/ui/instrumentos/ins-texto-y-tiempo/Vista.muestra.astro');
});
test.afterAll(async () => {
  await sitio?.cerrar();
});

const ESCENAS = ['dos-llamadas', 'recuerda', 'parentesis', 'solar', 'colgante-y-fuga', 'libre'] as const;
type Escena = (typeof ESCENAS)[number];

const escena = (pagina: Page, cual: Escena) => pagina.locator('estratos-banco').nth(ESCENAS.indexOf(cual));
const pieza = (donde: Locator, id: string) => donde.locator(`[data-pieza="${id}"]`);

async function abrir(pagina: Page, cuales: readonly Escena[], ancho = 548): Promise<string[]> {
  const errores: string[] = [];
  pagina.on('pageerror', ({ message }) => errores.push(message));
  pagina.on('console', (mensaje) => {
    if (mensaje.type() === 'error' || mensaje.type() === 'warning') errores.push(mensaje.text());
  });
  await pagina.setViewportSize({ width: ancho, height: 900 });
  await pagina.goto(sitio?.url ?? '');
  for (const cual of cuales) {
    const una = escena(pagina, cual);
    await una.scrollIntoViewIfNeeded();
    await expect(una).toHaveAttribute('data-viva', '', { timeout: 30_000 });
    const mirar = una.getByRole('button', { name: 'Prefiero mirar sin apostar' });
    if (await mirar.isVisible()) await mirar.click();
  }
  return errores;
}

/** Va a un paso tecleando en la tira. */
async function irAl(donde: Locator, paso: number): Promise<void> {
  const tira = donde.getByRole('slider', { name: 'La tira del tiempo' });
  await tira.focus();
  await tira.press('Home');
  for (let dados = 0; dados < paso; dados += 1) await tira.press('ArrowRight');
  await llegar(donde, paso);
}

/** Espera a que la tira marque ese paso y el dibujo haya llegado a él. */
async function llegar(donde: Locator, paso: number): Promise<void> {
  await expect(donde.getByRole('slider', { name: 'La tira del tiempo' })).toHaveValue(String(paso));
  await expect
    .poll(async () =>
      donde
        .locator('.banco__dibujo')
        .first()
        .evaluate((dibujo) => getComputedStyle(dibujo).getPropertyValue('--paso')),
    )
    .toBe(String(paso));
}

const anchoDe = async (donde: Locator): Promise<number> => (await donde.boundingBox())?.width ?? 0;

test('las barras crecen con el tiempo, también a medio paso', async ({ page }) => {
  const errores = await abrir(page, ['dos-llamadas']);
  const una = escena(page, 'dos-llamadas');
  await irAl(una, 4);
  const sitioDeX = pieza(una, 'objeto-1').locator('.tyt__sitio');
  const antes = await anchoDe(sitioDeX);
  await irAl(una, 5);
  const despues = await anchoDe(sitioDeX);
  expect(despues).toBeGreaterThan(antes + 5);

  const tira = una.locator('.tira__cuerpo');
  const caja = await tira.boundingBox();
  if (caja === null) throw new Error('La tira no se ve');
  const enElPaso = (paso: number) => [caja.x + (caja.width * paso) / 15, caja.y + caja.height / 2] as const;
  await page.mouse.move(...enElPaso(5));
  await page.mouse.down();
  await page.mouse.move(...enElPaso(4.5), { steps: 6 });
  await expect.poll(async () => anchoDe(sitioDeX)).toBeLessThan(despues - 2);
  expect(await anchoDe(sitioDeX)).toBeGreaterThan(antes + 2);
  await page.mouse.up();
  expect(errores).toEqual([]);
});

test('señalar un nombre en el texto enciende el objeto de esa llamada', async ({ page }) => {
  await abrir(page, ['dos-llamadas']);
  const una = escena(page, 'dos-llamadas');
  const uso = pieza(una, 'uso/contar/1/0');
  for (const [paso, objeto] of [
    [5, 'objeto-1'],
    [11, 'objeto-2'],
  ] as const) {
    await irAl(una, paso);
    await uso.hover();
    await expect(pieza(una, objeto)).toHaveAttribute('data-vecina', '');
    await page.mouse.move(0, 0);
  }
});

test('la flecha del puntero colgante llega hasta el presente y allí no hay barra', async ({ page }) => {
  await abrir(page, ['colgante-y-fuga']);
  const una = escena(page, 'colgante-y-fuga');
  await irAl(una, 7);
  const flecha = una.locator('.tyt__flecha');
  await expect(flecha).toHaveAttribute('data-colgante', '');
  await expect(flecha).toHaveAttribute('aria-label', /lleva a donde estuvo x/u);
  const [punta, muerta] = [await flecha.boundingBox(), await pieza(una, 'objeto-1').first().boundingBox()];
  expect(punta?.x ?? 0).toBeGreaterThan((muerta?.x ?? 0) + (muerta?.width ?? 0));
});

test('en los paréntesis el lector pide y devuelve, y el hueco se ve', async ({ page }) => {
  await abrir(page, ['parentesis']);
  const una = escena(page, 'parentesis');
  await expect(una.getByRole('radio', { name: 'De malloc' })).toBeChecked();
  // Empieza `main`, y lo primero solo puede ser pedir `a`.
  await irAl(una, 2);
  for (const accion of [/Se piden 16 bytes para b/u, /Se libera a/u])
    await una.getByRole('button', { name: accion }).click();
  await expect(una.locator('.tyt__libre')).toHaveAttribute('aria-label', /24 bytes libres/u);
  await una.getByRole('button', { name: /Se piden 8 bytes para c/u }).click();
  await expect(una.locator('.tyt__libre')).toHaveAttribute('aria-label', /16 bytes libres/u);
});

test('en los paréntesis, lo que se cuenta y lo que se ve van en el mismo paso', async ({ page }) => {
  await abrir(page, ['parentesis']);
  const una = escena(page, 'parentesis');
  /** Qué parte de cada barra está dibujada. En reposo tienen que estar enteras: crecen con el paso que las trae. */
  const dibujado = () =>
    una.locator('.tyt__barra').evaluateAll((barras) =>
      barras.map((barra) => {
        const sitio = barra.querySelector('.tyt__sitio');
        if (sitio === null) throw new Error('Una barra sin sitio');
        return Math.round((100 * sitio.getBoundingClientRect().width) / barra.getBoundingClientRect().width);
      }),
    );
  for (const [zona, pasos] of [
    ['De la pila', 12],
    ['De malloc', 9],
  ] as const) {
    await una.getByRole('radio', { name: zona }).click();
    await irAl(una, 0);
    for (let paso = 1; paso <= pasos; paso += 1) {
      await una.getByRole('slider', { name: 'La tira del tiempo' }).press('ArrowRight');
      await llegar(una, paso);
      expect(Math.min(100, ...(await dibujado())), `${zona}, paso ${paso}`).toBeGreaterThan(95);
    }
  }
  await irAl(una, 4);
  await expect(una.locator('.banco__relato').first()).toContainText('free libera el bloque de la línea 5');
  await expect(una.locator('.tyt__trozo:not(.tyt__trozo--devuelto)')).toHaveCount(1);
});

test('si no compila, se dice por qué sin tener que tocar nada', async ({ page }) => {
  await abrir(page, ['libre']);
  const una = escena(page, 'libre');
  await una.getByRole('radio', { name: 'static int x', exact: true }).click();
  await una.getByRole('radio', { name: /Consigo misma/u }).click();
  await expect(una.locator('.tyt__diagnostico')).toBeVisible();
  await expect(una.locator('.tyt__diagnostico')).toContainText(/^No compila\. En C, .*GCC/u);
});

/** Lo que está escrito en una caja más estrecha que ello. Un valor que no cabe se encoge hasta desaparecer: ese no. */
const cortados = (dibujos: Locator): Promise<readonly string[]> =>
  dibujos.evaluateAll((todos) =>
    todos.flatMap((uno) =>
      [
        ...uno.querySelectorAll(
          '.tyt__linea > code, .tyt__plano, .tyt__salida, .tyt__memoria, .tyt__valor:not([data-ultimo]) > b',
        ),
      ]
        .filter((parte) => parte.clientWidth > 0 && parte.scrollWidth > parte.clientWidth + 1)
        .map((parte) => parte.textContent),
    ),
  );

test('del teléfono a la pantalla grande caben las seis escenas, sin cortar nada ni cambiar de alto', async ({
  page,
}) => {
  test.setTimeout(180_000);
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await abrir(page, ESCENAS);
  for (const ancho of [320, 390, 768, 1024, 1440, 1920]) {
    await page.setViewportSize({ width: ancho, height: 900 });
    for (const cual of ESCENAS) {
      const dibujos = escena(page, cual).locator('.banco__dibujo');
      const alto = () =>
        dibujos.evaluateAll((todos) => todos.map((uno) => Math.round(uno.getBoundingClientRect().height)));
      const tira = escena(page, cual).getByRole('slider', { name: 'La tira del tiempo' });
      await tira.press('Home');
      const alPrincipio = await alto();
      await tira.press('End');
      expect(await alto(), `${cual} a ${ancho}`).toEqual(alPrincipio);
      expect(await cortados(dibujos), `${cual} a ${ancho}`).toEqual([]);
    }
    const sobra = () =>
      page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth);
    expect(await sobra(), `a ${ancho}`).toBe(0);
  }
});

test('en cada paso se ven el renglón que se ejecuta y la barra que lleva debajo', async ({ page }) => {
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await abrir(page, ['solar']);
  // Una página en la que el programa no cabe entero.
  await page.addStyleTag({ content: '.banco * { --alto-de-dibujo: 20rem !important; }' });
  const una = escena(page, 'solar');
  const tira = una.getByRole('slider', { name: 'La tira del tiempo' });
  for (const ancho of [320, 548]) {
    await page.setViewportSize({ width: ancho, height: 900 });
    await irAl(una, 0);
    const pasos = Number(await tira.getAttribute('max'));
    for (let paso = 1; paso <= pasos; paso += 1) {
      await tira.press('ArrowRight');
      await llegar(una, paso);
      const tapado = await una.locator('.tyt__hoja').evaluate((hoja) => {
        const renglon = hoja.querySelector<HTMLElement>('.tyt__linea[data-ahora]');
        if (renglon === null) return [];
        const { top, bottom } = hoja.getBoundingClientRect();
        const barras = [...hoja.querySelectorAll<HTMLElement>('.tyt__barra')].filter(
          ({ style }) => style.gridRowStart === renglon.style.gridRowStart,
        );
        return [renglon, ...barras]
          .map((parte) => ({ que: parte.className, caja: parte.getBoundingClientRect() }))
          .filter(({ caja }) => caja.top < top - 1 || caja.bottom > bottom + 1)
          .map(({ que, caja }) => `${que}: ${Math.round(caja.bottom - bottom)} px por debajo`);
      });
      expect(tapado, `a ${ancho}, paso ${paso}`).toEqual([]);
    }
  }
});

for (const tema of ['light', 'dark'] as const) {
  test(`es accesible con el tema ${tema === 'light' ? 'claro' : 'oscuro'}`, async ({ page }) => {
    await page.emulateMedia({ colorScheme: tema });
    await abrir(page, ESCENAS);
    await irAl(escena(page, 'dos-llamadas'), 5);
    const { violations } = await new AxeBuilder({ page }).include('main').analyze();
    expect(violations.map(({ id, nodes }) => [id, nodes.map(({ target }) => target)])).toEqual([]);
  });
}

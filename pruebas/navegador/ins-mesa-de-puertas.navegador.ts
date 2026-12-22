/** La mesa de puertas en Chrome: las palancas, la corriente, las puertas que se abren y lo que cabe en cada pantalla. */
import AxeBuilder from '@axe-core/playwright';
import { expect, test } from '@playwright/test';
import type { Locator, Page } from '@playwright/test';
import { servirMuestra } from '../laboratorio/sitio.ts';
import type { Sitio } from '../laboratorio/sitio.ts';

test.describe.configure({ mode: 'default' });
let sitio: Sitio | null = null;
test.beforeAll(async () => {
  test.setTimeout(180_000);
  sitio = await servirMuestra('/src/ui/instrumentos/ins-mesa-de-puertas/Vista.muestra.astro');
});
test.afterAll(async () => {
  await sitio?.cerrar();
});

async function abrir(pagina: Page, escena: string, ancho = 1100, alto = 900): Promise<Locator> {
  await pagina.setViewportSize({ width: ancho, height: alto });
  await pagina.goto(sitio?.url ?? '');
  const suya = pagina.locator(`estratos-banco[data-escena="${escena}"]`);
  await suya.scrollIntoViewIfNeeded();
  await expect(suya).toHaveAttribute('data-viva', '', { timeout: 30_000 });
  const pregunta = suya.getByText('Prefiero mirar sin apostar');
  if (await pregunta.isVisible()) await pregunta.click();
  return suya;
}

const palanca = (donde: Locator, entrada: string): Locator =>
  donde.locator('.puertas__palanca', {
    has: donde.page().getByRole('slider', { name: `Entrada ${entrada}`, exact: true }),
  });
const leido = (donde: Locator): Locator => donde.locator('.puertas__leido').first();
const pieza = (donde: Locator, id: string): Locator => donde.locator(`[data-pieza="${id}"]`).first();
const hoja = (donde: Locator): Locator => donde.locator('.puertas__abierta');

test('al mover una palanca se enciende la bombilla y se apunta la fila', async ({ page }) => {
  const mesa = await abrir(page, 'luz-de-la-escalera');
  await palanca(mesa, 'a').click();
  await expect(palanca(mesa, 'a').getByRole('slider')).toHaveAttribute('aria-valuetext', '3,3 V, un 1');
  await expect(leido(mesa)).toHaveText('1', { timeout: 10_000 });
  await expect(pieza(mesa, 'bombilla')).toHaveAttribute('data-encendida', '');
  await expect(pieza(mesa, 'tabla/fila-2').locator('[data-valor]')).toHaveText('1', { timeout: 10_000 });
  await palanca(mesa, 'b').click();
  await expect(leido(mesa)).toHaveText('0', { timeout: 10_000 });
  await expect(pieza(mesa, 'bombilla')).not.toHaveAttribute('data-encendida', '');
});

test('arrastrada, la palanca se queda a media tensión y el inversor se pone en corto', async ({ page }) => {
  const mesa = await abrir(page, 'inversor');
  const caja = await palanca(mesa, 'a').boundingBox();
  if (caja === null) throw new Error('no se ve la palanca');
  const [x, y] = [caja.x + caja.width / 2, caja.y + caja.height / 2];
  await page.mouse.move(x, y);
  await page.mouse.down();
  await page.mouse.move(x, y - 48, { steps: 6 });
  await page.mouse.up();
  const campo = palanca(mesa, 'a').getByRole('slider');
  await expect.poll(async () => Number(await campo.inputValue())).toBeGreaterThan(1300);
  expect(Number(await campo.inputValue())).toBeLessThan(2000);
  await expect(mesa.locator('.puertas__letrero')).toHaveAttribute('data-como', 'en-corto', {
    timeout: 10_000,
  });
});

test('con el teclado se mueve la palanca y se abre una puerta', async ({ page }) => {
  const mesa = await abrir(page, 'xor-con-cuatro');
  const campo = palanca(mesa, 'b').getByRole('slider');
  await campo.focus();
  await page.keyboard.press('Space');
  await expect(campo).toHaveValue('3300');
  await pieza(mesa, 'nand-4').focus();
  await page.keyboard.press('Enter');
  await expect(hoja(mesa)).toHaveAttribute('data-ruta', 'nand-4');
  await page.keyboard.press('Escape');
  await expect(hoja(mesa)).toHaveCount(0);
});

test('una puerta se abre al lado, sin tapar la mesa, y sus transistores tienen su nota', async ({ page }) => {
  const mesa = await abrir(page, 'xor-con-cuatro');
  const antes = await mesa.locator('.banco__hoja').boundingBox();
  await mesa.locator('[data-caja="nand-2"]').click();
  await expect(hoja(mesa)).toBeVisible();
  await expect
    .poll(async () => {
      const [suya, tablero] = [
        await hoja(mesa).boundingBox(),
        await mesa.locator('.puertas__tablero').boundingBox(),
      ];
      return suya !== null && tablero !== null && suya.x >= tablero.x + tablero.width;
    })
    .toBe(true);
  expect((await mesa.locator('.banco__hoja').boundingBox())?.height).toBeCloseTo(antes?.height ?? 0, 0);
  const lineas = await mesa.locator('.puertas__lineas path').getAttribute('d');
  expect(lineas).toMatch(/^M[\d.]+ [\d.]+L[\d.]+ [\d.]+M/u);
  await hoja(mesa).locator('[data-pieza="nand-2/p1"]').click();
  await expect(mesa.locator('.ficha__nombre')).toHaveText('pMOS p1 de la NAND 2');
});

test('ningún paso enseña una puerta que se equivoca sin decir que aún no ha cambiado', async ({ page }) => {
  const mesa = await abrir(page, 'xor-con-cuatro');
  await mesa.locator('[data-caja="nand-1"]').click();
  const valor = hoja(mesa).locator('.puertas__quien [data-valor]');
  for (let paso = 0; paso < 16; paso += 1) {
    const dice = (await valor.textContent()) ?? '';
    const [entra = '', sale = ''] = dice.split(' → ');
    if (/^[01] [01]$/u.test(entra) && /^[01]$/u.test(sale))
      expect(sale, dice).toBe(entra === '1 1' ? '0' : '1');
    await mesa.locator('.banco__dibujo').press('.');
    await page.waitForTimeout(60);
  }
});

test.describe('en un teléfono', () => {
  test.use({ hasTouch: true, isMobile: true });

  test('la hoja ocupa el dibujo, y desde ella se mueve la entrada y se ve la salida', async ({ page }) => {
    const mesa = await abrir(page, 'xor-con-cuatro', 390, 844);
    await mesa.locator('[data-caja="nand-1"]').tap();
    const [suya, dibujo] = [await hoja(mesa).boundingBox(), await mesa.locator('.puertas').boundingBox()];
    expect(suya?.width).toBeCloseTo(dibujo?.width ?? 0, 0);
    await palanca(hoja(mesa), 'a').tap();
    await palanca(hoja(mesa), 'b').tap();
    await expect(hoja(mesa).locator('.puertas__quien [data-valor]')).toHaveText('1 1 → 0', {
      timeout: 10_000,
    });
    await hoja(mesa)
      .getByRole('button')
      .tap({ position: { x: 8, y: 40 } });
    await expect(hoja(mesa)).toHaveCount(0);
  });
});

const ESCENAS = [
  'luz-de-la-escalera',
  'tres-rellanos',
  'inversor',
  'construir-una-nand',
  'y-del-reves',
  'tres-del-reves',
  'meter-en-una-caja',
  'xor-con-cuatro',
  'averia-escondida',
  'sumador-completo',
  'sumador-de-cuatro',
] as const;

for (const [ancho, alto] of [
  [320, 568],
  [390, 844],
  [768, 1024],
  [1366, 768],
  [1920, 1080],
] as const) {
  test(`a ${ancho} × ${alto} todo se lee y nada se sale`, async ({ page }) => {
    test.setTimeout(120_000);
    await abrir(page, ESCENAS[0], ancho, alto);
    for (const escena of ESCENAS) {
      const mesa = page.locator(`estratos-banco[data-escena="${escena}"]`);
      await mesa.scrollIntoViewIfNeeded();
      const defectos = await mesa.locator('.puertas').evaluateAll((dibujos) =>
        dibujos.flatMap((dibujo) => {
          const marco = dibujo.getBoundingClientRect();
          const letras = [
            ...dibujo.querySelectorAll('text, .puertas__pomo, .puertas__palanca > span'),
          ].flatMap((texto) => {
            const lienzo = texto instanceof SVGElement ? texto.ownerSVGElement : null;
            const escala =
              lienzo === null ? 1 : lienzo.getBoundingClientRect().width / lienzo.viewBox.baseVal.width;
            const cuerpo = Number.parseFloat(getComputedStyle(texto).fontSize) * escala;
            return texto.textContent.trim() !== '' && cuerpo < 8.95
              ? [`«${texto.textContent}» a ${cuerpo.toFixed(1)} px`]
              : [];
          });
          const textos = [...dibujo.querySelectorAll('.puertas__tablero text')].map((texto) =>
            texto.getBoundingClientRect(),
          );
          const fuera = textos.filter(
            (caja) => caja.left < marco.left - 1 || caja.right > marco.right + 1,
          ).length;
          const pisados = textos.filter((una, lugar) =>
            textos
              .slice(lugar + 1)
              .some(
                (otra) =>
                  Math.min(una.right, otra.right) - Math.max(una.left, otra.left) > 2 &&
                  Math.min(una.bottom, otra.bottom) - Math.max(una.top, otra.top) >
                    Math.min(una.height, otra.height) * 0.45,
              ),
          ).length;
          return [
            ...letras,
            ...(fuera > 0 ? [`${fuera} textos fuera`] : []),
            ...(pisados > 0 ? [`${pisados} textos pisados`] : []),
          ];
        }),
      );
      expect.soft(defectos, escena).toEqual([]);
    }
    expect(await page.evaluate(() => document.documentElement.scrollWidth - innerWidth)).toBeLessThanOrEqual(
      0,
    );
  });
}

for (const tema of ['light', 'dark'] as const) {
  test(`sin faltas de accesibilidad, en ${tema === 'light' ? 'claro' : 'oscuro'}`, async ({ page }) => {
    await page.emulateMedia({ colorScheme: tema });
    const mesa = await abrir(page, 'xor-con-cuatro');
    await mesa.locator('[data-caja="nand-2"]').click();
    await page.waitForTimeout(600);
    const { violations } = await new AxeBuilder({ page })
      .include('estratos-banco[data-escena="xor-con-cuatro"]')
      .analyze();
    expect(violations.map(({ id, nodes }) => [id, nodes.map(({ html }) => html.slice(0, 160))])).toEqual([]);
  });
}

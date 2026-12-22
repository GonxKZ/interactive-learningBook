/** El decisor y su contraria en Chrome: la pregunta, la ejecución, la regla de los pasos y la comparación. */
import AxeBuilder from '@axe-core/playwright';
import { expect, test } from '@playwright/test';
import type { Locator, Page } from '@playwright/test';
import { altosDeLaHistoria, limitarElAlto } from '../laboratorio/alto.ts';
import { servirMuestra } from '../laboratorio/sitio.ts';
import type { Sitio } from '../laboratorio/sitio.ts';

test.describe.configure({ mode: 'default' });
let sitio: Sitio | null = null;
test.beforeAll(async () => {
  test.setTimeout(120_000);
  sitio = await servirMuestra('/src/ui/instrumentos/ins-diagonal-contra-un-decisor/Vista.muestra.astro');
});
test.afterAll(async () => {
  await sitio?.cerrar();
});

async function abrir(pagina: Page, escena: string, ancho = 1024): Promise<Locator> {
  await pagina.setViewportSize({ width: ancho, height: 900 });
  await pagina.goto(sitio?.url ?? '');
  const suya = pagina.locator(`estratos-banco[data-escena="${escena}"]`);
  await suya.scrollIntoViewIfNeeded();
  await expect(suya).toHaveAttribute('data-viva', '', { timeout: 30_000 });
  return suya;
}
const pieza = (donde: Locator, id: string): Locator => donde.locator(`.diagonal [data-pieza="${id}"]`);

test('el decisor de mil pasos falla con su contraria, y en la regla se ve por qué', async ({ page }) => {
  const mesa = await abrir(page, 'elige-decisor');
  await expect(pieza(mesa, 'respuesta')).toHaveText('todavía nada');
  await expect(mesa.locator('.diagonal__barra:not([data-vacia])')).toHaveCount(0);
  await mesa.getByRole('slider').focus();
  await page.keyboard.press('End');
  await expect(pieza(mesa, 'respuesta')).toHaveText('no se para');
  await expect(pieza(mesa, 'ejecucion')).toHaveText('se para en 1002 pasos');
  await expect(pieza(mesa, 'veredicto')).toHaveText('falla');
  // Las dos barras acaban, y la del programa un poco más allá.
  await expect(mesa.locator('.diagonal__barra[data-sin-fin]')).toHaveCount(0);
  const medir = async (de: string): Promise<number> =>
    (await mesa.locator(`.diagonal__barra[data-de="${de}"]`).boundingBox())?.width ?? 0;
  await expect.poll(async () => (await medir('programa')) - (await medir('decisor'))).toBeGreaterThan(0);
});

test('al cambiar de decisor, el programa sigue siendo su contraria', async ({ page }) => {
  const mesa = await abrir(page, 'elige-decisor');
  await mesa.getByRole('radio', { name: 'Decir siempre que se para' }).click();
  await expect(pieza(mesa, 'decisor')).toHaveText('siempre dice que se para');
  await mesa.getByRole('slider').focus();
  await page.keyboard.press('End');
  await expect(pieza(mesa, 'veredicto')).toHaveText('falla');
  await expect(mesa.locator('.diagonal__barra[data-de="programa"]')).toHaveAttribute('data-sin-fin', '');
  await expect(pieza(mesa, 'programa/linea-3')).toHaveAttribute('data-aqui', '');
});

test('se le engaña escribiendo un número más grande', async ({ page }) => {
  const mesa = await abrir(page, 'mil-pasos');
  const correr = async () => {
    await mesa.getByRole('slider').focus();
    await page.keyboard.press('End');
  };
  await correr();
  await expect(pieza(mesa, 'veredicto')).toHaveText('acierta');
  await mesa.getByRole('textbox', { name: 'Hasta cuánto cuenta' }).fill('1000');
  await mesa.getByRole('button', { name: 'Empezar con esto' }).last().click();
  await correr();
  await expect(pieza(mesa, 'ejecucion')).toHaveText('se para en 1001 pasos');
  await expect(pieza(mesa, 'veredicto')).toHaveText('falla');
});

test.describe('con el dedo', () => {
  test.use({ hasTouch: true });

  test('una línea del programa cuenta qué hace', async ({ page }) => {
    const mesa = await abrir(page, 'elige-decisor', 390);
    const linea = pieza(mesa, 'programa/linea-2');
    await linea.scrollIntoViewIfNeeded();
    const caja = await linea.boundingBox();
    if (caja === null) throw new Error('no se ve');
    await page.touchscreen.tap(caja.x + caja.width / 2, caja.y + caja.height / 2);
    await expect(mesa.locator('.nota')).toContainText('qué hará ella misma');
  });
});

for (const ancho of [320, 390, 768, 1024]) {
  test(`a ${ancho} píxeles el código cabe entero y el hilo no cruza ninguna letra`, async ({ page }) => {
    const mesa = await abrir(page, 'elige-decisor', ancho);
    const medidas = await mesa.locator('.diagonal').evaluate((dibujo) => {
      const caja = (cual: string) => dibujo.querySelector(cual)?.getBoundingClientRect() ?? new DOMRect(NaN);
      const lineas = [...dibujo.querySelectorAll('.diagonal__programa > code')].map((linea) => {
        const letras = document.createRange();
        letras.selectNodeContents(linea);
        return letras.getBoundingClientRect();
      });
      const curva = caja('.diagonal__hilo > svg');
      const segunda = lineas[1] ?? new DOMRect();
      return {
        delCodigoAlHilo: curva.left - Math.max(...lineas.map(({ right }) => right)),
        delNombreAlHilo: caja('.diagonal__hilo').left - caja('.diagonal__decisor > p').right,
        porLaDerecha: dibujo.getBoundingClientRect().right - curva.right,
        aLaAltura: Math.abs(curva.bottom - (segunda.top + segunda.bottom) / 2),
      };
    });
    expect(medidas.delCodigoAlHilo).toBeGreaterThan(-2);
    expect(medidas.delNombreAlHilo).toBeGreaterThan(0);
    expect(medidas.porLaDerecha).toBeGreaterThanOrEqual(-0.5);
    expect(medidas.aLaAltura).toBeLessThan(3);
  });
}

for (const ancho of [320, 390, 768, 1440]) {
  test(`a ${ancho} píxeles nada se sale`, async ({ page }) => {
    await abrir(page, 'elige-decisor', ancho);
    expect(
      await page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth),
    ).toBe(0);
  });
}

for (const tema of ['light', 'dark'] as const) {
  test(`es accesible con el tema ${tema === 'light' ? 'claro' : 'oscuro'}`, async ({ page }) => {
    await page.emulateMedia({ colorScheme: tema });
    const mesa = await abrir(page, 'mil-pasos');
    await mesa.getByRole('slider').focus();
    await page.keyboard.press('End');
    const { violations } = await new AxeBuilder({ page }).include('main').analyze();
    expect(violations.map(({ id, nodes }) => [id, nodes.map(({ target }) => target)])).toEqual([]);
  });
}

// Los huecos que deja una página: un teléfono pequeño, uno normal y media página de un libro abierto a 1366 × 768.
for (const [ancho, alto] of [
  [320, 280],
  [390, 555],
  [520, 278],
] as const) {
  test(`en ${ancho} píxeles no pasa de ${alto} de alto ni cambia al avanzar`, async ({ page }) => {
    const mesa = await abrir(page, 'mil-pasos', ancho);
    await limitarElAlto(page, alto);
    const altos = await altosDeLaHistoria(page, mesa);
    expect(altos).toHaveLength(1);
    expect(altos[0]).toBeLessThanOrEqual(alto + 1);
  });
}

/**
 * Una cronología en Chrome: se despliega al llegar a ella sin mover la página, cada marca cae en su año, los
 * hilos no cruzan el texto y nada se pisa, en ningún ancho.
 */
import AxeBuilder from '@axe-core/playwright';
import { expect, test } from '@playwright/test';
import type { Page } from '@playwright/test';
import { escaparate } from '../editorial/escaparate.ts';
import { abrirConModulos } from './modulos.ts';

test.describe.configure({ mode: 'serial' });
let cuerpo = '';
test.beforeAll(async () => {
  test.setTimeout(120_000);
  cuerpo = await escaparate('/src/ui/editorial/Cronologia.muestra.astro');
});

const abrir = async (pagina: Page, ancho: number) => {
  await pagina.setViewportSize({ width: ancho, height: 700 });
  await abrirConModulos(pagina, cuerpo);
};

test('en ningún ancho sobra nada ni se pisan dos textos', async ({ page }) => {
  for (const [ancho, letra] of [
    [320, 100],
    [320, 200],
    [390, 100],
    [390, 200],
    [600, 100],
    [768, 100],
    [1024, 100],
    [1440, 100],
  ] as const) {
    await abrir(page, ancho);
    await page.addStyleTag({ content: `html { font-size: ${letra}% }` });
    const medida = await page.evaluate(() => {
      const cajas = [
        ...document.querySelectorAll(
          '.ed-crono-cuando, .ed-crono-titulo, .ed-crono-causa, .ed-crono-anio, .ed-crono-nombrados li',
        ),
      ]
        .filter((elemento) => elemento.checkVisibility())
        .map((elemento) => {
          const rango = document.createRange();
          rango.selectNodeContents(elemento);
          const { left, right, top, bottom } = rango.getBoundingClientRect();
          return { left, right, top, bottom, texto: elemento.textContent.trim() };
        });
      const sePisan = cajas.flatMap((a, i) =>
        cajas
          .slice(i + 1)
          .filter(
            (b) =>
              a.left < b.right - 1 && b.left < a.right - 1 && a.top < b.bottom - 2 && b.top < a.bottom - 2,
          )
          .map((b) => `${a.texto} / ${b.texto}`),
      );
      return { sobra: document.documentElement.scrollWidth - innerWidth, sePisan };
    });
    expect(medida, `a ${String(ancho)} px, con la letra al ${String(letra)} %`).toEqual({
      sobra: 0,
      sePisan: [],
    });
  }
});

test('se despliega al llegar a ella y no mueve el resto de la página', async ({ page }) => {
  await abrir(page, 1024);
  const segunda = page.locator('ed-cronologia').last();
  const animadas = () =>
    segunda.evaluate(
      (tira) => tira.getAnimations({ subtree: true }).filter((una) => una.playState === 'running').length,
    );
  expect(await animadas()).toBe(0);
  const alto = await page.evaluate(() => document.documentElement.scrollHeight);
  const vistas = await segunda.evaluate(async (tira) => {
    tira.scrollIntoView();
    const cuantas: number[] = [];
    for (let i = 0; i < 12; i++) {
      await new Promise(requestAnimationFrame);
      cuantas.push(tira.getAnimations({ subtree: true }).length);
    }
    return Math.max(...cuantas);
  });
  expect(vistas).toBe(await segunda.locator('.ed-crono-fila').count());
  expect(await page.evaluate(() => document.documentElement.scrollHeight)).toBe(alto);
  await expect.poll(animadas).toBe(0);
});

test('mientras se despliega no ensancha la página en un teléfono', async ({ page }) => {
  for (const ancho of [320, 390, 768]) {
    await abrir(page, ancho);
    const sobras = await page.evaluate(async () => {
      const tira = document.querySelector('ed-cronologia:last-of-type');
      tira?.scrollIntoView();
      while (tira?.getAnimations({ subtree: true }).length === 0) await new Promise(requestAnimationFrame);
      const animaciones = document.getAnimations();
      for (const una of animaciones) una.pause();
      return [0, 60, 120, 200, 320, 480].map((momento) => {
        for (const una of animaciones) una.currentTime = momento;
        return document.documentElement.scrollWidth - innerWidth;
      });
    });
    expect(Math.max(...sobras), `a ${String(ancho)} px`).toBeLessThanOrEqual(0);
  }
});

test('al tocar un hilo se marcan él y por qué ocurrió, y se quedan marcados', async ({ page }) => {
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await abrir(page, 1024);
  const tira = page.locator('ed-cronologia').first();
  const causa = tira.locator('.ed-crono-causa').first();
  await expect(causa).toContainText('Sale de ');
  const vinculo = (await causa.getAttribute('data-vinculos')) ?? '';
  const hilo = tira.locator(`.ed-crono-hilos g[data-vinculos~="${vinculo}"]`).last();
  // Donde llega el hilo, a medio camino: ahí no hay ninguna marca.
  const punto = await hilo.locator('.ed-crono-toque').evaluate((trazo: SVGPathElement) => {
    trazo.scrollIntoView({ block: 'center' });
    const medio = trazo.getPointAtLength(trazo.getTotalLength() / 2);
    const { x, y } = medio.matrixTransform(trazo.getScreenCTM() ?? undefined);
    return { x, y };
  });
  await page.mouse.click(punto.x, punto.y);
  await page.mouse.move(2, 2);
  await expect(hilo).toHaveAttribute('data-senalado');
  await expect(causa).toHaveAttribute('data-senalado');
});

test('en un teléfono no hay hilos, y cada hito sigue diciendo de qué sale', async ({ page }) => {
  await abrir(page, 390);
  await expect(page.locator('.ed-crono-hilos').first()).toBeHidden();
  await expect(page.locator('.ed-crono-clave-hilo').first()).toBeHidden();
  await expect(page.locator('.ed-crono-causa').first()).toBeVisible();
});

test('con movimiento reducido está desplegada desde el principio', async ({ page }) => {
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await abrir(page, 1024);
  await page.locator('ed-cronologia').last().scrollIntoViewIfNeeded();
  await page.waitForTimeout(200);
  expect(await page.evaluate(() => document.getAnimations().length)).toBe(0);
});

test('sin fallos de accesibilidad en los dos temas', async ({ page }) => {
  for (const colorScheme of ['light', 'dark'] as const) {
    await page.emulateMedia({ colorScheme, reducedMotion: 'reduce' });
    await abrir(page, 768);
    const { violations } = await new AxeBuilder({ page }).include('ed-cronologia').analyze();
    expect(
      violations.map(({ id, nodes }) => `${id}: ${nodes[0]?.html ?? ''}`),
      colorScheme,
    ).toEqual([]);
  }
});

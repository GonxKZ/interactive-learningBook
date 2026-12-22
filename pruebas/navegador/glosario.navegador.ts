/**
 * El vocabulario en Chrome: al tocar una palabra quedan ella, lo que la sostiene y lo que sostiene, sin que se
 * pise nada, con sus hilos tendidos de caja a caja. Se vuelve con Escape, con «atrás» y con el botón.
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
  cuerpo = await escaparate('/src/ui/glosario/Estratos.muestra.astro');
});

const abrir = async (pagina: Page, ancho = 1024) => {
  await pagina.emulateMedia({ reducedMotion: 'reduce' });
  await pagina.setViewportSize({ width: ancho, height: 800 });
  await abrirConModulos(pagina, cuerpo);
};
const palabra = (pagina: Page, id: string) => pagina.locator(`[data-palabra="${id}"]`);
const visibles = (pagina: Page) =>
  pagina
    .locator('[data-palabra]:visible')
    .evaluateAll((todas) => todas.map((una) => una.getAttribute('data-palabra') ?? ''));

/** Las que se pisan, las que se salen y los hilos que no llegan a la caja de su palabra. */
const defectos = (pagina: Page) =>
  pagina.evaluate(() => {
    const cajas = [...document.querySelectorAll<HTMLElement>('[data-palabra]')].flatMap((una) => {
      const caja = una.getBoundingClientRect();
      return caja.width === 0 ? [] : [{ id: una.dataset['palabra'] ?? '', caja }];
    });
    const pisan = cajas.flatMap(({ id, caja: a }, i) =>
      cajas
        .slice(i + 1)
        .filter(
          ({ caja: b }) =>
            a.left < b.right - 1 && b.left < a.right - 1 && a.top < b.bottom - 1 && b.top < a.bottom - 1,
        )
        .map((otra) => `${id} pisa a ${otra.id}`),
    );
    const sueltos = [...document.querySelectorAll<SVGPathElement>('[data-hilos] path')].flatMap((hilo) => {
      const matriz = hilo.getScreenCTM();
      if (matriz === null) return ['sin matriz'];
      const puntas = [
        [0, hilo.dataset['desde']],
        [hilo.getTotalLength(), hilo.dataset['hasta']],
      ] as const;
      return puntas.flatMap(([donde, id]) => {
        const punta = hilo.getPointAtLength(donde).matrixTransform(matriz);
        const caja = cajas.find((una) => una.id === id)?.caja;
        const toca =
          caja !== undefined &&
          Math.abs(punta.x - (caja.left + caja.right) / 2) < 2 &&
          Math.min(Math.abs(punta.y - caja.top), Math.abs(punta.y - caja.bottom)) < 2;
        return toca ? [] : [`el hilo de ${id ?? '?'} acaba en el aire`];
      });
    });
    // Un hilo puede pasar por detrás de una palabra o de un rótulo, nunca por delante.
    const rotulos = [...document.querySelectorAll<HTMLElement>('[data-estrato] h2')].filter(
      (uno) => uno.offsetHeight > 0,
    );
    const tapados = rotulos.flatMap((uno) => {
      const { zIndex, backgroundColor } = getComputedStyle(uno);
      return Number(zIndex) > 1 && backgroundColor !== 'rgba(0, 0, 0, 0)' ? [] : [uno.textContent.trim()];
    });
    return { sobra: document.documentElement.scrollWidth - innerWidth, pisan, sueltos, tapados };
  });
const NINGUNO = { sobra: 0, pisan: [], sueltos: [], tapados: [] };

test('al tocar una quedan ella, las que hay que saber antes y las que descansan sobre ella', async ({
  page,
}) => {
  await abrir(page);
  const todas = (await visibles(page)).length;
  await palabra(page, 'palabra-6').click();
  // La 6 pide la 3 y la 2, y por ellas la 1 y la 0; la piden la 12, la 13, la 18…
  expect(await visibles(page)).toEqual(
    expect.arrayContaining(['palabra-0', 'palabra-1', 'palabra-3', 'palabra-12']),
  );
  expect(await visibles(page)).not.toContain('palabra-5');
  await expect(page.getByRole('status')).toContainText('«palabra 6» descansa sobre 4 palabras');
  await expect(palabra(page, 'palabra-6')).toHaveAttribute('aria-current', 'true');
  expect(new URL(page.url()).hash).toBe('#palabra-palabra-6');

  // Al reordenarse no se pierde el foco: quien usa el teclado sigue donde estaba.
  await expect(palabra(page, 'palabra-6')).toBeFocused();
  await page.keyboard.press('Escape');
  expect(await visibles(page)).toHaveLength(todas);
  await expect(palabra(page, 'palabra-6')).toBeFocused();
  await expect(page.locator('[data-hilos] path')).toHaveCount(0);
});

test('con «atrás» se vuelve a la palabra de antes, y con el botón, a todas', async ({ page }) => {
  await abrir(page);
  const orden = await visibles(page);
  await palabra(page, 'palabra-6').click();
  await palabra(page, 'palabra-3').click();
  await expect(palabra(page, 'palabra-3')).toHaveAttribute('aria-current', 'true');
  await page.goBack();
  await expect(palabra(page, 'palabra-6')).toHaveAttribute('aria-current', 'true');
  await page.getByRole('button', { name: 'Volver a todas las palabras' }).click();
  // Todas, y en el mismo orden que al principio.
  expect(await visibles(page)).toEqual(orden);
});

test('ni se pisan, ni se salen, ni queda un hilo suelto, en ningún ancho', async ({ page }) => {
  for (const ancho of [320, 390, 768, 1024, 1440]) {
    await abrir(page, ancho);
    expect(await defectos(page), `todas, a ${String(ancho)} px`).toEqual(NINGUNO);
    for (const id of ['palabra-0', 'palabra-6', 'palabra-59']) {
      await palabra(page, id).click();
      await expect(page.locator('[data-hilos] path').first()).toBeAttached();
      expect(await defectos(page), `${id}, a ${String(ancho)} px`).toEqual(NINGUNO);
      await page.keyboard.press('Escape');
    }
  }
});

test('con movimiento, cada una llega a su sitio y los hilos se tienden después', async ({ page }) => {
  await abrir(page);
  await page.emulateMedia({ reducedMotion: 'no-preference' });
  await palabra(page, 'palabra-6').click();
  await expect(page.locator('[data-hilos] path').first()).toBeAttached();
  await expect.poll(() => page.evaluate(() => document.getAnimations().length)).toBe(0);
  expect(await defectos(page)).toEqual(NINGUNO);
  // No queda nada del viaje: otro toque empieza de cero.
  expect(await page.locator('[style*="view-transition-name"]').count()).toBe(0);
});

test('sin fallos de accesibilidad, con todas y con una, en los dos temas', async ({ page }) => {
  for (const colorScheme of ['light', 'dark'] as const) {
    await abrir(page, 768);
    await page.emulateMedia({ colorScheme, reducedMotion: 'reduce' });
    for (const paso of ['todas', 'una']) {
      if (paso === 'una') await palabra(page, 'palabra-6').click();
      const { violations } = await new AxeBuilder({ page }).include('glo-estratos').analyze();
      expect(
        violations.map(({ id, nodes }) => `${id}: ${nodes[0]?.html ?? ''}`),
        `${colorScheme}, ${paso}`,
      ).toEqual([]);
    }
  }
});

test('sin JavaScript, cada palabra lleva a su página', async ({ browser }) => {
  const contexto = await browser.newContext({ javaScriptEnabled: false });
  const pagina = await contexto.newPage();
  await pagina.setContent(cuerpo);
  await expect(palabra(pagina, 'palabra-6')).toHaveAttribute('href', '/glosario/palabra-6/');
  await expect(pagina.getByRole('button', { name: 'Volver a todas las palabras' })).toBeHidden();
  await contexto.close();
});

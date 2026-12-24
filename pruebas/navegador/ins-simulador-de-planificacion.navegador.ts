/**
 * El simulador de planificación en Chrome: el papel que se desenrolla con el tiempo, los trozos que dicen por qué
 * fueron de uno y no de otro, y que nada se salga ni se pise en ningún momento de ninguna escena.
 */
import AxeBuilder from '@axe-core/playwright';
import { expect, test } from '@playwright/test';
import type { Locator, Page } from '@playwright/test';
import { mesaDePlanificacion } from '../../src/domain/instrumentos/ins-simulador-de-planificacion/instrumento.ts';
import { servirMuestra } from '../laboratorio/sitio.ts';
import type { Sitio } from '../laboratorio/sitio.ts';

test.describe.configure({ mode: 'default', timeout: 180_000 });
let sitio: Sitio | null = null;
test.beforeAll(async () => {
  test.setTimeout(180_000);
  sitio = await servirMuestra('/src/ui/instrumentos/ins-simulador-de-planificacion/Vista.muestra.astro');
});
test.afterAll(async () => {
  await sitio?.cerrar();
});

const ESCENAS = mesaDePlanificacion.escenarios.map(({ id }) => id);

async function abrir(pagina: Page, escena: string, ancho = 1024): Promise<Locator> {
  await pagina.setViewportSize({ width: ancho, height: 900 });
  await pagina.goto(sitio?.url ?? '');
  const banco = pagina.locator('estratos-banco').nth(ESCENAS.findIndex((id) => id === escena));
  await banco.scrollIntoViewIfNeeded();
  await expect(banco).toHaveAttribute('data-viva', '', { timeout: 30_000 });
  const mirar = banco.getByRole('button', { name: 'Prefiero mirar sin apostar', exact: true });
  if ((await mirar.count()) > 0) await mirar.click();
  return banco;
}
const historia = (banco: Locator, cual: number) => banco.locator('.pla').nth(cual);
const tiraDe = (banco: Locator) => banco.getByRole('slider', { name: 'La tira del tiempo' });
const pieza = (donde: Locator, id: string) => donde.locator(`[data-pieza="${id}"]`);

/** Da pasos con el teclado y espera a que la tira esté en el último. */
async function dar(banco: Locator, pasos: number): Promise<void> {
  for (let paso = 0; paso < pasos; paso += 1) await tiraDe(banco).press('ArrowRight');
  await expect(tiraDe(banco)).toHaveValue(String(pasos));
}

test('al tocar un trozo se lee por qué fue de ese y no de otro', async ({ page }) => {
  await page.emulateMedia({ reducedMotion: 'reduce' });
  const banco = await abrir(page, 'llega-tarde');
  await dar(banco, 3);
  await pieza(historia(banco, 1), 'procesador/desde-20').click();
  const nota = banco.locator('.ficha').first();
  await expect(nota).toContainText('Corre C');
  await expect(nota).toContainText('En el 20 podían correr A (le quedan 40 ms) y C (6 ms).');
  await expect(nota).toContainText('Entró C, al que menos le quedaba.');
});

test('un trozo de un milisegundo también se acierta con el dedo en un teléfono', async ({ browser }) => {
  const contexto = await browser.newContext({
    hasTouch: true,
    reducedMotion: 'reduce',
    viewport: { width: 390, height: 844 },
  });
  const banco = await abrir(await contexto.newPage(), 'tramposo', 390);
  await dar(banco, 6);
  const trozo = pieza(historia(banco, 0), 'procesador/desde-19');
  await expect(trozo).toHaveAttribute('data-clase', 'corre');
  const zona = await trozo.evaluate((elemento) => {
    const { left, top, width, height } = elemento.getBoundingClientRect();
    return { ancho: width, x: left + width / 2, y: top + height / 2 };
  });
  expect(zona.ancho).toBeGreaterThanOrEqual(23.9);
  await banco.page().touchscreen.tap(zona.x, zona.y);
  await expect(banco.locator('.ficha').first()).toContainText('del 19 al 20');
  await contexto.close();
});

test('a medio paso el papel está a medio desenrollar, y al volver atrás se recoge', async ({ page }) => {
  const banco = await abrir(page, 'convoy');
  const cuerpo = banco.locator('.tira__cuerpo');
  await cuerpo.scrollIntoViewIfNeeded();
  const caja = await cuerpo.boundingBox();
  if (caja === null) throw new Error('La tira no se ve');
  const ir = (parte: number) =>
    page.mouse.move(caja.x + caja.width * parte, caja.y + caja.height / 2, { steps: 4 });
  const ahora = () =>
    historia(banco, 0)
      .locator('.tiempo-ahora')
      .first()
      .evaluate((linea: HTMLElement) => linea.offsetLeft);
  const inicio = await ahora();
  await ir(0);
  await page.mouse.down();
  // Son tres pasos: el primero lleva hasta el 60, y a la mitad va por el 30.
  await ir(1 / 6);
  await expect.poll(ahora).toBeGreaterThan(inicio + 5);
  const alMedio = await ahora();
  const trozo = await pieza(historia(banco, 0), 'procesador/desde-0').evaluate((elemento: HTMLElement) => ({
    desde: elemento.offsetLeft,
    ancho: elemento.offsetWidth,
  }));
  expect(Math.abs(alMedio - inicio - trozo.ancho / 2)).toBeLessThan(trozo.ancho * 0.15);
  await ir(0);
  await expect.poll(ahora).toBe(inicio);
  await page.mouse.up();
});

test('en todos los momentos de todas las escenas, nada se sale ni se pisa y el dibujo no cambia de alto', async ({
  page,
}) => {
  test.setTimeout(600_000);
  await page.emulateMedia({ reducedMotion: 'reduce' });
  for (const ancho of [320, 516, 1024])
    for (const { id, horizonte } of mesaDePlanificacion.escenarios) {
      const banco = await abrir(page, id, ancho);
      const altos = new Set<number>();
      for (let paso = 0; paso <= Math.min(horizonte, 14); paso += 1) {
        if (paso > 0) await tiraDe(banco).press('ArrowRight');
        const { fallos, alto } = await banco.evaluate((elemento) => {
          const malos: string[] = [];
          if (document.documentElement.scrollWidth > innerWidth) malos.push('la página se desborda');
          for (const dibujo of elemento.querySelectorAll('.pla')) {
            const hoja = dibujo.getBoundingClientRect();
            for (const suya of dibujo.querySelectorAll(
              '.pla-titulo, .pla-estante, .pla-sitios, .pla-medidas p',
            )) {
              const { left, right } = suya.getBoundingClientRect();
              if (left < hoja.left - 1 || right > hoja.right + 1) malos.push(`se sale «${suya.textContent}»`);
            }
            for (const estante of dibujo.querySelectorAll('.pla-estante')) {
              const fichas = [...estante.querySelectorAll('.pla-ficha')].map((una) =>
                una.getBoundingClientRect(),
              );
              fichas.forEach((una, lugar) => {
                const otra = fichas[lugar + 1];
                if (una.right > hoja.right + 1) malos.push('una ficha se sale de su estante');
                if (otra !== undefined && otra.left < una.right - 0.5) malos.push('una ficha pisa a otra');
              });
            }
            for (const letra of dibujo.querySelectorAll('.tiempo-trozo > b > span')) {
              if (getComputedStyle(letra).visibility === 'hidden') continue;
              const { left, right, top, bottom } = letra.getBoundingClientRect();
              const bloques = letra.closest('.tiempo-trozo')?.querySelectorAll('.tiempo-bloque') ?? [];
              const cabe = [...bloques].some((bloque) => {
                const caja = bloque.getBoundingClientRect();
                const enMedio = (top + bottom) / 2;
                return (
                  left > caja.left - 0.5 &&
                  right < caja.right + 0.5 &&
                  enMedio > caja.top &&
                  enMedio < caja.bottom
                );
              });
              if (!cabe) malos.push(`la letra ${letra.textContent} no cae dentro de su trozo`);
            }
          }
          return {
            fallos: malos,
            alto: Math.round(elemento.querySelector('.pla')?.getBoundingClientRect().height ?? 0),
          };
        });
        expect(fallos, `«${id}», paso ${paso}, a ${ancho} px`).toEqual([]);
        altos.add(alto);
      }
      expect(altos.size, `«${id}» a ${ancho} px mide ${[...altos].join(', ')}`).toBe(1);
    }
});

test('los trabajos se escriben a mano, y si algo no se entiende se dice', async ({ page }) => {
  await page.emulateMedia({ reducedMotion: 'reduce' });
  const banco = await abrir(page, 'libre');
  const papel = banco.getByRole('textbox', { name: 'Los trabajos' });
  const empezar = banco.getByRole('button', { name: 'Empezar con esto' });
  await papel.fill('A, 0, 5\nA, 1, 5');
  await empezar.click();
  await expect(banco.getByText('Hay dos trabajos que se llaman A.')).toBeVisible();
  await papel.fill('Z, 0, 5\nY, 1, 5');
  await empezar.click();
  await expect(pieza(historia(banco, 0), 'trabajo-z')).toBeVisible();
  await expect(pieza(historia(banco, 0), 'trabajo-y')).toBeVisible();
  await expect(pieza(historia(banco, 0), 'trabajo-a')).toHaveCount(0);
});

test('sin fallos de accesibilidad, en los dos temas', async ({ page }) => {
  for (const tema of ['light', 'dark'] as const) {
    await page.emulateMedia({ colorScheme: tema, reducedMotion: 'reduce' });
    const banco = await abrir(page, 'hambre');
    await dar(banco, 5);
    const { violations } = await new AxeBuilder({ page })
      .include('.pla')
      .disableRules(['page-has-heading-one'])
      .analyze();
    expect(violations).toEqual([]);
  }
});

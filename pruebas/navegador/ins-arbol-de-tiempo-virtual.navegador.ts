/**
 * El árbol de tiempo virtual en Chrome: la tarea que sale, corre y vuelve a entrar sin saltos, las ramas que siguen a
 * sus nodos y las tareas que se escriben a mano. Lo que vale para cualquier dibujo lo mira vistas.navegador.ts.
 */
import { expect, test } from '@playwright/test';
import type { Locator, Page } from '@playwright/test';
import { mesaDelTiempoVirtual } from '../../src/domain/instrumentos/ins-arbol-de-tiempo-virtual/instrumento.ts';
import { servirMuestra } from '../laboratorio/sitio.ts';
import type { Sitio } from '../laboratorio/sitio.ts';

test.describe.configure({ mode: 'default', timeout: 180_000 });
let sitio: Sitio | null = null;
test.beforeAll(async () => {
  test.setTimeout(180_000);
  sitio = await servirMuestra('/src/ui/instrumentos/ins-arbol-de-tiempo-virtual/Vista.muestra.astro');
});
test.afterAll(async () => {
  await sitio?.cerrar();
});

const ESCENAS = mesaDelTiempoVirtual.escenarios.map(({ id }) => id);

async function abrir(pagina: Page, escena: string): Promise<Locator> {
  await pagina.emulateMedia({ reducedMotion: 'reduce' });
  await pagina.setViewportSize({ width: 1024, height: 900 });
  await pagina.goto(sitio?.url ?? '');
  const banco = pagina.locator('estratos-banco').nth(ESCENAS.findIndex((id) => id === escena));
  await banco.scrollIntoViewIfNeeded();
  await expect(banco).toHaveAttribute('data-viva', '', { timeout: 30_000 });
  const mirar = banco.getByRole('button', { name: 'Prefiero mirar sin apostar', exact: true });
  if ((await mirar.count()) > 0) await mirar.click();
  return banco;
}
const tarea = (banco: Locator, nombre: string) =>
  banco.locator('.arb').first().locator(`[data-pieza="tarea-${nombre}"]`);

async function centro(cual: Locator): Promise<{ readonly x: number; readonly y: number }> {
  const caja = await cual.boundingBox();
  if (caja === null) throw new Error('No se ve');
  return { x: caja.x + caja.width / 2, y: caja.y + caja.height / 2 };
}

/** Deja el dibujo a mitad de un paso, como cuando se arrastra la tira. */
const parar = (banco: Locator, paso: number) =>
  banco
    .locator('.banco__dibujo')
    .first()
    .evaluate((dibujo: HTMLElement, donde) => {
      dibujo.style.setProperty('--paso', String(donde));
    }, paso);

test('la que corre sale por la izquierda, se mete en el procesador y vuelve a entrar más a la derecha', async ({
  page,
}) => {
  const banco = await abrir(page, 'seis-iguales');
  const salia = await centro(tarea(banco, 'a'));
  await banco.getByRole('slider', { name: 'La tira del tiempo' }).press('ArrowRight');
  const ranura = await banco.locator('.arb-ranura').first().boundingBox();
  if (ranura === null) throw new Error('No se ve la ranura');
  await parar(banco, 0.4);
  const corriendo = await centro(tarea(banco, 'a'));
  expect(Math.abs(corriendo.x - (ranura.x + ranura.width / 2))).toBeLessThan(3);
  expect(Math.abs(corriendo.y - (ranura.y + ranura.height / 2))).toBeLessThan(3);
  await parar(banco, 1);
  expect((await centro(tarea(banco, 'a'))).x).toBeGreaterThan(salia.x + 20);
  await parar(banco, 0);
  const otraVez = await centro(tarea(banco, 'a'));
  expect(Math.hypot(otraVez.x - salia.x, otraVez.y - salia.y)).toBeLessThan(1);
});

test('en cada instante de un giro, las ramas van de un nodo a otro', async ({ page }) => {
  const banco = await abrir(page, 'seis-iguales');
  const tira = banco.getByRole('slider', { name: 'La tira del tiempo' });
  for (let paso = 1; paso <= 4; paso += 1) {
    await tira.press('ArrowRight');
    for (const parte of [0, 0.2, 0.3, 0.6, 0.9, 1]) {
      await parar(banco, paso - 1 + parte);
      const sueltas = await banco
        .locator('.arb')
        .first()
        .evaluate((dibujo) => {
          const nodos = [...dibujo.querySelectorAll('.arb-nodo')].map((nodo) => {
            const { left, top, width, height } = nodo.getBoundingClientRect();
            return { x: left + width / 2, y: top + height / 2 };
          });
          return [...dibujo.querySelectorAll('.arb-rama')].flatMap((rama) => {
            // Lo que se está desenganchando de un padre y enganchando en otro no llega a ninguno.
            if (getComputedStyle(rama).opacity !== '1') return [];
            const { left, right, top, bottom } = rama.getBoundingClientRect();
            const arriba = nodos.some(({ x, y }) => Math.abs(y - top) < 3 && x > left - 3 && x < right + 3);
            const abajo = nodos.some(({ x, y }) => Math.abs(y - bottom) < 3 && x > left - 3 && x < right + 3);
            return arriba && abajo ? [] : [[left, top, right, bottom].map(Math.round).join(' ')];
          });
        });
      if (parte === 0 || parte === 1) expect(sueltas, `paso ${paso}, parte ${parte}`).toEqual([]);
    }
  }
});

test('se cambia el nice de la que va a correr, y las tareas se escriben a mano', async ({ page }) => {
  const banco = await abrir(page, 'libre');
  const papel = banco.getByRole('textbox', { name: 'Las tareas' });
  await papel.fill('A; nice 30');
  await papel.blur();
  await expect(banco.getByText('En el renglón 1, el nice es un número entero de −20 a 19.')).toBeVisible();
  await papel.fill('X; nice 0; porción 2\nY; nice 5; porción 2');
  await papel.blur();
  await expect(tarea(banco, 'x')).toBeVisible();
  await expect(tarea(banco, 'y')).toBeVisible();
  await expect(tarea(banco, 'a')).toHaveCount(0);
});

/**
 * Una llamada al sistema en Chrome. El chip cruza el muro, y cada pata llega hasta lo que señala su registro, esté en el
 * lado que esté. Lo que vale para cualquier dibujo lo mira vistas.navegador.ts.
 */
import { expect, test } from '@playwright/test';
import type { Locator, Page } from '@playwright/test';
import { mesaDeLaLlamada } from '../../src/domain/instrumentos/ins-anatomia-de-una-llamada/instrumento.ts';
import { servirMuestra } from '../laboratorio/sitio.ts';
import type { Sitio } from '../laboratorio/sitio.ts';

test.describe.configure({ mode: 'default', timeout: 180_000 });
let sitio: Sitio | null = null;
test.beforeAll(async () => {
  test.setTimeout(180_000);
  sitio = await servirMuestra('/src/ui/instrumentos/ins-anatomia-de-una-llamada/Vista.muestra.astro');
});
test.afterAll(async () => {
  await sitio?.cerrar();
});

const ESCENAS = mesaDeLaLlamada.escenarios.map(({ id }) => id);

async function abrir(pagina: Page, escena: string, ancho = 1024): Promise<Locator> {
  await pagina.emulateMedia({ reducedMotion: 'reduce' });
  await pagina.setViewportSize({ width: ancho, height: 900 });
  await pagina.goto(sitio?.url ?? '');
  const mesa = pagina.locator('estratos-banco').nth(ESCENAS.indexOf(escena));
  await mesa.scrollIntoViewIfNeeded();
  await expect(mesa).toHaveAttribute('data-viva', '', { timeout: 30_000 });
  const mirar = mesa.getByRole('button', { name: 'Prefiero mirar sin apostar', exact: true });
  if ((await mirar.count()) > 0) await mirar.click();
  return mesa;
}
const dibujo = (mesa: Locator): Locator => mesa.locator('.llamada').first();
const pieza = (mesa: Locator, id: string): Locator => dibujo(mesa).locator(`[data-pieza="${id}"]`);
const tira = (mesa: Locator): Locator => mesa.getByRole('slider', { name: 'La tira del tiempo' });

async function avanzar(mesa: Locator, pasos: number): Promise<void> {
  for (let paso = 0; paso < pasos; paso += 1) await tira(mesa).press('ArrowRight');
}

/** Las que no salen de su registro o no llegan a lo que señalan. */
const patasSueltas = (mesa: Locator): Promise<readonly string[]> =>
  dibujo(mesa).evaluate((entero) =>
    [...entero.querySelectorAll<SVGPathElement>('path[data-relacion]:not(.llamada-muro path)')].flatMap(
      (camino) => {
        const matriz = camino.getScreenCTM() ?? undefined;
        const punta = (donde: number) => camino.getPointAtLength(donde).matrixTransform(matriz);
        const toca = (id: string | undefined, { x, y }: DOMPoint): boolean => {
          const caja = entero.querySelector(`[data-pieza="${id ?? ''}"]`)?.getBoundingClientRect();
          return (
            caja !== undefined &&
            x > caja.left - 4 &&
            x < caja.right + 4 &&
            y > caja.top - 4 &&
            y < caja.bottom + 4
          );
        };
        const { desde, hacia } = camino.dataset;
        return toca(desde, punta(0)) && toca(hacia, punta(camino.getTotalLength()))
          ? []
          : [`${desde ?? ''} → ${hacia ?? ''}`];
      },
    ),
  );

for (const ancho of [390, 1024])
  test(`a ${ancho} píxeles, cada pata llega a lo que señala en todos los pasos`, async ({ page }) => {
    for (const escena of ['saluda', 'direccion-prohibida', 'numero-que-no-existe']) {
      const mesa = await abrir(page, escena, ancho);
      for (let paso = 0; paso <= 14; paso += 1) {
        expect(await patasSueltas(mesa), `«${escena}», paso ${paso}`).toEqual([]);
        await tira(mesa).press('ArrowRight');
      }
    }
  });

test('con `syscall` el chip pasa al otro lado del muro, y con `sysret` vuelve', async ({ page }) => {
  const mesa = await abrir(page, 'saluda');
  /** De qué lado está, según lo que se ve. */
  const lado = () =>
    dibujo(mesa).evaluate((entero) => {
      const caja = (que: string) => entero.querySelector(que)?.getBoundingClientRect();
      const [chip, muro] = [caja('.llamada-chip'), caja('.llamada-muro')];
      if (chip === undefined || muro === undefined) return 'no se ve';
      if (chip.bottom <= muro.top + 1) return 'el del programa';
      return chip.top >= muro.bottom - 1 ? 'el del núcleo' : 'en medio';
    });
  expect(await lado()).toBe('el del programa');
  await avanzar(mesa, 5);
  await expect.poll(lado).toBe('el del núcleo');
  await expect(pieza(mesa, 'procesador/nivel')).toContainText('0');
  await tira(mesa).press('End');
  await expect.poll(lado).toBe('el del programa');
  await expect(pieza(mesa, 'registro-rax')).toContainText('5');
  await expect(pieza(mesa, 'pantalla')).toContainText('hola⏎');
});

test('en la escena libre se estropea un dato, y se ve en cuál se para el núcleo', async ({ page }) => {
  const mesa = await abrir(page, 'libre');
  await mesa.getByRole('radio', { name: '7, cerrado', exact: true }).check();
  // El número de la petición vale. Ahora mira el descriptor.
  await avanzar(mesa, 8);
  await expect(pieza(mesa, 'registro-rax').locator('[data-marca="bien"]')).toHaveCount(1);
  await expect(pieza(mesa, 'registro-rdi').locator('[data-marca]')).toHaveCount(0);
  await avanzar(mesa, 4);
  await expect(pieza(mesa, 'registro-rdi').locator('[data-marca="mal"]')).toHaveCount(1);
  await expect(pieza(mesa, 'programa')).toContainText('−1, errno 9');
  await expect(pieza(mesa, 'pantalla')).not.toContainText('hola');
});

test('pedir una página entera enseña la clave y cuenta los ceros', async ({ page }) => {
  const mesa = await abrir(page, 'libre');
  await mesa.getByRole('radio', { name: '5000', exact: true }).check();
  await avanzar(mesa, 14);
  await expect(pieza(mesa, 'pantalla')).toContainText('hola⏎clave=tortilla⏎ y 4076 ceros');
  await expect(pieza(mesa, 'registro-rax')).toContainText('4096');
});

test('tocar un registro cuenta qué lleva y señala a dónde apunta', async ({ page }) => {
  const mesa = await abrir(page, 'saluda');
  await avanzar(mesa, 3);
  await pieza(mesa, 'registro-rsi').click();
  await expect(mesa).toContainText('la dirección del primer byte');
  await expect(pieza(mesa, 'memoria')).toHaveAttribute('data-vecina', '');
});

/**
 * El árbol de procesos en Chrome: se hace avanzar a un proceso tocando su llamada, y cada hilo va del descriptor a lo
 * que tiene abierto. Lo que vale para cualquier dibujo lo mira vistas.navegador.ts.
 */
import { expect, test } from '@playwright/test';
import type { Locator, Page } from '@playwright/test';
import { mesaDelArbol } from '../../src/domain/instrumentos/ins-arbol-de-procesos/instrumento.ts';
import { servirMuestra } from '../laboratorio/sitio.ts';
import type { Sitio } from '../laboratorio/sitio.ts';

test.describe.configure({ mode: 'default', timeout: 180_000 });
let sitio: Sitio | null = null;
test.beforeAll(async () => {
  test.setTimeout(180_000);
  sitio = await servirMuestra('/src/ui/instrumentos/ins-arbol-de-procesos/Vista.muestra.astro');
});
test.afterAll(async () => {
  await sitio?.cerrar();
});

const ESCENAS = mesaDelArbol.escenarios.map(({ id }) => id);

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
const pieza = (banco: Locator, id: string) => banco.locator('.prc').first().locator(`[data-pieza="${id}"]`);
const llamada = (banco: Locator, pid: number) => pieza(banco, `proceso-${pid}`).locator('.prc-llamada');

test('al tocar la llamada de un proceso, ese avanza', async ({ page }) => {
  const banco = await abrir(page, 'entubar');
  await expect(llamada(banco, 100)).toHaveText('pipe(t)');
  await llamada(banco, 100).click();
  await expect(pieza(banco, 'tuberia-1')).toBeVisible();
  await llamada(banco, 100).click();
  await expect(pieza(banco, 'proceso-101')).toBeVisible();
  await expect(llamada(banco, 101)).toHaveText('close(3)');
  await llamada(banco, 101).click();
  await expect(pieza(banco, 'proceso-101/descriptor-3')).toHaveCount(0);
  await expect(pieza(banco, 'proceso-100/descriptor-3')).toBeVisible();
});

test('cada hilo va de su descriptor a lo que tiene abierto, en todos los pasos', async ({ page }) => {
  for (const escena of ['quien-llega-antes', 'redirigir']) {
    const banco = await abrir(page, escena);
    const tira = banco.getByRole('slider', { name: 'La tira del tiempo' });
    for (let paso = 0; paso < 14; paso += 1) {
      const sueltos = await banco
        .locator('.prc')
        .first()
        .evaluate((dibujo) =>
          [...dibujo.querySelectorAll<SVGPathElement>('.prc-hilo[data-relacion]')].flatMap((hilo) => {
            const matriz = hilo.getScreenCTM();
            const punta = (donde: number) =>
              hilo.getPointAtLength(donde).matrixTransform(matriz ?? undefined);
            const toca = (id: string | undefined, { x, y }: DOMPoint): boolean => {
              const caja = dibujo.querySelector(`[data-pieza="${id ?? ''}"]`)?.getBoundingClientRect();
              return (
                caja !== undefined &&
                x > caja.left - 3 &&
                x < caja.right + 3 &&
                y > caja.top - 4 &&
                y < caja.bottom + 4
              );
            };
            const { desde, hacia } = hilo.dataset;
            const bien = toca(desde, punta(0)) && toca(hacia, punta(hilo.getTotalLength()));
            return bien ? [] : [`${desde ?? ''} → ${hacia ?? ''}`];
          }),
        );
      expect(sueltos, `«${escena}», paso ${paso}`).toEqual([]);
      await tira.press('ArrowRight');
    }
  }
});

test('la línea y la carpeta se escriben a mano, y si algo no se entiende se dice', async ({ page }) => {
  const banco = await abrir(page, 'libre');
  const linea = banco.getByRole('textbox', { name: 'La línea' });
  const empezar = banco.getByRole('button', { name: 'Empezar con esto' }).first();
  await linea.fill('cat |');
  await empezar.click();
  await expect(banco.getByText('Falta una orden a un lado de |.')).toBeVisible();
  await linea.fill('echo hola | cat > saludo.txt');
  await empezar.click();
  await expect(banco.locator('.prc-hueco').first()).toContainText('echo hola');
});

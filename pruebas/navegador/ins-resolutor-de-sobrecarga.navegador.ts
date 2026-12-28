/** A cuál se llama, en Chrome: los hilos se cruzan, se devuelve una función y se escriben las del lector. */
import { expect, test } from '@playwright/test';
import type { Locator, Page } from '@playwright/test';
import { calentar } from '../laboratorio/calentar.ts';
import { servirMuestra } from '../laboratorio/sitio.ts';
import type { Sitio } from '../laboratorio/sitio.ts';

test.describe.configure({ mode: 'default' });
let sitio: Sitio | null = null;
test.beforeAll(async ({ browser }) => {
  test.setTimeout(240_000);
  sitio = await servirMuestra('/src/ui/instrumentos/ins-resolutor-de-sobrecarga/Vista.muestra.astro');
  await calentar(browser, sitio.url);
});
test.afterAll(async () => {
  await sitio?.cerrar();
});

const pieza = (donde: Locator, id: string): Locator => donde.locator(`[data-pieza="${id}"]`).first();
const tira = (mesa: Locator): Locator => mesa.getByRole('slider', { name: 'La tira del tiempo' });

async function abrir(pagina: Page, escena: string, ancho = 1100, alto = 900): Promise<Locator> {
  await pagina.emulateMedia({ reducedMotion: 'reduce' });
  await pagina.setViewportSize({ width: ancho, height: alto });
  await pagina.goto(sitio?.url ?? '');
  const mesa = pagina.locator(`estratos-banco[data-escena="${escena}"]`);
  await mesa.scrollIntoViewIfNeeded();
  await expect(mesa).toHaveAttribute('data-viva', '', { timeout: 30_000 });
  const mirar = mesa.getByText('Prefiero mirar sin apostar');
  if (await mirar.isVisible()) await mirar.click();
  return mesa;
}

const final = (mesa: Locator): Locator => pieza(mesa, 'elegida');
const ficha = async (mesa: Locator, id: string): Promise<{ readonly x: number; readonly y: number }> => {
  const caja = await pieza(mesa, id).boundingBox();
  if (caja === null) throw new Error(`No se ve ${id}`);
  return { x: caja.x + caja.width / 2, y: caja.y + caja.height / 2 };
};

test('dos hilos que se cruzan no compilan, y al devolver la tercera gana ella', async ({ page }) => {
  const mesa = await abrir(page, 'una-cada-una');
  await tira(mesa).press('End');
  await expect(final(mesa)).toHaveText('No compila. No hay una mejor que todas.');
  const [arriba, abajo] = [
    await ficha(mesa, 'funcion-0/argumento-0'),
    await ficha(mesa, 'funcion-1/argumento-0'),
  ];
  expect(arriba.y).toBeLessThan(abajo.y - 40);
  const [baja, sube] = [
    await ficha(mesa, 'funcion-0/argumento-1'),
    await ficha(mesa, 'funcion-1/argumento-1'),
  ];
  expect(sube.y).toBeLessThan(baja.y - 40);
  await pieza(mesa, 'funcion-2').click();
  await expect(final(mesa)).toHaveText('La llamada es a pagar(int, int).');
  await expect(mesa.locator('.nota')).toHaveCount(0);
  await pieza(mesa, 'funcion-2').click();
  await expect(final(mesa)).toHaveText('No compila. No hay una mejor que todas.');
});

const programa = (mesa: Locator): Locator => mesa.getByRole('textbox', { name: 'Tu programa' });
async function escribir(mesa: Locator, texto: string): Promise<void> {
  await programa(mesa).fill(texto);
  await mesa.getByRole('button', { name: 'Empezar con esto' }).click();
}

test('el lector escribe otro programa entero, con otros nombres', async ({ page }) => {
  const mesa = await abrir(page, 'libre');
  await tira(mesa).press('End');
  await expect(final(mesa)).toHaveText('La llamada es a ver(int&).');
  await escribir(mesa, 'void ver(int&);\nvoid ver(int&&);\nver(7);');
  await tira(mesa).press('End');
  await expect(final(mesa)).toHaveText('La llamada es a ver(int&&).');
  await escribir(mesa, 'struct Metros { Metros(int); };\nvoid medir(Metros);\nvoid medir(...);\nmedir(7);');
  await expect(pieza(mesa, 'llamada')).toHaveText('medir(7)');
  await tira(mesa).press('End');
  await expect(final(mesa)).toHaveText('La llamada es a medir(Metros).');
});

test('si no se entiende, se dice por qué, y el dibujo se queda como estaba', async ({ page }) => {
  const mesa = await abrir(page, 'libre');
  await escribir(mesa, 'void ver(int);\nmirar(7);');
  await expect(mesa.getByRole('alert')).toContainText('Ninguna de las funciones se llama');
  await expect(pieza(mesa, 'llamada')).toHaveText('ver(n)');
});

test('en un teléfono se toca una ficha y dice qué hay que hacerle al argumento', async ({ page }) => {
  const mesa = await abrir(page, 'una-letra', 390);
  await tira(mesa).press('End');
  await pieza(mesa, 'funcion-1/argumento-0').click();
  await expect(mesa.locator('.nota')).toContainText('se convierte');
});

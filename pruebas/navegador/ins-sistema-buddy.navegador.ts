/** El sistema buddy en Chrome: la tira que se corta, la cuenta de la pareja, lo que pide el lector y las notas. */
import { expect, test } from '@playwright/test';
import type { Locator, Page } from '@playwright/test';
import { enReposo } from '../laboratorio/accesibilidad.ts';
import { servirMuestra } from '../laboratorio/sitio.ts';
import type { Sitio } from '../laboratorio/sitio.ts';
import { historia } from '../laboratorio/vista-viva.ts';

test.describe.configure({ mode: 'default' });
let sitio: Sitio | null = null;
test.beforeAll(async () => {
  test.setTimeout(180_000);
  sitio = await servirMuestra('/src/ui/instrumentos/ins-sistema-buddy/Vista.muestra.astro');
});
test.afterAll(async () => {
  await sitio?.cerrar();
});

const pieza = (donde: Locator, id: string): Locator => donde.locator(`[data-pieza="${id}"]`).first();
const tira = (donde: Locator): Locator => donde.locator('.tira').getByRole('slider');

/** Una escena despierta, sin apuesta y al principio de su tira. */
async function abrir(pagina: Page, escena: string, ancho = 1100, alto = 900): Promise<Locator> {
  await pagina.emulateMedia({ reducedMotion: 'reduce' });
  await pagina.setViewportSize({ width: ancho, height: alto });
  await pagina.goto(sitio?.url ?? '');
  const suya = pagina.locator(`estratos-banco[data-escena="${escena}"]`);
  await suya.scrollIntoViewIfNeeded();
  await expect(suya).toHaveAttribute('data-viva', '', { timeout: 30_000 });
  const sinApostar = suya.getByRole('button', { name: 'Prefiero mirar sin apostar' });
  if (await sinApostar.isVisible()) await sinApostar.click();
  await tira(suya).press('Home');
  return suya;
}

/** Pasa la mano por toda la tira, adelante y atrás, y la suelta a la mitad. */
async function arrastrar(pagina: Page, mesa: Locator): Promise<void> {
  const caja = await tira(mesa).boundingBox();
  if (caja === null) throw new Error('no se ve la tira');
  const y = caja.y + caja.height / 2;
  await pagina.mouse.move(caja.x + 4, y);
  await pagina.mouse.down();
  for (const parte of [0.3, 0.9, 0.2, 1, 0.5])
    await pagina.mouse.move(caja.x + caja.width * parte, y, { steps: 4 });
  await pagina.mouse.up();
}

/** La nota se abre en la misma página y sin tapar lo que se ha tocado. */
async function abreSuNota(pagina: Page, mesa: Locator, id: string, dice: string): Promise<void> {
  const suya = pieza(mesa, id);
  await suya.click();
  const nota = mesa.locator('.nota');
  await expect(nota).toBeVisible();
  await expect(nota).toContainText(dice);
  await pagina.keyboard.press('Escape');
  await expect(nota).toHaveCount(0);
}

const bloques = (mesa: Locator): Locator => mesa.locator('.buddy__bloque');
const numeros = (mesa: Locator): Locator => mesa.locator('.buddy__cuenta > b');

test('para dar 8 KiB el terreno se corta tres veces, y al liberar se junta otra vez', async ({ page }) => {
  const mesa = await abrir(page, 'partir-y-juntar');
  await expect(bloques(mesa)).toHaveCount(1);
  for (const cuantos of [1, 2, 3, 4]) {
    await tira(mesa).press('ArrowRight');
    await expect(bloques(mesa)).toHaveCount(cuantos);
  }
  await tira(mesa).press('End');
  await expect(bloques(mesa)).toHaveCount(1);
});

test('la cuenta cambia el bit que vale lo que mide el bloque', async ({ page }) => {
  const mesa = await abrir(page, 'con-su-pareja-o-con-el-vecino');
  await tira(mesa).press('ArrowRight');
  // La escena compara dos historias, y se mira la primera.
  const una = historia(mesa, 0);
  await pieza(una, 'bloque-3-0').click();
  await expect(numeros(una)).toHaveCount(3);
  const [empieza, mide, suya] = (await numeros(una).allTextContents()).map(Number);
  expect((empieza ?? 0) ^ (mide ?? 0)).toBe(suya);
});

test('arrastrar la tira arriba y abajo no deja nada de otro paso', async ({ page }) => {
  const mesa = await abrir(page, 'partir-y-juntar');
  await arrastrar(page, mesa);
  await tira(mesa).press('End');
  await expect(bloques(mesa)).toHaveCount(1);
  await tira(mesa).press('Home');
  await expect(bloques(mesa)).toHaveCount(1);
  await expect(mesa.locator('.buddy__arco')).toHaveCount(0);
});

test('dos huecos seguidos que no son pareja se quedan sueltos, y cada uno lo dice', async ({ page }) => {
  const mesa = await abrir(page, 'vecinos-que-no-son-pareja');
  for (const _ of [1, 2]) await tira(mesa).press('ArrowRight');
  await expect(mesa.locator('.buddy__bloque[data-estado="libre"]')).toHaveCount(2);
  await expect(mesa.locator('.buddy__trazos:visible .buddy__arco')).toHaveCount(2);
  await abreSuNota(page, mesa, 'sin-servir', 'sumando huecos');
});

test('el lector pide y libera, también en un teléfono', async ({ page }) => {
  const mesa = await abrir(page, 'libre', 390, 844);
  await mesa.getByRole('button', { name: 'Pide 12 KiB' }).click();
  const sigue = mesa.getByRole('button', { name: 'sigue' });
  // Con el bloque de camino, el relato cambia de largo y «sigue» puede irse antes de que llegue el clic.
  for (await enReposo(page); await sigue.isVisible(); await enReposo(page)) await sigue.click();
  await expect(mesa.locator('.buddy__bloque[data-estado="dado"]')).toHaveCount(1);
  await mesa.getByRole('button', { name: 'libera a' }).click();
  await expect(mesa.locator('.buddy__bloque[data-estado="dado"]')).toHaveCount(0);
});

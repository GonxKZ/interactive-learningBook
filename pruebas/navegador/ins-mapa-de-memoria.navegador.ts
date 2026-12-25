/** El mapa de memoria en Chrome: se escribe una dirección y llega a su planta, y el bit que se enciende se elige. */
import { expect, test } from '@playwright/test';
import type { Locator, Page } from '@playwright/test';
import { calentar } from '../laboratorio/calentar.ts';
import { servirMuestra } from '../laboratorio/sitio.ts';
import type { Sitio } from '../laboratorio/sitio.ts';

test.describe.configure({ mode: 'default' });
let sitio: Sitio | null = null;
test.beforeAll(async ({ browser }) => {
  test.setTimeout(240_000);
  sitio = await servirMuestra('/src/ui/instrumentos/ins-mapa-de-memoria/Vista.muestra.astro');
  await calentar(browser, sitio.url);
});
test.afterAll(async () => {
  await sitio?.cerrar();
});

const pieza = (donde: Locator, id: string): Locator => donde.locator(`[data-pieza="${id}"]`);
const tira = (mesa: Locator): Locator => mesa.locator('.tira').getByRole('slider');

/** Una escena despierta y sin apuesta. */
async function abrir(pagina: Page, escena: string): Promise<Locator> {
  await pagina.emulateMedia({ reducedMotion: 'reduce' });
  await pagina.setViewportSize({ width: 1100, height: 900 });
  await pagina.goto(sitio?.url ?? '');
  const mesa = pagina.locator(`estratos-banco[data-escena="${escena}"]`);
  await mesa.scrollIntoViewIfNeeded();
  await expect(mesa).toHaveAttribute('data-viva', '', { timeout: 30_000 });
  await mesa.getByRole('button', { name: 'Prefiero mirar sin apostar' }).click();
  return mesa;
}

test('una dirección escrita a mano llega a su planta, y contesta quien vive ahí', async ({ page }) => {
  const mesa = await abrir(page, 'regiones');
  await tira(mesa).press('End');
  await mesa.getByRole('textbox', { name: 'Pide tú' }).fill('0xE000ED08');
  await mesa.getByRole('button', { name: 'leer', exact: true }).click();
  await tira(mesa).press('End');
  await expect(pieza(mesa, 'acceso')).toContainText('contesta el bloque de control');
  await expect(pieza(mesa, 'bloque-de-control')).toHaveAttribute('data-contesta', '');
});

test('lo que se escribe en un alias enciende un bit, y la palabra queda a la vista', async ({ page }) => {
  const mesa = await abrir(page, 'regiones');
  await tira(mesa).press('End');
  await mesa.getByRole('textbox', { name: 'Pide tú' }).fill('0x22000004');
  await mesa.getByRole('button', { name: 'escribir', exact: true }).click();
  await tira(mesa).press('End');
  // La palabra valía 42, que son los bits 1, 3 y 5. El alias es el del bit 1, que ya estaba encendido.
  await expect(pieza(mesa, 'palabra-20000000')).toContainText('0x0000002A');
  await mesa.getByRole('textbox', { name: 'Lo que se escribe' }).fill('0');
  await mesa.getByRole('button', { name: 'escribir', exact: true }).click();
  await tira(mesa).press('End');
  await expect(pieza(mesa, 'palabra-20000000')).toContainText('0x00000028');
});

test('si no es una dirección, lo dice', async ({ page }) => {
  const mesa = await abrir(page, 'regiones');
  await mesa.getByRole('textbox', { name: 'Pide tú' }).fill('la de la lavadora');
  await mesa.getByRole('button', { name: 'leer', exact: true }).click();
  await expect(mesa.getByText('Eso no es una dirección.').first()).toBeVisible();
});

test('al cambiar de bit cambian las dos historias, y una pierde el que ya estaba', async ({ page }) => {
  const mesa = await abrir(page, 'un-bit');
  const [alias, entera] = [mesa.locator('.banco__historia').first(), mesa.locator('.banco__historia').nth(1)];
  await mesa.getByLabel('El bit que se enciende').fill('9');
  await tira(mesa).press('End');
  await expect(pieza(alias, 'acceso')).toContainText('0x22002024');
  await expect(pieza(alias, 'palabra-20000100')).toContainText('0x00000201');
  await expect(pieza(entera, 'acceso')).toContainText(/escribir 512 en\s*0x20000100/u);
  await expect(pieza(entera, 'palabra-20000100')).toContainText('0x00000200');
});

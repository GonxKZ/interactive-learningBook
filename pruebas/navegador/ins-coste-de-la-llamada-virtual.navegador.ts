/** A quién le toca, en Chrome: se llama a los objetos, se cambia uno de clase y se ordenan los que quedan. */
import { expect, test } from '@playwright/test';
import type { Locator, Page } from '@playwright/test';
import { calentar } from '../laboratorio/calentar.ts';
import { servirMuestra } from '../laboratorio/sitio.ts';
import type { Sitio } from '../laboratorio/sitio.ts';

test.describe.configure({ mode: 'default' });
let sitio: Sitio | null = null;
test.beforeAll(async ({ browser }) => {
  test.setTimeout(240_000);
  sitio = await servirMuestra('/src/ui/instrumentos/ins-coste-de-la-llamada-virtual/Vista.muestra.astro');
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

const fallos = (mesa: Locator): Locator => pieza(mesa, 'fallos').locator('[data-valor]');
const clases = (mesa: Locator): Promise<string[]> => mesa.locator('.virtual-objeto b').allTextContents();

test('juntos solo se falla al empezar y al cambiar de clase; por turno, siempre', async ({ page }) => {
  const mesa = await abrir(page, 'libre');
  await mesa.getByRole('radio', { name: 'Juntos', exact: true }).check();
  for (let paso = 0; paso < 24; paso += 1) await tira(mesa).press('ArrowRight');
  await expect(fallos(mesa)).toHaveText('4 de 24');
  await mesa.getByRole('radio', { name: 'Por turno', exact: true }).check();
  await expect(fallos(mesa)).toHaveText('0 de 0');
  for (let paso = 0; paso < 24; paso += 1) await tira(mesa).press('ArrowRight');
  await expect(fallos(mesa)).toHaveText('24 de 24');
});

test('al tocar un objeto de tu lista cambia de clase, y a los que ya se ha llamado se les abre la nota', async ({
  page,
}) => {
  const mesa = await abrir(page, 'libre');
  const [antes] = await clases(mesa);
  await pieza(mesa, 'lista/objeto-0').click();
  await expect.poll(async () => (await clases(mesa))[0]).not.toBe(antes);
  await expect(mesa.locator('.nota')).toHaveCount(0);
  await tira(mesa).press('End');
  await pieza(mesa, 'lista/objeto-0').click();
  await expect(mesa.locator('.nota')).toContainText('Objeto 1');
});

test('juntar los que quedan deja como estaban los que ya se han llamado', async ({ page }) => {
  const mesa = await abrir(page, 'al-azar');
  for (let paso = 0; paso < 3; paso += 1) await tira(mesa).press('ArrowRight');
  const antes = await clases(mesa);
  await mesa.getByRole('button', { name: 'Juntar los de cada clase' }).click();
  await expect.poll(async () => (await clases(mesa)).slice(3)).not.toEqual(antes.slice(3));
  const ahora = await clases(mesa);
  expect(ahora.slice(0, 3)).toEqual(antes.slice(0, 3));
  expect([...ahora].sort()).toEqual([...antes].sort());
  // Después ya no se ofrece lo que no cambiaría nada.
  await expect(mesa.getByRole('button', { name: 'Juntar los de cada clase' })).toHaveCount(0);
});

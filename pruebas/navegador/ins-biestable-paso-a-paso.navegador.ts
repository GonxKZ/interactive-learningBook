/**
 * Los mandos del biestable en Chrome: con ellos se escribe un bit, y se queda al soltarlos. Que todo quepa, se lea y se
 * alcance lo mide `vistas.navegador.ts`, igual que en las demás.
 */
import { expect, test } from '@playwright/test';
import type { Locator, Page } from '@playwright/test';
import { servirMuestra } from '../laboratorio/sitio.ts';
import type { Sitio } from '../laboratorio/sitio.ts';

test.describe.configure({ mode: 'default' });
let sitio: Sitio | null = null;
test.beforeAll(async () => {
  test.setTimeout(180_000);
  sitio = await servirMuestra('/src/ui/instrumentos/ins-biestable-paso-a-paso/Vista.muestra.astro');
});
test.afterAll(async () => {
  await sitio?.cerrar();
});

async function abrir(pagina: Page, escena: string): Promise<Locator> {
  await pagina.emulateMedia({ reducedMotion: 'reduce' });
  await pagina.setViewportSize({ width: 390, height: 844 });
  await pagina.goto(sitio?.url ?? '');
  const suya = pagina.locator(`estratos-banco[data-escena="${escena}"]`);
  await suya.scrollIntoViewIfNeeded();
  await expect(suya).toHaveAttribute('data-viva', '', { timeout: 30_000 });
  return suya;
}

const mando = (mesa: Locator, cual: string): Locator =>
  mesa.getByRole('button', { name: new RegExp(`^Poner ${cual} a `, 'u') });

test('se escribe un 1 con el mando de poner, y sigue ahí al soltarlo', async ({ page }) => {
  const mesa = await abrir(page, 'poner-y-quitar');
  const tira = mesa.locator('.tira').getByRole('slider');
  const dice = mesa.locator('.formas__frase');
  await tira.press('End');
  await expect(dice).toHaveText('Quieto, y guarda un 0.');

  await mando(mesa, 'S̄').click();
  await tira.press('End');
  await expect(dice).toHaveText('Quieto, y guarda un 1.');

  await mando(mesa, 'S̄').click();
  await tira.press('End');
  await expect(mando(mesa, 'S̄')).toHaveText('1');
  await expect(dice).toHaveText('Quieto, y guarda un 1.');
});

test('antes de contestar, los mandos no se mueven', async ({ page }) => {
  const mesa = await abrir(page, 'soltar-el-mando');
  await expect(mando(mesa, 'S̄')).toBeDisabled();
  await mesa.getByRole('button', { name: 'Prefiero mirar sin apostar' }).click();
  await expect(mando(mesa, 'S̄')).toBeEnabled();
});

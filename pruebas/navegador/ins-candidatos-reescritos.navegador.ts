/** Quién contesta a una comparación, en Chrome: se quita un operador, se pone otro y se da la vuelta. */
import { expect, test } from '@playwright/test';
import type { Locator, Page } from '@playwright/test';
import { calentar } from '../laboratorio/calentar.ts';
import { servirMuestra } from '../laboratorio/sitio.ts';
import type { Sitio } from '../laboratorio/sitio.ts';

test.describe.configure({ mode: 'default' });
let sitio: Sitio | null = null;
test.beforeAll(async ({ browser }) => {
  test.setTimeout(240_000);
  sitio = await servirMuestra('/src/ui/instrumentos/ins-candidatos-reescritos/Vista.muestra.astro');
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

const respuesta = (mesa: Locator): Locator => pieza(mesa, 'respuesta');

test('sin operator== no compila, y al ponerlo contesta él', async ({ page }) => {
  const mesa = await abrir(page, 'solo-el-orden');
  await tira(mesa).press('End');
  await expect(respuesta(mesa)).toContainText('No compila.');
  await pieza(mesa, 'clase/igual').click();
  await expect(respuesta(mesa)).toContainText('a.operator==(b) devuelve false.');
  await expect(respuesta(mesa)).toContainText('La respuesta es falso.');
  await expect(pieza(mesa, 'clase/igual')).toHaveAttribute('data-contesta', '');
  await expect(mesa.locator('.nota')).toHaveCount(0);
});

test('con el 15 delante, a y b cambian de sitio y contesta b', async ({ page }) => {
  const mesa = await abrir(page, 'libre');
  await mesa.getByRole('radio', { name: '15 y b', exact: true }).check();
  await mesa.getByRole('radio', { name: '<', exact: true }).check();
  await tira(mesa).press('End');
  await expect(respuesta(mesa)).toContainText('b.operator<=>(15) devuelve greater.');
  await expect(respuesta(mesa)).toContainText('La respuesta es verdadero.');
  const fichas = pieza(mesa, 'forma-al-reves').locator('.quien-ficha');
  await expect(fichas).toHaveText(['b', '15']);
});

test('con un != en la clase, el == ya no sirve para darle la vuelta', async ({ page }) => {
  const mesa = await abrir(page, 'libre');
  await mesa.getByRole('radio', { name: '15 y b', exact: true }).check();
  await mesa.getByRole('radio', { name: '==', exact: true }).check();
  await tira(mesa).press('End');
  await expect(respuesta(mesa)).toContainText('La respuesta es falso.');
  await pieza(mesa, 'clase/distinto').click();
  await expect(respuesta(mesa)).toContainText('No compila.');
  await expect(pieza(mesa, 'forma-al-reves')).toContainText('lo impide el !=');
});

test('en un teléfono, al tocar una de las maneras sale su nota', async ({ page }) => {
  const mesa = await abrir(page, 'un-menor-que-no-esta', 390);
  await tira(mesa).press('End');
  await pieza(mesa, 'forma-reescrita').click();
  await expect(mesa.locator('.nota')).toContainText('la elegida');
});

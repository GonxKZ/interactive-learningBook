/** Dónde se busca, en Chrome: se avanza, se tapa una función con otra y se cambia cómo se llama. */
import { expect, test } from '@playwright/test';
import type { Locator, Page } from '@playwright/test';
import { calentar } from '../laboratorio/calentar.ts';
import { servirMuestra } from '../laboratorio/sitio.ts';
import type { Sitio } from '../laboratorio/sitio.ts';

test.describe.configure({ mode: 'default' });
let sitio: Sitio | null = null;
test.beforeAll(async ({ browser }) => {
  test.setTimeout(240_000);
  sitio = await servirMuestra('/src/ui/instrumentos/ins-conjunto-de-busqueda/Vista.muestra.astro');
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

const lista = (mesa: Locator): Locator => pieza(mesa, 'encontradas');

test('un avisar en el bloque tapa a todos los demás, y al quitarlo vuelven', async ({ page }) => {
  const mesa = await abrir(page, 'libre');
  await tira(mesa).press('End');
  await expect(lista(mesa)).toHaveText('En la lista hay tres, y se elige una.');
  await pieza(mesa, 'fuera/bloque').click();
  await expect(lista(mesa)).toHaveText('En la lista solo está la del bloque.');
  await expect(pieza(mesa, 'tipos/tipo')).toHaveAttribute('data-como', 'no-se-llega');
  await expect(mesa.locator('.nota')).toHaveCount(0);
  await pieza(mesa, 'fuera/bloque').click();
  await expect(lista(mesa)).toHaveText('No compila. Es una variable.');
  await pieza(mesa, 'fuera/bloque').click();
  await expect(lista(mesa)).toHaveText('En la lista hay tres, y se elige una.');
});

test('con el nombre entre paréntesis no se mira en geo, y con un int tampoco', async ({ page }) => {
  const mesa = await abrir(page, 'libre');
  await mesa.getByRole('radio', { name: '(avisar)(p)', exact: true }).check();
  await tira(mesa).press('End');
  await expect(lista(mesa)).toHaveText('En la lista solo está la global.');
  await expect(pieza(mesa, 'llamada')).toContainText('(avisar)(p);');
  await mesa.getByRole('radio', { name: 'avisar(p)', exact: true }).check();
  await mesa.getByRole('radio', { name: 'int', exact: true }).check();
  await tira(mesa).press('End');
  await expect(lista(mesa)).toHaveText('En la lista solo está la global.');
  await mesa.getByRole('radio', { name: 'std::vector<geo::Punto>', exact: true }).check();
  await tira(mesa).press('End');
  await expect(lista(mesa)).toHaveText('En la lista hay tres, y se elige una.');
});

test('en un teléfono se ve todo a la vez, también lo que hay en la lista', async ({ page }) => {
  const mesa = await abrir(page, 'dos-busquedas', 390, 844);
  const [dibujo, ultima] = [
    await mesa.locator('.formas').first().boundingBox(),
    await lista(mesa).boundingBox(),
  ];
  if (dibujo === null || ultima === null) throw new Error('No se ve el dibujo');
  expect(ultima.y + ultima.height).toBeLessThanOrEqual(dibujo.y + dibujo.height + 1);
});

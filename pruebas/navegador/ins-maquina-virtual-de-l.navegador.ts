/** La máquina virtual de L en Chrome: la pila que crece y mengua, la variable que se muda y el programa del lector. */
import { expect, test } from '@playwright/test';
import type { Locator, Page } from '@playwright/test';
import { servirMuestra } from '../laboratorio/sitio.ts';
import type { Sitio } from '../laboratorio/sitio.ts';

test.describe.configure({ mode: 'default' });
let sitio: Sitio | null = null;
test.beforeAll(async () => {
  test.setTimeout(180_000);
  sitio = await servirMuestra('/src/ui/instrumentos/ins-maquina-virtual-de-l/Vista.muestra.astro');
});
test.afterAll(async () => {
  await sitio?.cerrar();
});

const pieza = (donde: Locator, id: string): Locator => donde.locator(`[data-pieza="${id}"]`).first();
const valor = (donde: Locator, id: string): Locator => pieza(donde, id).locator('[data-valor]').first();
const tira = (donde: Locator): Locator => donde.locator('.tira').getByRole('slider');
const huecos = (donde: Locator): Locator => donde.locator('.maquina__hueco');

/** Una escena despierta y al principio de su tira. */
async function abrir(pagina: Page, escena: string, ancho = 1100, alto = 900): Promise<Locator> {
  await pagina.emulateMedia({ reducedMotion: 'reduce' });
  await pagina.setViewportSize({ width: ancho, height: alto });
  await pagina.goto(sitio?.url ?? '');
  const suya = pagina.locator(`estratos-banco[data-escena="${escena}"]`);
  await suya.scrollIntoViewIfNeeded();
  await expect(suya).toHaveAttribute('data-viva', '', { timeout: 30_000 });
  await tira(suya).press('Home');
  return suya;
}

async function avanzar(mesa: Locator, pasos: number): Promise<void> {
  for (let paso = 0; paso < pasos; paso += 1) await tira(mesa).press('ArrowRight');
}

test('un bucle deja la pila como estaba y escribe la suma', async ({ page }) => {
  const mesa = await abrir(page, 'un-bucle');
  await expect(huecos(mesa)).toHaveCount(1);
  await tira(mesa).press('End');
  await expect(huecos(mesa)).toHaveCount(0);
  await expect(pieza(mesa, 'salida-1')).toHaveText('5');
  await tira(mesa).press('Home');
  await expect(pieza(mesa, 'salida-1')).toHaveCount(0);
});

test('al devolver, la `i` pasa de la pila a su celda', async ({ page }) => {
  const mesa = await abrir(page, 'una-variable-que-se-muda');
  await avanzar(mesa, 13);
  await expect(pieza(mesa, 'celda-0')).toHaveAttribute('data-clase', 'abierta');
  await expect(pieza(mesa, 'marco-1')).toBeVisible();
  await avanzar(mesa, 1);
  await expect(pieza(mesa, 'celda-0')).toHaveAttribute('data-clase', 'cerrada');
  await expect(valor(mesa, 'celda-0')).toHaveText('8');
  await expect(pieza(mesa, 'marco-1')).toHaveCount(0);
});

test('la instrucción lleva al lado el nombre de su variable, y en la pila se marca su lugar', async ({
  page,
}) => {
  const mesa = await abrir(page, 'un-bucle');
  const usada = mesa.locator('.maquina__hueco[data-usada]');
  await avanzar(mesa, 14);
  await expect(pieza(mesa, 'instruccion')).toHaveText(/LOCAL_GUARDA 0\s*s$/u);
  await expect(usada).toHaveCount(1);
  await expect(usada).toHaveAttribute('data-pieza', 'hueco-1');
  await expect(usada.locator('code')).toHaveText('s');
  await avanzar(mesa, 1);
  await expect(usada).toHaveCount(0);
});

test('lo que pone el `para` no se confunde con una variable del programa', async ({ page }) => {
  const mesa = await abrir(page, 'una-variable-que-se-muda');
  await expect(huecos(mesa).locator('code')).toHaveText(['limite']);
  await expect(huecos(mesa).locator('i')).toHaveText(['hasta', 'va por', 'función', 'función']);
  await pieza(mesa, 'hueco-4').click();
  await expect(mesa.locator('.nota')).toContainText('el programa no puede nombrarla');
});

test('el lector escribe su programa, y si está mal se le dice en qué línea', async ({ page }) => {
  const mesa = await abrir(page, 'dos-que-comparten', 390, 844);
  const programa = mesa.getByRole('textbox', { name: 'El programa' });
  const empezar = mesa.getByRole('button', { name: 'Empezar con esto' });
  await programa.fill('fn principal() {\n    escribe(texto(6 * 7));\n}\n');
  await empezar.click();
  await tira(mesa).press('End');
  await expect(pieza(mesa, 'salida-1')).toHaveText('42');
  await programa.fill('fn principal() {\n    escribe(6);\n}\n');
  await empezar.click();
  await expect(mesa).toContainText('Línea 2.');
});

test('al tocar un lugar de la pila se abre su nota', async ({ page }) => {
  const mesa = await abrir(page, 'un-bucle');
  await avanzar(mesa, 2);
  await huecos(mesa).first().click();
  await expect(mesa.locator('.nota')).toBeVisible();
  await page.keyboard.press('Escape');
  await expect(mesa.locator('.nota')).toHaveCount(0);
});

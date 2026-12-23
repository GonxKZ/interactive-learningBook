/** La memoria por bloques en Chrome: escribir en una página, llenar huecos a mano y compactar. */
import AxeBuilder from '@axe-core/playwright';
import { expect, test } from '@playwright/test';
import type { Locator, Page } from '@playwright/test';
import { servirMuestra } from '../laboratorio/sitio.ts';
import type { Sitio } from '../laboratorio/sitio.ts';

test.describe.configure({ mode: 'default' });
let sitio: Sitio | null = null;
test.beforeAll(async () => {
  test.setTimeout(120_000);
  sitio = await servirMuestra('/src/ui/instrumentos/ins-memoria-fisica-fragmentada/Vista.muestra.astro');
});
test.afterAll(async () => {
  await sitio?.cerrar();
});

async function abrir(pagina: Page, escena: string, ancho = 1024): Promise<Locator> {
  await pagina.setViewportSize({ width: ancho, height: 900 });
  await pagina.goto(sitio?.url ?? '');
  const suya = pagina.locator(`estratos-banco[data-escena="${escena}"]`);
  await suya.scrollIntoViewIfNeeded();
  await expect(suya).toHaveAttribute('data-viva', '', { timeout: 30_000 });
  return suya;
}
const pieza = (donde: Locator, id: string): Locator => donde.locator(`[data-pieza="${id}"]`);

/** Avanza por la tira del tiempo, un paso cada vez. */
async function avanzar(pagina: Page, mesa: Locator, pasos: number): Promise<void> {
  await mesa.getByRole('slider').last().focus();
  for (let paso = 0; paso < pasos; paso += 1) await pagina.keyboard.press('ArrowRight');
}
const pagina = (mesa: Locator, region: string, numero: number): Locator =>
  mesa
    .locator('.fragmentos__region')
    .filter({ hasText: `Región ${region}` })
    .getByRole('button', { name: new RegExp(`\\b${numero}\\b`, 'u') })
    .first();
const PASOS = 2;

test('escribir en una página le da un marco, y soltarla se lo quita', async ({ page }) => {
  const mesa = await abrir(page, 'libre');
  await pagina(mesa, 'A', 3).click();
  await expect(pieza(mesa, 'tuya-0-3')).toBeVisible();
  await expect(pieza(mesa, 'proceso')).toContainText('usa 1');
  await pagina(mesa, 'A', 3).click();
  await expect(pieza(mesa, 'tuya-0-3')).toHaveCount(0);
  await expect(pieza(mesa, 'proceso')).toContainText('usa 0');
});

test('un hueco se llena a mano, y el bloque deja de estar entero', async ({ page }) => {
  const mesa = await abrir(page, 'libre');
  await expect(pieza(mesa, 'memoria')).toContainText('6 bloques enteros');
  await mesa.getByRole('button', { name: 'una de otro proceso' }).click();
  await pieza(mesa, 'marco-20').click();
  await expect(pieza(mesa, 'memoria')).toContainText('5 bloques enteros');
  await expect(pieza(mesa, 'bloque-1')).not.toHaveAttribute('data-entera', '');
  await mesa.getByRole('button', { name: 'Se cierran los otros procesos' }).click();
  await expect(pieza(mesa, 'memoria')).toContainText('6 bloques enteros');
});

test('tocar una región señala el bloque que tiene', async ({ page }) => {
  const mesa = await abrir(page, 'libre');
  await pagina(mesa, 'A', 0).click();
  await pieza(mesa, 'region-0').click();
  await expect(mesa.locator('.nota')).toContainText('Región A');
  await expect(pieza(mesa, 'tuya-0-0')).toHaveAttribute('data-vecina', '');
});

for (const ancho of [320, 390, 768, 1440]) {
  test(`a ${ancho} píxeles las bandejas caben en su papel y ninguna pisa a otra`, async ({ page }) => {
    const mesa = await abrir(page, 'libre', ancho);
    const cajas = await mesa
      .locator('.fragmentos__bandeja')
      .evaluateAll((todas) =>
        todas
          .map((una) => una.getBoundingClientRect())
          .map(({ x, y, right, bottom }) => [x, y, right, bottom]),
      );
    expect(cajas).toHaveLength(6);
    const hoja = await mesa.locator('.banco__dibujo').boundingBox();
    for (const [lugar, [x = 0, y = 0, derecha = 0, abajo = 0]] of cajas.entries()) {
      expect(x).toBeGreaterThanOrEqual((hoja?.x ?? 0) - 1);
      expect(derecha).toBeLessThanOrEqual((hoja?.x ?? 0) + (hoja?.width ?? 0) + 1);
      for (const [otraX = 0, otraY = 0, otraDerecha = 0, otraAbajo = 0] of cajas.slice(lugar + 1)) {
        const separadas = otraX >= derecha || x >= otraDerecha || otraY >= abajo || y >= otraAbajo;
        expect(separadas).toBe(true);
      }
    }
  });
}

for (const tema of ['light', 'dark'] as const) {
  test(`es accesible con el tema ${tema === 'light' ? 'claro' : 'oscuro'}`, async ({ page }) => {
    await page.emulateMedia({ colorScheme: tema });
    const mesa = await abrir(page, 'libre');
    await avanzar(page, mesa, PASOS);
    const { violations } = await new AxeBuilder({ page })
      .include('estratos-banco[data-escena="libre"]')
      .analyze();
    expect(violations.map(({ id, nodes }) => [id, nodes.map(({ target }) => target)])).toEqual([]);
  });
}

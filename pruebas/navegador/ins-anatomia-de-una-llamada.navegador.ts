/** Una llamada al sistema en Chrome: el impreso cruza el muro, y vuelve con la respuesta. */
import AxeBuilder from '@axe-core/playwright';
import { expect, test } from '@playwright/test';
import type { Locator, Page } from '@playwright/test';
import { servirMuestra } from '../laboratorio/sitio.ts';
import type { Sitio } from '../laboratorio/sitio.ts';

test.describe.configure({ mode: 'default' });
let sitio: Sitio | null = null;
test.beforeAll(async () => {
  test.setTimeout(120_000);
  sitio = await servirMuestra('/src/ui/instrumentos/ins-anatomia-de-una-llamada/Vista.muestra.astro');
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

/** Una de las lengüetas de un ajuste. */
async function elegir(mesa: Locator, ajuste: string, opcion: string): Promise<void> {
  await mesa.getByRole('group', { name: ajuste }).getByText(opcion, { exact: true }).click();
}
const PASOS = 8;

/** A qué lado del muro está el impreso, medido en la pantalla. */
async function lado(mesa: Locator): Promise<string | null> {
  return mesa.locator('.llamada').evaluate((dibujo) => {
    const impreso = dibujo.querySelector('.llamada__impreso')?.getBoundingClientRect();
    const sitios = [...dibujo.querySelectorAll('.llamada__sitio')];
    const suyo = sitios.find((sitio) => {
      const caja = sitio.getBoundingClientRect();
      return impreso !== undefined && Math.abs(caja.x - impreso.x) < 2 && Math.abs(caja.y - impreso.y) < 2;
    });
    return suyo?.getAttribute('data-de') ?? null;
  });
}

test('con `syscall` el impreso pasa al otro lado, y con `sysret` vuelve', async ({ page }) => {
  const mesa = await abrir(page, 'libre');
  expect(await lado(mesa)).toBe('programa');
  await avanzar(page, mesa, 5);
  await expect.poll(async () => lado(mesa)).toBe('nucleo');
  await expect(pieza(mesa, 'procesador/nivel')).toContainText('0');
  await page.keyboard.press('End');
  await expect.poll(async () => lado(mesa)).toBe('programa');
  await expect(pieza(mesa, 'registro-rax')).toContainText('5');
  await expect(pieza(mesa, 'pantalla')).toContainText('hola⏎');
});

test('con un descriptor cerrado se queda en la segunda comprobación', async ({ page }) => {
  const mesa = await abrir(page, 'libre');
  await elegir(mesa, 'Por el descriptor', '7, cerrado');
  await avanzar(page, mesa, 12);
  await page.keyboard.press('End');
  await expect(mesa.locator('.llamada__marca[data-marca="bien"]')).toHaveCount(1);
  await expect(mesa.locator('.llamada__marca[data-marca="mal"]')).toHaveCount(1);
  await expect(pieza(mesa, 'programa')).toContainText('−1, errno 9');
  await expect(pieza(mesa, 'pantalla')).not.toContainText('hola');
});

test('pedir más de lo escrito enseña lo que había detrás', async ({ page }) => {
  const mesa = await abrir(page, 'libre');
  await elegir(mesa, 'Bytes que pide escribir', '50');
  await avanzar(page, mesa, 3);
  await expect(pieza(mesa, 'memoria').locator('mark')).toHaveText(/^hola⏎clave=tortilla⏎0{31}$/u);
  await page.keyboard.press('End');
  await expect(pieza(mesa, 'pantalla')).toContainText('clave=tortilla⏎ y 31 ceros');
});

test('tocar un registro cuenta qué lleva y señala a dónde apunta', async ({ page }) => {
  const mesa = await abrir(page, 'libre');
  await avanzar(page, mesa, 2);
  await pieza(mesa, 'registro-rsi').click();
  await expect(mesa.locator('.nota')).toContainText('la dirección del primer byte');
  await expect(pieza(mesa, 'memoria')).toHaveAttribute('data-vecina', '');
});

for (const ancho of [320, 390, 768, 1440]) {
  test(`a ${ancho} píxeles, ninguna casilla se sale del impreso`, async ({ page }) => {
    const mesa = await abrir(page, 'libre', ancho);
    await elegir(mesa, 'Desde la dirección', 'una del núcleo');
    await avanzar(page, mesa, PASOS);
    const fuera = await mesa.locator('.llamada__impreso').evaluate((impreso) => {
      const { left, right } = impreso.getBoundingClientRect();
      return [...impreso.querySelectorAll('.llamada__casilla > *')]
        .filter((una) => una.getBoundingClientRect().right > right || una.getBoundingClientRect().left < left)
        .map((una) => una.textContent);
    });
    expect(fuera).toEqual([]);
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

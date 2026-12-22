/** La tarjeta de red en Chrome: los paquetes van por su cinta y el tiempo se reparte en la regla. */
import AxeBuilder from '@axe-core/playwright';
import { expect, test } from '@playwright/test';
import type { Locator, Page } from '@playwright/test';
import { servirMuestra } from '../laboratorio/sitio.ts';
import type { Sitio } from '../laboratorio/sitio.ts';

test.describe.configure({ mode: 'default' });
let sitio: Sitio | null = null;
test.beforeAll(async () => {
  test.setTimeout(120_000);
  sitio = await servirMuestra('/src/ui/instrumentos/ins-sondeo-o-interrupcion/Vista.muestra.astro');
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
const PASOS = 7;
const ancho = async (cual: Locator): Promise<number> => (await cual.boundingBox())?.width ?? 0;

test('la ficha del procesador salta de los programas al núcleo', async ({ page }) => {
  const mesa = await abrir(page, 'libre');
  const ficha = pieza(mesa, 'procesador');
  await expect(ficha).toHaveAttribute('data-en', 'programas');
  const arriba = await ficha.boundingBox();
  await avanzar(page, mesa, 1);
  await expect(ficha).toHaveAttribute('data-en', 'nucleo');
  await expect.poll(async () => (await ficha.boundingBox())?.y ?? 0).toBeGreaterThan(arriba?.y ?? 0);
  await expect(pieza(mesa, 'aparato/avisos')).toContainText('¡aviso!');
});

test('al acabar la partida, los dos lados de la regla se tocan', async ({ page }) => {
  const mesa = await abrir(page, 'libre');
  await mesa.getByRole('slider').last().focus();
  await page.keyboard.press('End');
  await expect(pieza(mesa, 'procesador')).toContainText('se acabó el tiempo');
  const regla = mesa.locator('.avisos__regla > div');
  const trozos = regla.locator('> span');
  await expect
    .poll(async () => {
      let suma = 0;
      for (const trozo of await trozos.all()) suma += await ancho(trozo);
      return Math.abs(suma - (await ancho(regla)));
    })
    .toBeLessThan(3);
});

test('preguntando siempre, a los programas no les queda nada', async ({ page }) => {
  const mesa = await abrir(page, 'libre');
  await elegir(mesa, 'El núcleo se entera con', 'preguntar siempre');
  await avanzar(page, mesa, PASOS);
  await expect(pieza(mesa, 'programas')).toContainText('0 % del tiempo');
  await expect(pieza(mesa, 'aparato/avisos')).toContainText('apagada');
});

test('tocar la bandeja de la tarjeta cuenta cuánto lleva esperando el primero', async ({ page }) => {
  const mesa = await abrir(page, 'libre');
  await avanzar(page, mesa, 1);
  await pieza(mesa, 'aparato/cola').click();
  await expect(mesa.locator('.nota')).toContainText('Memoria de la tarjeta');
  await expect(pieza(mesa, 'nucleo')).toHaveAttribute('data-vecina', '');
});

for (const papel of [320, 390, 768, 1440]) {
  test(`a ${papel} píxeles, con los paquetes más seguidos, no se pisan los sobres ni se sale nada`, async ({
    page,
  }) => {
    const mesa = await abrir(page, 'libre', papel);
    await elegir(mesa, 'Llega un paquete cada', '0,75 µs');
    const sobres = await mesa.locator('.avisos__cable > svg').evaluateAll((todos) =>
      todos
        .map((uno) => uno.getBoundingClientRect())
        .map(({ left, right }) => ({ left, right }))
        .toSorted((uno, otro) => uno.left - otro.left),
    );
    expect(sobres.length).toBeGreaterThan(15);
    for (const [lugar, { right }] of sobres.entries()) {
      expect(sobres[lugar + 1]?.left ?? Infinity).toBeGreaterThanOrEqual(right - 0.5);
    }
    const hoja = await mesa.locator('.avisos').boundingBox();
    for (const parrafo of await mesa.locator('.avisos p, .avisos__procesador').all()) {
      const caja = await parrafo.boundingBox();
      expect((caja?.x ?? 0) + (caja?.width ?? 0)).toBeLessThanOrEqual(
        (hoja?.x ?? 0) + (hoja?.width ?? 0) + 1,
      );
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

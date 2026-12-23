/** El archivo entre el disco y dos procesos, en Chrome: los hilos de las tablas, las copias y el enchufe. */
import AxeBuilder from '@axe-core/playwright';
import { expect, test } from '@playwright/test';
import type { Locator, Page } from '@playwright/test';
import { servirMuestra } from '../laboratorio/sitio.ts';
import type { Sitio } from '../laboratorio/sitio.ts';

test.describe.configure({ mode: 'default' });
let sitio: Sitio | null = null;
test.beforeAll(async () => {
  test.setTimeout(120_000);
  sitio = await servirMuestra('/src/ui/instrumentos/ins-compartida-o-privada/Vista.muestra.astro');
});
test.afterAll(async () => {
  await sitio?.cerrar();
});

/** El ancho de la ventana y lo que mide la caja de una página del libro en ella. */
interface Medida {
  readonly ventana: number;
  readonly ancho: number;
  readonly alto: number;
}

const ESCENAS = ['dos-procesos', 'segunda-lectura', 'tres-valores'] as const;

const PORTATIL: Medida = { ventana: 1366, ancho: 486, alto: 561 };
const PAGINAS: readonly Medida[] = [
  { ventana: 320, ancho: 270, alto: 410 },
  { ventana: 390, ancho: 340, alto: 686 },
  { ventana: 768, ancho: 537, alto: 795 },
  PORTATIL,
  { ventana: 1920, ancho: 694, alto: 833 },
];

async function abrir(
  pagina: Page,
  escena: string,
  { ventana, ancho, alto }: Medida = PORTATIL,
): Promise<Locator> {
  await pagina.setViewportSize({ width: ventana, height: 900 });
  await pagina.goto(sitio?.url ?? '');
  await pagina.addStyleTag({
    content: `:root { --caja-alto: ${alto}px } main { inline-size: ${ancho}px !important; padding: 0 !important }`,
  });
  const suya = pagina.locator(`estratos-banco[data-escena="${escena}"]`);
  await suya.scrollIntoViewIfNeeded();
  await expect(suya).toHaveAttribute('data-viva', '', { timeout: 30_000 });
  const mirar = suya.getByRole('button', { name: 'Prefiero mirar sin apostar' });
  if ((await mirar.count()) > 0) await mirar.click();
  return suya;
}

const pieza = (donde: Locator, id: string): Locator => donde.locator(`[data-pieza="${id}"]`);
const estado = (donde: Locator): Locator => donde.getByRole('status');

async function avanzar(pagina: Page, donde: Locator, pasos = 1): Promise<void> {
  await donde.getByRole('slider').last().focus();
  for (let paso = 0; paso < pasos; paso += 1) await pagina.keyboard.press('ArrowRight');
}

test.use({ contextOptions: { reducedMotion: 'reduce' } });

const hilo = (donde: Locator, desde: string, hacia: string): Locator =>
  donde.locator(`[data-relacion="${desde} ${hacia}"]`);

test('en la privada, el hilo pasa de la caché a una copia; en la compartida, no', async ({ page }) => {
  const banco = await abrir(page, 'dos-procesos');
  await avanzar(page, banco, 16);
  await expect(hilo(banco, 'proceso-b/entrada-0', 'proceso-b/copia-0')).toHaveCount(1);
  await expect(hilo(banco, 'proceso-b/entrada-0', 'cache/pagina-0')).toHaveCount(0);
  await expect(hilo(banco, 'proceso-b/entrada-1', 'cache/pagina-1')).toHaveCount(1);
  await expect(hilo(banco, 'proceso-a/entrada-0', 'cache/pagina-0')).toHaveCount(1);
  await expect(pieza(banco, 'proceso-b/copia-0')).toContainText('B');
  await expect(pieza(banco, 'cache/pagina-0')).toContainText('A');
  await expect(pieza(banco, 'disco/pagina-0')).toContainText('a');
});

test('se quita la luz cuando se quiera, y solo queda el disco', async ({ page }) => {
  const banco = await abrir(page, 'tres-valores');
  await banco.getByRole('button', { name: 'Quitar la luz' }).click();
  await expect(estado(banco)).toContainText('Se va la luz');
  await expect(pieza(banco, 'cache')).toHaveAttribute('aria-label', /vacía$/u);
  await expect(pieza(banco, 'disco/pagina-0')).toContainText('a');
  await expect(banco.getByRole('button', { name: 'Quitar la luz' })).toHaveCount(0);
});

test('tocar una entrada de la tabla abre su nota y enciende la página a la que lleva', async ({ page }) => {
  const banco = await abrir(page, 'tres-valores');
  await pieza(banco, 'proceso-a/entrada-0').click();
  await expect(banco.locator('.nota')).toContainText('Entrada 0 de la tabla de A');
  await expect(pieza(banco, 'cache/pagina-0')).toHaveAttribute('data-vecina', '');
});

for (const medida of PAGINAS) {
  test(`a ${medida.ventana} píxeles cabe en su página, no cambia de alto y no se sale a lo ancho`, async ({
    page,
  }) => {
    for (const escena of ESCENAS) {
      const banco = await abrir(page, escena, medida);
      const alto = async (): Promise<number> => {
        const { width, scrollWidth, height } = await banco.locator('.archivo').evaluate((uno) => ({
          width: uno.clientWidth,
          scrollWidth: uno.scrollWidth,
          height: uno.getBoundingClientRect().height,
        }));
        expect(scrollWidth, escena).toBe(width);
        return height;
      };
      const alEmpezar = await alto();
      for (let vez = 0; vez < 4; vez += 1) {
        await avanzar(page, banco, 3);
        expect(await alto(), `${escena}, ${vez}`).toBeCloseTo(alEmpezar, 0);
      }
      const hoja = await banco.locator('.banco__hoja').evaluate((uno) => uno.getBoundingClientRect().height);
      expect(hoja, `la lámina de ${escena}`).toBeLessThanOrEqual(medida.alto);
    }
  });
}

for (const tema of ['light', 'dark'] as const) {
  test(`es accesible con el tema ${tema === 'light' ? 'claro' : 'oscuro'}`, async ({ page }) => {
    await page.emulateMedia({ colorScheme: tema });
    const banco = await abrir(page, ESCENAS[0]);
    await avanzar(page, banco, 5);
    const { violations } = await new AxeBuilder({ page }).include('main').analyze();
    expect(violations.map(({ id, nodes }) => [id, nodes.map(({ target }) => target)])).toEqual([]);
  });
}

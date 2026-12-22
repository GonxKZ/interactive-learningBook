/** El inodo y sus punteros en Chrome: el camino en abanico y el archivo entero, que se toca para pedir un byte. */
import AxeBuilder from '@axe-core/playwright';
import { expect, test } from '@playwright/test';
import type { Locator, Page } from '@playwright/test';
import { servirMuestra } from '../laboratorio/sitio.ts';
import type { Sitio } from '../laboratorio/sitio.ts';

test.describe.configure({ mode: 'default' });
let sitio: Sitio | null = null;
test.beforeAll(async () => {
  test.setTimeout(120_000);
  sitio = await servirMuestra('/src/ui/instrumentos/ins-inodo-y-sus-punteros/Vista.muestra.astro');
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

const ESCENAS = ['en-medio-de-un-gibibyte', 'un-byte-de-mas', 'cuatro-kibibytes-despues', 'libre'] as const;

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

async function avanzar(pagina: Page, donde: Locator, pasos = 1): Promise<void> {
  await donde.getByRole('slider').last().focus();
  for (let paso = 0; paso < pasos; paso += 1) await pagina.keyboard.press('ArrowRight');
}

test.use({ contextOptions: { reducedMotion: 'reduce' } });

const archivo = (donde: Locator): Locator =>
  donde.getByRole('slider', { name: 'Qué byte del archivo se pide' });

test('cada paso abre un bloque del camino hasta el de los datos', async ({ page }) => {
  const banco = await abrir(page, 'en-medio-de-un-gibibyte');
  await expect(banco.locator('.inodo__bloque')).toHaveCount(3);
  await expect(banco.locator('.inodo__bloque[data-leido]')).toHaveCount(0);
  await avanzar(page, banco, 3);
  await expect(banco.locator('.inodo__bloque[data-leido]')).toHaveCount(3);
  await expect(pieza(banco, 'trozo-122070')).toContainText('byte 1280 de 4096');
});

test('tocando el archivo se pide otro byte, y el camino cambia', async ({ page }) => {
  const banco = await abrir(page, 'en-medio-de-un-gibibyte');
  const caja = await archivo(banco).boundingBox();
  if (caja === null) throw new Error('no se ve');
  await page.mouse.click(caja.x + 1, caja.y + caja.height / 2);
  await expect(banco.locator('[data-se-sigue]')).toHaveCount(1);
  await expect(pieza(banco, 'trozo-122070')).toHaveCount(0);
  await archivo(banco).focus();
  await page.keyboard.press('Home');
  await expect(archivo(banco)).toHaveAttribute('aria-valuenow', '0');
  await expect(banco.locator('.inodo__bloque')).toHaveCount(1);
  await expect(pieza(banco, 'inodo/puntero-0')).toHaveAttribute('data-se-sigue', '');
});

test('tocar un bloque de punteros abre su nota', async ({ page }) => {
  const banco = await abrir(page, 'en-medio-de-un-gibibyte');
  await pieza(banco, 'doble').click();
  await expect(banco.locator('.nota')).toContainText('1024 punteros');
});

for (const medida of PAGINAS) {
  test(`a ${medida.ventana} píxeles cabe en su página, no cambia de alto y no se sale a lo ancho`, async ({
    page,
  }) => {
    for (const escena of ESCENAS) {
      const banco = await abrir(page, escena, medida);
      const alto = async (): Promise<number> => {
        const { width, scrollWidth, height } = await banco.locator('.inodo').evaluate((uno) => ({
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

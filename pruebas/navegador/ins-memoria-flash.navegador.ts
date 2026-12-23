/** El SSD en Chrome: las pistas que cambian, el lápiz y la goma, y lo que se pierde al borrar. */
import AxeBuilder from '@axe-core/playwright';
import { expect, test } from '@playwright/test';
import type { Locator, Page } from '@playwright/test';
import { servirMuestra } from '../laboratorio/sitio.ts';
import type { Sitio } from '../laboratorio/sitio.ts';

test.describe.configure({ mode: 'default' });
let sitio: Sitio | null = null;
test.beforeAll(async () => {
  test.setTimeout(120_000);
  sitio = await servirMuestra('/src/ui/instrumentos/ins-memoria-flash/Vista.muestra.astro');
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

const ESCENAS = ['en-su-sitio', 'por-registro', 'sin-sitio', 'con-aviso', 'desgaste'] as const;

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
/** Lo que oye quien usa un lector de pantalla. La solapa de la apuesta también es un `status`. */
const estado = (donde: Locator): Locator => donde.locator('.solo-lector[role="status"]');

async function avanzar(pagina: Page, donde: Locator, pasos = 1): Promise<void> {
  await donde.getByRole('slider').last().focus();
  for (let paso = 0; paso < pasos; paso += 1) await pagina.keyboard.press('ArrowRight');
}

test.use({ contextOptions: { reducedMotion: 'reduce' } });

test('al escribir, la página nueva va a otro sitio y la vieja se queda tachada', async ({ page }) => {
  const banco = await abrir(page, 'por-registro');
  const pista = banco.locator('[data-relacion^="mapa/pagina-0 "]');
  const antes = await pista.getAttribute('data-hacia');
  await avanzar(page, banco);
  await expect(pista).not.toHaveAttribute('data-hacia', antes ?? '');
  await expect(pieza(banco, antes ?? '')).toHaveAttribute('data-clase', 'vieja');
});

test('se elige una página en el mapa y se escribe con el lápiz', async ({ page }) => {
  const banco = await abrir(page, 'por-registro');
  await pieza(banco, 'mapa/pagina-5').click();
  await expect(banco.locator('.nota')).toBeVisible();
  await banco.getByRole('button', { name: 'Pedir que se escriba la página 5' }).click();
  await expect(estado(banco)).not.toBeEmpty();
  await expect(banco.locator('.flash__pedido').last()).toContainText('5');
});

test('al borrar un bloque entero, lo que sigue valiendo se guarda antes en la memoria', async ({ page }) => {
  const banco = await abrir(page, 'en-su-sitio');
  await avanzar(page, banco);
  await expect(pieza(banco, 'memoria')).toHaveAttribute('data-en-peligro', '');
});

test('tocar una página de la flash abre su nota', async ({ page }) => {
  const banco = await abrir(page, 'por-registro');
  await pieza(banco, 'pagina-3').click();
  await expect(banco.locator('.nota')).toContainText('3');
});

for (const medida of PAGINAS) {
  test(`a ${medida.ventana} píxeles cabe en su página, no cambia de alto y no se sale a lo ancho`, async ({
    page,
  }) => {
    for (const escena of ESCENAS) {
      const banco = await abrir(page, escena, medida);
      const alto = async (): Promise<number> => {
        const { width, scrollWidth, height } = await banco.locator('.flash').evaluate((uno) => ({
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

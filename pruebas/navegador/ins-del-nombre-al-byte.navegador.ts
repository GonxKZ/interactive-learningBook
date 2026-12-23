/** El disco de 64 bloques en Chrome: se abren tocándolos, y el camino se va escribiendo. */
import AxeBuilder from '@axe-core/playwright';
import { expect, test } from '@playwright/test';
import type { Locator, Page } from '@playwright/test';
import { servirMuestra } from '../laboratorio/sitio.ts';
import type { Sitio } from '../laboratorio/sitio.ts';

test.describe.configure({ mode: 'default' });
let sitio: Sitio | null = null;
test.beforeAll(async () => {
  test.setTimeout(120_000);
  sitio = await servirMuestra('/src/ui/instrumentos/ins-del-nombre-al-byte/Vista.muestra.astro');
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

const ESCENAS = [
  'a-mano',
  'cuantas-lecturas',
  'el-segundo-archivo',
  'un-enlace-duro',
  'un-enlace-simbolico',
  'no-esta',
] as const;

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

const CAMINO_BUENO = [0, 1, 4, 6, 4, 11, 4, 12];

test('tocando los bloques en orden se llega a la primera letra', async ({ page }) => {
  const banco = await abrir(page, 'a-mano');
  for (const [lugar, bloque] of CAMINO_BUENO.entries()) {
    await pieza(banco, `bloque-${bloque}`).click();
    await expect(banco.locator('.nombre__titulo b')).toHaveText(String(bloque));
    if (lugar === 3)
      await expect(pieza(banco, 'camino/1')).toHaveAttribute(
        'aria-label',
        'El nombre «apuntes» de la ruta: Inodo 12',
      );
  }
  await expect(pieza(banco, 'nucleo')).toContainText('Ha llegado a «h», en el byte');
  await expect(pieza(banco, 'camino/2/contenido')).toHaveAttribute('aria-label', /Bloque 12$/u);
  await expect(banco.locator('.nombre__letras')).toContainText('hola↵');
});

test('un bloque leído antes de tiempo enseña lo que tiene, y no sirve para seguir', async ({ page }) => {
  const banco = await abrir(page, 'a-mano');
  // Cerrado no dice qué es.
  await expect(pieza(banco, 'bloque-12')).toHaveAttribute('aria-label', 'Bloque 12: En el disco');
  await pieza(banco, 'bloque-12').click();
  await expect(estado(banco)).toContainText('es justo el que buscas, pero el núcleo todavía no lo sabe');
  await expect(banco.locator('.nombre__letras')).toContainText('hola');
  await expect(pieza(banco, 'nucleo')).toContainText('Necesita el superbloque');
});

test('lo que hay dentro de un bloque se toca, y dice a dónde lleva', async ({ page }) => {
  const banco = await abrir(page, 'a-mano');
  await pieza(banco, 'bloque-6').click();
  await pieza(banco, 'bloque-6/entrada-24').click();
  await expect(banco.locator('.nota')).toBeVisible();
  await expect(pieza(banco, 'bloque-4')).toHaveAttribute('data-vecina', '');
});

test('un bloque ya leído se puede volver a abrir sin ir al disco', async ({ page }) => {
  const banco = await abrir(page, 'a-mano');
  for (const bloque of [0, 1, 0]) await pieza(banco, `bloque-${bloque}`).click();
  await expect(estado(banco)).toContainText('ya está en la memoria');
  await expect(pieza(banco, 'nucleo')).toContainText('2 viajes al disco');
  await expect(pieza(banco, 'bloque-0/firma')).toContainText('0xEF53');
});

test('con el teclado se abre igual', async ({ page }) => {
  const banco = await abrir(page, 'a-mano');
  await pieza(banco, 'bloque-0').focus();
  await page.keyboard.press('Enter');
  await expect(pieza(banco, 'bloque-0')).toHaveAttribute('data-abierto', '');
});

test('un enlace simbólico alarga el camino', async ({ page }) => {
  const banco = await abrir(page, 'un-enlace-simbolico');
  await expect(banco.locator('.nombre__escalon')).toHaveCount(2);
  await avanzar(page, banco, 5);
  await expect(banco.locator('.nombre__escalon')).toHaveCount(5);
  await expect(pieza(banco, 'camino/1/contenido')).toHaveAttribute(
    'aria-label',
    /La ruta apuntes\/nota\.txt$/u,
  );
});

for (const medida of PAGINAS) {
  test(`a ${medida.ventana} píxeles cabe en su página, no cambia de alto y no se sale a lo ancho`, async ({
    page,
  }) => {
    for (const escena of ESCENAS) {
      const banco = await abrir(page, escena, medida);
      const alto = async (): Promise<number> => {
        const { width, scrollWidth, height } = await banco.locator('.nombre').evaluate((uno) => ({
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

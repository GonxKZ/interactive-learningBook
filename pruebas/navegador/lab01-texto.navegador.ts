/** El texto y sus bytes en Chrome: los sobres, quien los lee, lo que se toca y lo que cabe en cada página. */
import { expect, test } from '@playwright/test';
import type { Locator, Page } from '@playwright/test';
import { servirMuestra } from '../laboratorio/sitio.ts';
import type { Sitio } from '../laboratorio/sitio.ts';

test.describe.configure({ mode: 'default' });
let sitio: Sitio | null = null;
test.beforeAll(async () => {
  test.setTimeout(300_000);
  sitio = await servirMuestra('/src/ui/laboratorios/lab01/texto/Vista.muestra.astro');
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
const PORTATIL: Medida = { ventana: 1366, ancho: 486, alto: 561 };
const PAGINAS: readonly Medida[] = [
  { ventana: 320, ancho: 270, alto: 410 },
  { ventana: 390, ancho: 340, alto: 686 },
  PORTATIL,
  { ventana: 1920, ancho: 694, alto: 833 },
];

test.use({ contextOptions: { reducedMotion: 'reduce' } });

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
  await expect(suya).toHaveAttribute('data-viva', '', { timeout: 60_000 });
  const mirar = suya.getByRole('button', { name: 'Prefiero mirar sin apostar' });
  if ((await mirar.count()) > 0) await mirar.click();
  return suya;
}

const pieza = (donde: Locator, id: string): Locator => donde.locator(`[data-pieza="${id}"]`);

async function pulsar(pagina: Page, donde: Locator, tecla: string, veces = 1): Promise<void> {
  await donde.getByRole('slider').last().focus();
  for (let vez = 0; vez < veces; vez += 1) await pagina.keyboard.press(tecla);
}

test('la eñe ocupa dos bytes, y quien los lee como Latin-1 saca dos letras', async ({ page }) => {
  const banco = await abrir(page, 'una-enie');
  const [una, otra] = [banco.locator('.texto').first(), banco.locator('.texto').last()];
  const alEmpezar = await una.innerText();
  await pulsar(page, banco, 'End');
  await expect(pieza(una, 'medidas/bytes')).toContainText('4');
  await expect(pieza(una, 'medidas/letras')).toContainText('3');
  await expect(pieza(una, 'lector/trozo-2')).toHaveText('ñ');
  await expect(pieza(otra, 'lector/trozo-2')).toHaveText('Ã');
  await expect(pieza(otra, 'lector/trozo-3')).toHaveText('±');
  await pulsar(page, banco, 'Home');
  await expect.poll(async () => una.innerText()).toBe(alEmpezar);
});

test('tocar la solapa de un sobre abre su nota', async ({ page }) => {
  const banco = await abrir(page, 'una-enie');
  await pulsar(page, banco, 'End');
  await pieza(banco, 'bytes/byte-1/marca').first().click();
  await expect(banco.locator('.nota')).toBeVisible();
});

test('en la escena libre, al apagar un bit de una letra ya no se puede leer', async ({ page }) => {
  const banco = await abrir(page, 'libre');
  await pulsar(page, banco, 'End');
  await expect(pieza(banco, 'lector/trozo-1')).toHaveText('Ñ');
  // El primer byte es 1100 0011. Sin el segundo bit empieza por 10, y ninguna letra empieza así.
  await banco.getByRole('button', { name: /^Bit 6: 1/u }).click();
  await expect(pieza(banco, 'bytes/byte-0')).toContainText('83');
  await expect(pieza(banco, 'bytes/byte-0/marca')).toHaveText('10');
});

for (const medida of PAGINAS) {
  test(`a ${medida.ventana} píxeles cabe en su página, no cambia de alto y no se sale a lo ancho`, async ({
    page,
  }) => {
    for (const escena of ['una-enie', 'guardado-dos-veces', 'cuanto-mide-esto', 'libre']) {
      const banco = await abrir(page, escena, medida);
      const altos = async (): Promise<readonly number[]> =>
        banco.locator('.texto').evaluateAll((todos) =>
          todos.map((uno) => {
            if (uno.scrollWidth > uno.clientWidth) throw new Error('se sale a lo ancho');
            return Math.round(uno.getBoundingClientRect().height);
          }),
        );
      const alEmpezar = await altos();
      await pulsar(page, banco, 'ArrowRight', 3);
      expect(await altos(), escena).toEqual(alEmpezar);
      await pulsar(page, banco, 'End');
      expect(await altos(), escena).toEqual(alEmpezar);
      expect(Math.max(...alEmpezar), escena).toBeLessThan(medida.alto);
    }
  });
}

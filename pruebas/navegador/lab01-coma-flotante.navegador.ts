/** La coma flotante en Chrome: las tiras de bits, la regla, lo que se toca y lo que cabe en cada página. */
import { expect, test } from '@playwright/test';
import type { Locator, Page } from '@playwright/test';
import { servirMuestra } from '../laboratorio/sitio.ts';
import type { Sitio } from '../laboratorio/sitio.ts';

test.describe.configure({ mode: 'default' });
let sitio: Sitio | null = null;
test.beforeAll(async () => {
  test.setTimeout(300_000);
  sitio = await servirMuestra('/src/ui/laboratorios/lab01/coma-flotante/Vista.muestra.astro');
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

test('0,1 + 0,2 no es 0,3 en double y sí en float', async ({ page }) => {
  const banco = await abrir(page, 'un-decimo');
  const [doble, sencillo] = [banco.locator('.flotante').first(), banco.locator('.flotante').last()];
  const alEmpezar = await doble.innerText();
  await pulsar(page, banco, 'End');
  await expect(pieza(doble, 'programa/linea-2')).toContainText('no');
  await expect(pieza(sencillo, 'programa/linea-2')).toContainText('sí');
  await pulsar(page, banco, 'Home');
  await expect.poll(async () => doble.innerText()).toBe(alEmpezar);
});

test('el alfiler se clava en una de las dos marcas y nunca entre ellas', async ({ page }) => {
  const banco = await abrir(page, 'el-hueco');
  await pulsar(page, banco, 'End');
  for (const cual of [0, 1]) {
    const regla = banco.locator('.flotante__regla').nth(cual);
    const donde = async (que: string): Promise<number> =>
      regla.locator(que).evaluateAll((todos) =>
        todos
          .map((uno) => uno.getBoundingClientRect())
          .map(({ left, width }) => left + width / 2)
          .reduce((suma, uno) => suma + uno, 0),
      );
    const alfiler = await donde('.flotante__elegido > i');
    const marcas = await regla
      .locator('.flotante__marca')
      .evaluateAll((todos) => todos.map((uno) => uno.getBoundingClientRect().left));
    expect(Math.min(...marcas.map((marca) => Math.abs(marca - alfiler)))).toBeLessThan(3);
    // 16 777 217 cae justo en medio de las dos.
    const plomada = await donde('.flotante__plomada');
    expect(Math.abs(plomada - marcas.reduce((suma, una) => suma + una, 0) / 2)).toBeLessThan(3);
  }
});

test('tocar el resultado exacto abre su nota', async ({ page }) => {
  const banco = await abrir(page, 'el-hueco');
  await pulsar(page, banco, 'End');
  await pieza(banco, 'regla/exacto').first().click();
  await expect(banco.locator('.nota')).toBeVisible();
});

test('en la escena libre, un toque le da la vuelta al signo de un dato', async ({ page }) => {
  const banco = await abrir(page, 'libre');
  await expect(pieza(banco, 'var-a')).toContainText('0,7');
  await pieza(banco, 'var-a/signo').click();
  await expect(pieza(banco, 'var-a')).toContainText('−0,7');
});

for (const medida of PAGINAS) {
  test(`a ${medida.ventana} píxeles cabe en su página, no cambia de alto y no se sale a lo ancho`, async ({
    page,
  }) => {
    for (const escena of ['un-decimo', 'cerca-del-cero', 'sin-resultado', 'libre']) {
      const banco = await abrir(page, escena, medida);
      const altos = async (): Promise<readonly number[]> =>
        banco.locator('.flotante').evaluateAll((todos) =>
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

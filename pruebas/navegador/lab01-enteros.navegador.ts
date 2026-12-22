/** La cuenta con enteros en Chrome: las columnas, la rueda, lo que se toca y lo que cabe en cada página. */
import { expect, test } from '@playwright/test';
import type { Locator, Page } from '@playwright/test';
import { servirMuestra } from '../laboratorio/sitio.ts';
import type { Sitio } from '../laboratorio/sitio.ts';

test.describe.configure({ mode: 'default' });
let sitio: Sitio | null = null;
test.beforeAll(async () => {
  test.setTimeout(300_000);
  sitio = await servirMuestra('/src/ui/laboratorios/lab01/enteros/Vista.muestra.astro');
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

test('127 + 1 levanta OF y 255 + 1 levanta CF, y al volver atrás todo queda como estaba', async ({
  page,
}) => {
  const banco = await abrir(page, 'uno-mas-que-el-maximo');
  const [una, otra] = [banco.locator('.enteros').first(), banco.locator('.enteros').last()];
  const alEmpezar = await una.innerText();
  await pulsar(page, banco, 'End');
  await expect(pieza(una, 'banderas/of')).toContainText('1');
  await expect(pieza(una, 'banderas/cf')).toContainText('0');
  await expect(pieza(una, 'rueda/aguja')).toContainText('0x80');
  await expect(pieza(otra, 'banderas/of')).toContainText('0');
  await expect(pieza(otra, 'banderas/cf')).toContainText('1');
  await pulsar(page, banco, 'Home');
  await expect.poll(async () => una.innerText()).toBe(alEmpezar);
});

test('tocar un corte de la rueda abre su nota y enciende el hilo que va a su bandera', async ({ page }) => {
  const banco = await abrir(page, 'libre');
  await pieza(banco, 'rueda/costura-con-signo').click();
  await expect(banco.locator('.nota')).toBeVisible();
  await expect(banco.locator('[data-relacion="rueda/costura-con-signo banderas/of"]')).toHaveAttribute(
    'data-encendida',
    '',
  );
  await expect(pieza(banco, 'banderas/of')).toHaveAttribute('data-vecina', '');
});

test('en la escena libre, un toque le da la vuelta a un bit y cambia la cuenta', async ({ page }) => {
  const banco = await abrir(page, 'libre');
  const bit = pieza(banco, 'operando-a/bit-1');
  // A vale 5, y al encender el bit que vale 2, 7.
  await expect(bit).toContainText('0');
  await bit.click();
  await expect(bit).toContainText('1');
  await expect(pieza(banco, 'lenguaje')).toContainText('(signed char)7');
});

test('con 32 bits, la cinta se corre sola hasta el byte en el que va la cuenta', async ({ page }) => {
  const banco = await abrir(page, 'menos-uno-frente-a-cero');
  const ventana = banco.locator('.enteros__ventana').first();
  const seVe = async (id: string): Promise<boolean> => {
    const [caja, suya] = [await ventana.boundingBox(), await pieza(ventana, id).boundingBox()];
    if (caja === null || suya === null) return false;
    return suya.x >= caja.x - 1 && suya.x + suya.width <= caja.x + caja.width + 1;
  };
  expect(await seVe('resultado/bit-0')).toBe(true);
  expect(await seVe('resultado/bit-31')).toBe(false);
  await pulsar(page, banco, 'End');
  await expect.poll(async () => seVe('resultado/bit-31')).toBe(true);
});

for (const medida of PAGINAS) {
  test(`a ${medida.ventana} píxeles cabe en su página, no cambia de alto y no se sale a lo ancho`, async ({
    page,
  }) => {
    for (const escena of ['al-ensanchar', 'multiplicar-sin-sitio', 'menos-el-minimo', 'libre']) {
      const banco = await abrir(page, escena, medida);
      const altos = async (): Promise<readonly number[]> =>
        banco.locator('.enteros').evaluateAll((todos) =>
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

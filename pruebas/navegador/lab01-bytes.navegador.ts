/** La tira de memoria en Chrome: los hilos, las fichas, lo que se toca y lo que cabe en cada página. */
import { expect, test } from '@playwright/test';
import type { Locator, Page } from '@playwright/test';
import { servirMuestra } from '../laboratorio/sitio.ts';
import type { Sitio } from '../laboratorio/sitio.ts';

test.describe.configure({ mode: 'default' });
let sitio: Sitio | null = null;
test.beforeAll(async () => {
  test.setTimeout(300_000);
  sitio = await servirMuestra('/src/ui/laboratorios/lab01/bytes/Vista.muestra.astro');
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

/** De dónde sale y a dónde llega un hilo, en píxeles y contando desde la izquierda. */
const puntas = async (donde: Locator, desde: string, hacia: string): Promise<readonly [number, number]> => {
  const [ficha, casilla] = [await pieza(donde, desde).boundingBox(), await pieza(donde, hacia).boundingBox()];
  if (ficha === null || casilla === null) throw new Error('no se ve');
  return [ficha.x + ficha.width / 2, casilla.x + casilla.width / 2];
};

test('en la big-endian los bytes caen rectos, y en la little-endian se cruzan', async ({ page }) => {
  const banco = await abrir(page, 'el-menos-importante-primero');
  const [little, big] = [banco.locator('.bytes').first(), banco.locator('.bytes').last()];
  const alEmpezar = await little.innerText();
  await pulsar(page, banco, 'End');
  await expect(pieza(little, 'memoria/byte-0')).toContainText('67');
  await expect(pieza(big, 'memoria/byte-0')).toContainText('01');
  for (const casilla of [0, 1, 2, 3]) {
    const [sale, llega] = await puntas(big, `var-x/byte-${3 - casilla}`, `memoria/byte-${casilla}`);
    expect(Math.abs(sale - llega)).toBeLessThan(2);
  }
  const [sale, llega] = await puntas(little, 'var-x/byte-0', 'memoria/byte-0');
  expect(sale - llega).toBeGreaterThan(50);
  await pulsar(page, banco, 'Home');
  await expect.poll(async () => little.innerText()).toBe(alEmpezar);
});

test('tocar una ficha abre su nota y enciende el hilo que va a su casilla', async ({ page }) => {
  const banco = await abrir(page, 'el-menos-importante-primero');
  await pulsar(page, banco, 'End');
  const little = banco.locator('.bytes').first();
  await pieza(little, 'var-x/byte-0').click();
  await expect(banco.locator('.nota')).toBeVisible();
  await expect(little.locator('[data-relacion="var-x/byte-0 memoria/byte-0"]')).toHaveAttribute(
    'data-encendida',
    '',
  );
  await expect(pieza(little, 'memoria/byte-0')).toHaveAttribute('data-vecina', '');
});

test('en la escena libre, un toque cambia un bit de la tira y con él, todas las lecturas', async ({
  page,
}) => {
  const banco = await abrir(page, 'libre');
  await pulsar(page, banco, 'End');
  // Un 1 en `float` es 0x3f800000: en la little-endian, el primer byte es 0.
  await expect(pieza(banco, 'lecturas/uint8-t')).toContainText('0');
  await pieza(banco, 'memoria/byte-0/bit-0').click();
  await expect(pieza(banco, 'memoria/byte-0')).toContainText('01');
  await expect(pieza(banco, 'lecturas/uint8-t')).toContainText('1');
});

for (const medida of PAGINAS) {
  test(`a ${medida.ventana} píxeles cabe en su página, no cambia de alto y no se sale a lo ancho`, async ({
    page,
  }) => {
    for (const escena of [
      'el-paquete-que-llego-al-reves',
      'sin-mirar-la-maquina',
      'una-direccion-impar',
      'libre',
    ]) {
      const banco = await abrir(page, escena, medida);
      const altos = async (): Promise<readonly number[]> =>
        banco.locator('.bytes').evaluateAll((todos) =>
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

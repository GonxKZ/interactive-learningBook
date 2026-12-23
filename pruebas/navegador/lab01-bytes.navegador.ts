/** La tira de memoria en Chrome: los hilos, las fichas, lo que se toca y lo que cabe en cada página. */
import { expect, test } from '@playwright/test';
import type { Locator } from '@playwright/test';
import { abrirLamina, mideSiempreLoMismo, PAGINAS, pieza, pulsar } from '../laboratorio/lamina.ts';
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

test.use({ contextOptions: { reducedMotion: 'reduce' } });

/** De dónde sale y a dónde llega un hilo, en píxeles y contando desde la izquierda. */
const puntas = async (donde: Locator, desde: string, hacia: string): Promise<readonly [number, number]> => {
  const [ficha, casilla] = [await pieza(donde, desde).boundingBox(), await pieza(donde, hacia).boundingBox()];
  if (ficha === null || casilla === null) throw new Error('no se ve');
  return [ficha.x + ficha.width / 2, casilla.x + casilla.width / 2];
};

test('en la big-endian los bytes caen rectos, y en la little-endian se cruzan', async ({ page }) => {
  const banco = await abrirLamina(page, sitio?.url ?? '', 'el-menos-importante-primero');
  const [little, big] = [banco.locator('.bytes').first(), banco.locator('.bytes').last()];
  const alEmpezar = await little.innerText();
  await pulsar(banco, 'End');
  await expect(pieza(little, 'memoria/byte-0')).toContainText('67');
  await expect(pieza(big, 'memoria/byte-0')).toContainText('01');
  for (const casilla of [0, 1, 2, 3]) {
    const [sale, llega] = await puntas(big, `var-x/byte-${3 - casilla}`, `memoria/byte-${casilla}`);
    expect(Math.abs(sale - llega)).toBeLessThan(2);
  }
  const [sale, llega] = await puntas(little, 'var-x/byte-0', 'memoria/byte-0');
  expect(sale - llega).toBeGreaterThan(50);
  await pulsar(banco, 'Home');
  await expect.poll(async () => little.innerText()).toBe(alEmpezar);
});

test('tocar una ficha abre su nota y enciende el hilo que va a su casilla', async ({ page }) => {
  const banco = await abrirLamina(page, sitio?.url ?? '', 'el-menos-importante-primero');
  await pulsar(banco, 'End');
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
  const banco = await abrirLamina(page, sitio?.url ?? '', 'libre');
  await pulsar(banco, 'End');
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
      const banco = await abrirLamina(page, sitio?.url ?? '', escena, medida);
      await mideSiempreLoMismo(banco, '.bytes', medida.alto);
    }
  });
}

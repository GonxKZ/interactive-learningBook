/** La cuenta con enteros en Chrome: las columnas, la rueda, lo que se toca y lo que cabe en cada página. */
import { expect, test } from '@playwright/test';
import { abrirLamina, mideSiempreLoMismo, PAGINAS, pieza, pulsar } from '../laboratorio/lamina.ts';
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

test.use({ contextOptions: { reducedMotion: 'reduce' } });

test('127 + 1 levanta OF y 255 + 1 levanta CF, y al volver atrás todo queda como estaba', async ({
  page,
}) => {
  const banco = await abrirLamina(page, sitio?.url ?? '', 'uno-mas-que-el-maximo');
  const [una, otra] = [banco.locator('.enteros').first(), banco.locator('.enteros').last()];
  const alEmpezar = await una.innerText();
  await pulsar(banco, 'End');
  await expect(pieza(una, 'banderas/of')).toContainText('1');
  await expect(pieza(una, 'banderas/cf')).toContainText('0');
  await expect(pieza(una, 'rueda/aguja')).toContainText('0x80');
  await expect(pieza(otra, 'banderas/of')).toContainText('0');
  await expect(pieza(otra, 'banderas/cf')).toContainText('1');
  await pulsar(banco, 'Home');
  await expect.poll(async () => una.innerText()).toBe(alEmpezar);
});

test('tocar un corte de la rueda abre su nota y enciende el hilo que va a su bandera', async ({ page }) => {
  const banco = await abrirLamina(page, sitio?.url ?? '', 'libre');
  await pieza(banco, 'rueda/costura-con-signo').click();
  await expect(banco.locator('.nota')).toBeVisible();
  await expect(banco.locator('[data-relacion="rueda/costura-con-signo banderas/of"]')).toHaveAttribute(
    'data-encendida',
    '',
  );
  await expect(pieza(banco, 'banderas/of')).toHaveAttribute('data-vecina', '');
});

test('en la escena libre, un toque le da la vuelta a un bit y cambia la cuenta', async ({ page }) => {
  const banco = await abrirLamina(page, sitio?.url ?? '', 'libre');
  const bit = pieza(banco, 'operando-a/bit-1');
  // A vale 5, y al encender el bit que vale 2, 7.
  await expect(bit).toContainText('0');
  await bit.click();
  await expect(bit).toContainText('1');
  await expect(pieza(banco, 'lenguaje')).toContainText('(signed char)7');
});

test('con 32 bits, la cinta se corre sola hasta el byte en el que va la cuenta', async ({ page }) => {
  const banco = await abrirLamina(page, sitio?.url ?? '', 'menos-uno-frente-a-cero');
  const ventana = banco.locator('.enteros__ventana').first();
  const seVe = async (id: string): Promise<boolean> => {
    const [caja, suya] = [await ventana.boundingBox(), await pieza(ventana, id).boundingBox()];
    if (caja === null || suya === null) return false;
    return suya.x >= caja.x - 1 && suya.x + suya.width <= caja.x + caja.width + 1;
  };
  expect(await seVe('resultado/bit-0')).toBe(true);
  expect(await seVe('resultado/bit-31')).toBe(false);
  await pulsar(banco, 'End');
  await expect.poll(async () => seVe('resultado/bit-31')).toBe(true);
});

for (const medida of PAGINAS) {
  test(`a ${medida.ventana} píxeles cabe en su página, no cambia de alto y no se sale a lo ancho`, async ({
    page,
  }) => {
    for (const escena of ['al-ensanchar', 'multiplicar-sin-sitio', 'menos-el-minimo', 'libre']) {
      const banco = await abrirLamina(page, sitio?.url ?? '', escena, medida);
      await mideSiempreLoMismo(banco, '.enteros', medida.alto);
    }
  });
}

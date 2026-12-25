/**
 * Lo que se puede cambiar tocando los tres dibujos de las cuentas: las cifras de las fichas de dominó, las esquinas del
 * cubo y las cifras hexadecimales. Que cada uno enseñe lo que dice su motor ya lo mira `vistas.navegador.ts`.
 */
import { expect, test } from '@playwright/test';
import type { Locator } from '@playwright/test';
import { servirMesas } from '../laboratorio/sitio.ts';
import type { Sitio } from '../laboratorio/sitio.ts';
import { abrirEscena, avanzar, loDicho, pieza } from '../laboratorio/vista-viva.ts';

test.describe.configure({ mode: 'default', timeout: 120_000 });
let sitio: Sitio | null = null;
test.beforeAll(async () => {
  test.setTimeout(240_000);
  sitio = await servirMesas();
});
test.afterAll(async () => {
  await sitio?.cerrar();
});

const abrir = (page: Parameters<typeof abrirEscena>[0], mesa: string, escena: string, ancho?: number) =>
  abrirEscena(page, `${sitio?.url ?? ''}mesa/${mesa}`, escena, ancho);
const nota = (mesa: Locator): Locator => mesa.locator('.nota');

test('tocar media ficha cambia su cifra, y el reloj vuelve a cero sin que se abra ninguna nota', async ({
  page,
}) => {
  const mesa = await abrir(page, 'ins-carrera-del-acarreo', 'peor-caso');
  await avanzar(mesa, 0, 5);
  const primera = pieza(mesa, 'cifra-0');
  await expect(primera).toHaveAttribute('data-clase', 'sola');
  await primera.locator('[data-numero="b"]').click();
  await expect(primera).toHaveAttribute('data-clase', 'empujada');
  await expect(pieza(mesa, 'sumador').locator('[data-valor]')).toHaveText('0');
  await expect(loDicho(mesa)).toContainText('En la salida sigue la suma de antes');
  await expect(nota(mesa)).toHaveCount(0);

  // Con el teclado, la letra del número. Y la nota sale al tocar lo que se lee.
  await primera.press('a');
  await expect(primera).toHaveAttribute('data-clase', 'aguanta');
  await primera.locator('[data-valor]').click();
  await expect(nota(mesa)).toContainText('Cifra 0');
});

test('una ficha con dos ceros a mitad de la fila para el empujón', async ({ page }) => {
  const mesa = await abrir(page, 'ins-carrera-del-acarreo', 'peor-caso', 390);
  await pieza(mesa, 'cifra-8').locator('[data-numero="a"]').click();
  await expect(pieza(mesa, 'cifra-8')).toHaveAttribute('data-clase', 'aguanta');
  await mesa.getByRole('slider', { name: 'La tira del tiempo' }).press('End');
  await expect(mesa.locator('.carrera-regla')).toHaveAttribute('data-quieto', '');
  // Caen las ocho de su derecha, y las demás ni se enteran.
  await expect(mesa.locator('.carrera-columna[data-pasa]')).toHaveCount(8);
});

test('tocar una esquina del cubo cambia lo que da su fila, y sale otro circuito', async ({ page }) => {
  const mesa = await abrir(page, 'ins-tabla-a-circuito', 'el-acarreo');
  await avanzar(mesa, 0, 6);
  await expect(pieza(mesa, 'circuito')).toContainText('6 puertas');

  const esquina = pieza(mesa, 'tabla/fila-0');
  await esquina.click();
  await expect(esquina).toHaveAttribute('data-uno', '');
  await expect(mesa.locator('.tablas-fila').first()).toHaveText('0001');
  await expect(pieza(mesa, 'circuito')).toHaveCount(0);
  await expect(nota(mesa)).toHaveCount(0);
  // El 1 nuevo está solo: ninguna arista lo une con otro, y hay que mirar las tres entradas.
  await avanzar(mesa, 7, 13);
  await expect(pieza(mesa, 'producto-000')).toBeVisible();
  await expect(pieza(mesa, 'circuito')).toBeVisible();
});

test('al cambiar una cifra hexadecimal se mueven sus cuatro bits y ninguno más', async ({ page }) => {
  const mesa = await abrir(page, 'ins-cambio-de-base', 'de-cuatro-en-cuatro', 390);
  const bits = () => mesa.locator('.base-bit').allTextContents();
  const antes = await bits();
  // La f pasa a ser un 0, y los cuatro de la derecha cambian a la vez.
  await pieza(mesa, 'hexadecimal/cifra-0').click();
  await expect(pieza(mesa, 'hexadecimal')).toHaveText('0x0003bd50');
  expect((await bits()).flatMap((bit, lugar) => (bit === antes[lugar] ? [] : [lugar]))).toEqual([
    28, 29, 30, 31,
  ]);
  await pieza(mesa, 'patron/bit-31').click();
  await expect(pieza(mesa, 'hexadecimal')).toHaveText('0x8003bd50');
  await expect(nota(mesa)).toHaveCount(0);
});

test('la huella se puede escribir, y si no es un número hexadecimal lo dice', async ({ page }) => {
  const mesa = await abrir(page, 'ins-cambio-de-base', 'de-cuatro-en-cuatro');
  const escribir = async (numero: string): Promise<void> => {
    await mesa.getByRole('textbox', { name: 'El número, en hexadecimal' }).fill(numero);
    await mesa.getByRole('button', { name: 'Empezar con esto' }).click();
  };
  await escribir('4d');
  await expect(pieza(mesa, 'hexadecimal')).toHaveText('0x0000004d');
  await escribir('4g');
  await expect(mesa.getByRole('alert')).toHaveText(
    'Solo valen las cifras del 0 al 9 y las letras de la «a» a la «f».',
  );
  await escribir('123456789');
  await expect(mesa.getByRole('alert')).toHaveText('Con 32 bits caben 8 cifras.');
  await expect(pieza(mesa, 'hexadecimal')).toHaveText('0x0000004d');
});

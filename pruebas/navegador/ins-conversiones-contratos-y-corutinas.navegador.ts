/**
 * Lo que se puede cambiar tocando los tres dibujos: declarar una variable con otro tipo, pedir otra cantidad o cambiar el
 * manejador, y hacer que llegue un dato que una corutina espera. Que cada uno enseñe lo que dice su motor ya lo mira
 * `vistas.navegador.ts`.
 */
import { expect, test } from '@playwright/test';
import type { Locator, Page } from '@playwright/test';
import { servirMesas } from '../laboratorio/sitio.ts';
import type { Sitio } from '../laboratorio/sitio.ts';
import { abreSuNota, abrirEscena, avanzar, loDicho, pieza } from '../laboratorio/vista-viva.ts';

test.describe.configure({ mode: 'default', timeout: 120_000 });
let sitio: Sitio | null = null;
test.beforeAll(async () => {
  test.setTimeout(240_000);
  sitio = await servirMesas();
});
test.afterAll(async () => {
  await sitio?.cerrar();
});

const abrir = (page: Page, mesa: string, escena: string, ancho?: number) =>
  abrirEscena(page, `${sitio?.url ?? ''}mesa/${mesa}`, escena, ancho);
const nota = (mesa: Locator): Locator => mesa.locator('.nota');
const elegir = (mesa: Locator, que: string | RegExp): Promise<void> =>
  mesa.getByRole('button', { name: que }).click();

test('tocar un hueco del tablero declara la variable con ese tipo, y el −1 vuelve a ser menor', async ({
  page,
}) => {
  const mesa = await abrir(page, 'ins-conversiones-aritmeticas', 'menos-uno');
  await avanzar(mesa, 0, 4);
  await expect(pieza(mesa, 'a')).toContainText('4\u202F294\u202F967\u202F295');
  await expect(pieza(mesa, 'resultado')).toContainText('falso');

  await pieza(mesa, 'tipos/int/b').click();
  await expect(pieza(mesa, 'tipos/int').locator('[data-nombre="b"]')).toBeVisible();
  await expect(pieza(mesa, 'resultado')).toContainText('sin calcular');
  await expect(nota(mesa)).toHaveCount(0);
  await mesa.getByRole('slider', { name: 'La tira del tiempo' }).press('End');
  await expect(pieza(mesa, 'comun')).toContainText('int');
  await expect(pieza(mesa, 'resultado')).toContainText('verdadero');
});

test('en un teléfono, tocar un tipo abre su nota y no declara nada', async ({ page }) => {
  const mesa = await abrir(page, 'ins-conversiones-aritmeticas', 'menos-uno', 320);
  await abreSuNota(mesa, pieza(mesa, 'comun'), 'Tipo común');
  await expect(pieza(mesa, 'a')).toContainText('int');
});

test('el manejador se cambia tocándolo, y las cuatro llamadas vuelven a empezar', async ({ page }) => {
  const mesa = await abrir(page, 'ins-semanticas-de-evaluacion', 'pide-de-mas');
  await avanzar(mesa, 0, 4);
  await expect(pieza(mesa, 'enforce/salida')).toHaveText('no se cumple: gasto <= saldo');
  await pieza(mesa, 'manejador').click();
  await expect(pieza(mesa, 'manejador')).toContainText('lanza');
  await expect(pieza(mesa, 'enforce/salida')).toHaveText('no ha escrito nada');
  await expect(nota(mesa)).toHaveCount(0);
  await avanzar(mesa, 5, 9);
  // Quien lanza no vuelve, y el programa sigue también con `enforce`.
  await expect(pieza(mesa, 'enforce/salida')).toContainText('el programa sigue');
  await expect(mesa.locator('.calle-tope')).toHaveCount(1);
});

test('se pide otra cantidad escribiéndola, y lo que no es un número entero no cambia nada', async ({
  page,
}) => {
  const mesa = await abrir(page, 'ins-semanticas-de-evaluacion', 'pide-de-mas', 390);
  const campo = mesa.getByRole('textbox', { name: 'Cuánto se pide' });
  await campo.fill('-50');
  await campo.press('Enter');
  // Con un gasto negativo la condición se cumple, y el saldo sube.
  await expect(pieza(mesa, 'condicion')).toContainText('cierta');
  await avanzar(mesa, 1, 4);
  await expect(pieza(mesa, 'quick-enforce/salida')).toContainText('quedan 150');

  await campo.fill('todo');
  await campo.press('Enter');
  expect(await campo.evaluate((uno) => uno instanceof HTMLInputElement && uno.validity.customError)).toBe(
    true,
  );
  await expect(pieza(mesa, 'llamada')).toHaveText('descontar(100, -50)');
});

test('un dato que ya está cuando se pide se ahorra una parada y un `resume`', async ({ page }) => {
  const mesa = await abrir(page, 'ins-estados-de-una-corutina', 'dos-datos');
  await pieza(mesa, 'dato-1').click();
  await expect(pieza(mesa, 'dato-1')).toHaveAttribute('data-esta', '');
  await expect(nota(mesa)).toHaveCount(0);
  await mesa.getByRole('slider', { name: 'La tira del tiempo' }).press('End');
  await expect(pieza(mesa, 'sitio-1/ready')).toHaveText('true');
  await expect(pieza(mesa, 'corutina')).toContainText('3 paradas');
  await expect(pieza(mesa, 'main')).toContainText('2 resume');
});

test('si llega entre una pregunta y otra, sin mirar otra vez se queda dormida', async ({ page }) => {
  const mesa = await abrir(page, 'ins-estados-de-una-corutina', 'dos-datos', 390);
  await avanzar(mesa, 0, 4);
  await expect(pieza(mesa, 'sitio-1/ready')).toHaveText('false');
  await pieza(mesa, 'dato-1').click();
  await avanzar(mesa, 5, 6);
  await expect(pieza(mesa, 'sitio-1/suspend')).toHaveText('void');
  await expect(loDicho(mesa)).toContainText('nadie la va a hacer seguir');

  await mesa.getByRole('radio', { name: 'Un bool' }).check();
  await avanzar(mesa, 0, 4);
  await pieza(mesa, 'dato-1').click();
  await avanzar(mesa, 5, 6);
  await expect(pieza(mesa, 'sitio-1/suspend')).toHaveText('false');
  await expect(pieza(mesa, 'corutina')).toContainText('1 parada');
});

test('un `resume` después de acabar mata el programa', async ({ page }) => {
  const mesa = await abrir(page, 'ins-estados-de-una-corutina', 'dos-numeros');
  await avanzar(mesa, 0, 8);
  await elegir(mesa, /llama a resume/u);
  await expect(mesa.locator('.corutina-bola')).toHaveAttribute('data-fin', 'rota');
  await expect(loDicho(mesa)).toContainText('el programa muere');
});

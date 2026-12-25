/** El visor de bytes en Chrome: se cambia de lectura, se escribe, y una palabra se rompe y se arregla. */
import { expect, test } from '@playwright/test';
import type { Locator, Page } from '@playwright/test';
import { calentar } from '../laboratorio/calentar.ts';
import { servirMuestra } from '../laboratorio/sitio.ts';
import type { Sitio } from '../laboratorio/sitio.ts';

test.describe.configure({ mode: 'default' });
let sitio: Sitio | null = null;
test.beforeAll(async ({ browser }) => {
  test.setTimeout(240_000);
  sitio = await servirMuestra('/src/ui/instrumentos/ins-visor-de-bytes/Vista.muestra.astro');
  await calentar(browser, sitio.url);
});
test.afterAll(async () => {
  await sitio?.cerrar();
});

const pieza = (donde: Locator, id: string): Locator => donde.locator(`[data-pieza="${id}"]`);
const valor = (donde: Locator, id: string): Locator => pieza(donde, id).locator('[data-valor]').first();

async function abrir(pagina: Page, escena: string, ancho = 1100, alto = 900): Promise<Locator> {
  await pagina.emulateMedia({ reducedMotion: 'reduce' });
  await pagina.setViewportSize({ width: ancho, height: alto });
  await pagina.goto(sitio?.url ?? '');
  const mesa = pagina.locator(`estratos-banco[data-escena="${escena}"]`);
  await mesa.scrollIntoViewIfNeeded();
  await expect(mesa).toHaveAttribute('data-viva', '', { timeout: 30_000 });
  return mesa;
}

const campo = (mesa: Locator): Locator => mesa.locator('.visor-escribe').getByRole('textbox');
const boton = (mesa: Locator, nombre: string | RegExp): Locator =>
  // «guárdalo» sale también en lo que hace «Rómpelo».
  mesa.locator('.visor-mandos').getByRole('button', { name: nombre, exact: typeof nombre === 'string' });
const losBytes = (mesa: Locator, cuantos: number): Promise<string> =>
  mesa
    .locator('.visor-byte > [data-valor]')
    .allTextContents()
    .then((todos) => todos.slice(0, cuantos).join(' '));
/** Lo que hay encima de los bytes que usa la lectura. */
const encima = (mesa: Locator): Promise<string[]> =>
  mesa.locator('.visor-byte:is([data-clase="letra"], [data-clase="peso"]) > i').allTextContents();

test('al tocar una lectura, el marco se pone como ella; al tocarla otra vez, se abre su nota', async ({
  page,
}) => {
  const mesa = await abrir(page, 'hola');
  await expect.poll(() => encima(mesa)).toEqual(['h', 'o', 'l', 'a']);
  await pieza(mesa, 'lecturas/u32').click();
  await expect(pieza(mesa, 'lecturas/u32')).toHaveAttribute('data-actual', '');
  await expect.poll(() => encima(mesa)).toEqual(['1', '256', '256²', '256³']);
  await expect(mesa.locator('.nota')).toHaveCount(0);
  await pieza(mesa, 'lecturas/u32').click();
  await expect(mesa.locator('.nota')).toContainText('Entero de 4 bytes');
});

test('se cambia una letra y cambian los números; se escribe un número y sale un texto', async ({ page }) => {
  const mesa = await abrir(page, 'hola');
  await expect(campo(mesa)).toHaveValue('hola');
  await expect(boton(mesa, 'Guárdalo')).toBeDisabled();
  await campo(mesa).fill('mola');
  await campo(mesa).press('Enter');
  await expect.poll(() => losBytes(mesa, 5)).toBe('6d 6f 6c 61 00');
  await expect(valor(mesa, 'lecturas/u32')).toHaveText('1\u202f634\u202f496\u202f365');

  // El ejercicio del capítulo: ocho bytes que son una palabra y un número entre uno y un millón.
  await pieza(mesa, 'lecturas/f64').click();
  await campo(mesa).fill('97,5216');
  await boton(mesa, 'Guárdalo').click();
  await expect(valor(mesa, 'lecturas/f64')).toHaveText('97,5216');
  await expect(valor(mesa, 'lecturas/latin-1')).toHaveText(/X@»$/u);
});

test('lo que no es un número, o no cabe, lo dice el campo, y la tira no cambia', async ({ page }) => {
  const mesa = await abrir(page, 'hola');
  await pieza(mesa, 'lecturas/u8').click();
  const reparo = (): Promise<string> =>
    campo(mesa).evaluate((elemento) =>
      elemento instanceof HTMLInputElement ? elemento.validationMessage : '',
    );
  await campo(mesa).fill('diez');
  await campo(mesa).press('Enter');
  expect(await reparo()).toContain('Aquí va un número');
  await campo(mesa).fill('300');
  expect(await reparo()).toBe('');
  await campo(mesa).press('Enter');
  expect(await reparo()).toBe('Ese número no cabe en un entero de 1 byte.');
  // Con el punto de los millares se lee un número con decimales, y el aviso enseña cómo se ha leído.
  await pieza(mesa, 'lecturas/u32').click();
  await campo(mesa).fill('1.634');
  await campo(mesa).press('Enter');
  expect(await reparo()).toBe('Aquí va un entero, y 1,634 no lo es.');
  await expect.poll(() => losBytes(mesa, 4)).toBe('68 6f 6c 61');
});

test('una palabra del lector se rompe y se arregla, y solo si hay algo que romper', async ({ page }) => {
  const mesa = await abrir(page, 'cafe');
  await campo(mesa).fill('aquí');
  await campo(mesa).press('Enter');
  await expect.poll(() => encima(mesa)).toEqual(['a', 'q', 'u', 'í', '']);
  await boton(mesa, /^Rómpelo/u).click();
  await expect.poll(() => losBytes(mesa, 8)).toBe('61 71 75 c3 83 c2 ad 00');
  await boton(mesa, /^Arréglalo/u).click();
  await expect.poll(() => losBytes(mesa, 6)).toBe('61 71 75 c3 ad 00');
  await campo(mesa).fill('casa');
  await campo(mesa).press('Enter');
  await expect(boton(mesa, /^Rómpelo/u)).toBeDisabled();
  await expect(boton(mesa, /^Arréglalo/u)).toBeDisabled();
});

test('el marco se corre de byte en byte, y el orden da la vuelta a los pesos', async ({ page }) => {
  const mesa = await abrir(page, 'hola');
  await pieza(mesa, 'lecturas/u16').click();
  await expect(boton(mesa, /Lee desde el byte -1/u)).toBeDisabled();
  await boton(mesa, /Lee desde el byte 1/u).click();
  await expect(pieza(mesa, 'tira/byte-1')).toHaveAttribute('data-empieza', '');
  await expect(valor(mesa, 'lecturas/u16')).toHaveText('27\u202f759');
  await boton(mesa, 'Lee en big-endian').click();
  await expect.poll(() => encima(mesa)).toEqual(['256', '1']);
  await expect(valor(mesa, 'lecturas/u16')).toHaveText('28\u202f524');
});

test('en un teléfono se ven las ocho lecturas a la vez, y los mandos están justo debajo', async ({
  page,
}) => {
  const mesa = await abrir(page, 'hola', 320, 700);
  const ventana = await mesa.locator('.formas__cede').boundingBox();
  const ultima = await pieza(mesa, 'lecturas/utf-8').boundingBox();
  if (ventana === null || ultima === null) throw new Error('No se ve el dibujo');
  expect(ultima.y + ultima.height).toBeLessThanOrEqual(ventana.y + ventana.height + 1);
  await boton(mesa, 'Lee en big-endian').click();
  await expect(mesa.locator('.visor-desde')).toHaveText('Desde el byte 0, en big-endian');
});

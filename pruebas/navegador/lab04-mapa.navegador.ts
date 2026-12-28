/** El mapa del proceso de lab04 en Chrome: cada declaración va a su sitio, la pila crece y mengua, y el lector cambia el código. */
import { expect, test } from '@playwright/test';
import type { Locator, Page } from '@playwright/test';
import { servirMuestra } from '../laboratorio/sitio.ts';
import type { Sitio } from '../laboratorio/sitio.ts';

test.describe.configure({ mode: 'default' });
let sitio: Sitio | null = null;
test.beforeAll(async () => {
  test.setTimeout(180_000);
  sitio = await servirMuestra('/src/ui/laboratorios/lab04/mapa/Vista.muestra.astro');
});
test.afterAll(async () => {
  await sitio?.cerrar();
});

const pieza = (donde: Locator, id: string): Locator => donde.locator(`[data-pieza="${id}"]`).first();
const tira = (donde: Locator): Locator => donde.locator('.tira').getByRole('slider');

/** Una escena despierta, sin apuesta y al principio de su tira. */
async function abrir(pagina: Page, escena: string, ancho = 1100, alto = 900): Promise<Locator> {
  await pagina.emulateMedia({ reducedMotion: 'reduce' });
  await pagina.setViewportSize({ width: ancho, height: alto });
  await pagina.goto(sitio?.url ?? '');
  const suya = pagina.locator(`estratos-banco[data-escena="${escena}"]`);
  await suya.scrollIntoViewIfNeeded();
  await expect(suya).toHaveAttribute('data-viva', '', { timeout: 30_000 });
  const sinApostar = suya.getByRole('button', { name: 'Prefiero mirar sin apostar' });
  if (await sinApostar.isVisible()) await sinApostar.click();
  await tira(suya).press('Home');
  return suya;
}

/** Pasa la mano por toda la tira, adelante y atrás, y la suelta a la mitad. */
async function arrastrar(pagina: Page, mesa: Locator): Promise<void> {
  const caja = await tira(mesa).boundingBox();
  if (caja === null) throw new Error('no se ve la tira');
  const y = caja.y + caja.height / 2;
  await pagina.mouse.move(caja.x + 4, y);
  await pagina.mouse.down();
  for (const parte of [0.3, 0.9, 0.2, 1, 0.5])
    await pagina.mouse.move(caja.x + caja.width * parte, y, { steps: 4 });
  await pagina.mouse.up();
}

/** La nota se abre en la misma página y sin tapar lo que se ha tocado. */
async function abreSuNota(pagina: Page, mesa: Locator, id: string, dice: string): Promise<void> {
  const suya = pieza(mesa, id);
  await suya.click();
  const nota = mesa.locator('.nota');
  await expect(nota).toBeVisible();
  await expect(nota).toContainText(dice);
  await pagina.keyboard.press('Escape');
  await expect(nota).toHaveCount(0);
}

/** Adelanta la tira tantos pasos como se le pidan. */
async function pasos(mesa: Locator, cuantos: number): Promise<void> {
  for (let dados = 0; dados < cuantos; dados += 1) await tira(mesa).press('ArrowRight');
}

const enSeccion = (mesa: Locator, seccion: string, nombre: string): Locator =>
  pieza(mesa, `seccion/${seccion}`).locator(`[data-pieza="objeto/${nombre}"]`);
const marcos = (mesa: Locator): Locator => mesa.locator('.caida__marco');

test('cada declaración acaba en su sección, y la local, en la pila', async ({ page }) => {
  const mesa = await abrir(page, 'donde-cae-cada-una');
  await expect(enSeccion(mesa, 'bss', 'pedidos')).toHaveCount(0);
  await tira(mesa).press('End');
  await expect(enSeccion(mesa, 'bss', 'pedidos')).toBeVisible();
  await expect(enSeccion(mesa, 'rodata', 'maximo')).toBeVisible();
  await expect(marcos(mesa)).toHaveCount(1);
  await expect(marcos(mesa)).toContainText('fijo');
});

test('la pila crece con cada llamada y mengua al volver', async ({ page }) => {
  const mesa = await abrir(page, 'tres-llamadas-en-la-pila');
  for (const cuantos of [1, 2, 3, 2, 1, 2]) {
    await pasos(mesa, 1);
    await expect(marcos(mesa)).toHaveCount(cuantos);
  }
});

test('la nota se abre al lado y el hilo sigue a lo que se toca', async ({ page }) => {
  const mesa = await abrir(page, 'donde-cae-cada-una');
  await tira(mesa).press('End');
  await abreSuNota(page, mesa, 'codigo/maximo', 'maximo');
  await pieza(mesa, 'codigo/limite').click();
  await expect(mesa.locator('.caida__hilos [data-relacion][d^="M"]')).not.toHaveCount(0);
});

test('arrastrar la tira arriba y abajo no deja nada de otro paso', async ({ page }) => {
  const mesa = await abrir(page, 'cada-hilo-la-suya');
  await arrastrar(page, mesa);
  await tira(mesa).press('End');
  await expect(mesa.locator('.caida__hilo')).not.toHaveCount(0);
  await tira(mesa).press('Home');
  await expect(mesa.locator('.caida__hilo')).toHaveCount(0);
  await expect(marcos(mesa)).toHaveCount(0);
});

test('al quitarle el valor, una variable pasa de los datos a los ceros, también en un teléfono', async ({
  page,
}) => {
  const mesa = await abrir(page, 'libre', 390, 844);
  await pasos(mesa, 2);
  await expect(enSeccion(mesa, 'data', 'limite')).toHaveCount(1);
  await expect(mesa.locator('.caida__declaracion')).toContainText('limite');
  const valor = mesa.locator('.caida__tiron').nth(3);
  while ((await enSeccion(mesa, 'bss', 'limite').count()) === 0) await valor.click();
  await expect(enSeccion(mesa, 'data', 'limite')).toHaveCount(0);
});

test('en una página del libro, lo que ocupa no se pega a su nombre aunque sean cuatro cifras', async ({
  page,
}) => {
  const mesa = await abrir(page, 'secciones-y-segmentos', 1366, 768);
  await tira(mesa).press('End');
  const huecos = await mesa.locator('.caida').evaluate((dibujo) => {
    const vista = [...document.querySelectorAll<HTMLElement>('*')].find(
      (uno) => uno.contains(dibujo) && getComputedStyle(uno).containerName.includes('vista'),
    );
    // Lo que mide el dibujo en la mitad de un libro abierto en un portátil.
    if (vista !== undefined) vista.style.inlineSize = '28.375rem';
    const ancho = (nodo: Element): DOMRect => {
      const letras = document.createRange();
      letras.selectNodeContents(nodo);
      return letras.getBoundingClientRect();
    };
    return [...dibujo.querySelectorAll('.caida__ocupa')].map((fila) => {
      const [nombre, cifra] = fila.children;
      if (nombre === undefined || cifra === undefined) return 0;
      cifra.textContent = '4095 bytes';
      return ancho(cifra).left - ancho(nombre).right;
    });
  });
  expect(huecos).toHaveLength(2);
  expect(Math.min(...huecos)).toBeGreaterThan(4);
});

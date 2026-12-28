/**
 * Las láminas que funcionan, en Chrome: lo que se ve entre un paso y el siguiente, el dedo en la tira del tiempo,
 * el teclado, y lo que queda sin JavaScript y en papel.
 */
import { expect, test } from '@playwright/test';
import type { Locator, Page } from '@playwright/test';
import { calentar } from '../laboratorio/calentar.ts';
import { fallosDeAccesibilidad } from '../laboratorio/accesibilidad.ts';
import { servirMuestra } from '../laboratorio/sitio.ts';
import type { Sitio } from '../laboratorio/sitio.ts';

// La muestra levanta un servidor de Vite: uno para todo el archivo, y las pruebas en fila.
test.describe.configure({ mode: 'default' });
let sitio: Sitio | null = null;
test.beforeAll(async ({ browser }) => {
  test.setTimeout(240_000);
  sitio = await servirMuestra('/src/ui/laboratorio/Banco.muestra.astro');
  await calentar(browser, sitio.url);
});
test.afterAll(async () => {
  await sitio?.cerrar();
});

const ANCHOS = [320, 390, 768, 1024, 1440, 1920] as const;

/** En la muestra: `elige-el-orden`, `con-y-sin` y una con las tres escenas para elegir. */
const banco = (pagina: Page, cual: number) => pagina.locator('estratos-banco').nth(cual);
const pieza = (donde: Locator, id: string) => donde.locator(`[data-pieza="${id}"]`);
const boton = (donde: Locator, nombre: string) => donde.getByRole('button', { name: nombre, exact: true });

async function abrir(pagina: Page, ancho = 1024): Promise<string[]> {
  const errores: string[] = [];
  pagina.on('pageerror', ({ message }) => errores.push(message));
  pagina.on('console', (mensaje) => {
    if (mensaje.type() === 'error' || mensaje.type() === 'warning') errores.push(mensaje.text());
  });
  await pagina.setViewportSize({ width: ancho, height: 900 });
  await pagina.goto(sitio?.url ?? '');
  for (const cual of [0, 1, 2]) {
    await banco(pagina, cual).scrollIntoViewIfNeeded();
    await expect(banco(pagina, cual)).toHaveAttribute('data-viva', '', { timeout: 30_000 });
  }
  return errores;
}

/** Lleva el ratón por la tira del tiempo pasando por esos puntos, que van de 0 a 1. */
async function mover(pagina: Page, donde: Locator, ...puntos: readonly number[]): Promise<void> {
  const caja = await donde.locator('.tira__cuerpo').boundingBox();
  if (caja === null) throw new Error('La tira no se ve');
  for (const punto of puntos) {
    await pagina.mouse.move(caja.x + caja.width * punto, caja.y + caja.height / 2, { steps: 3 });
  }
}

/** Lo mismo con el botón apretado desde el primer punto. No lo suelta. */
async function arrastrar(pagina: Page, donde: Locator, desde: number, hasta: number): Promise<void> {
  await donde.locator('.tira__cuerpo').scrollIntoViewIfNeeded();
  await mover(pagina, donde, desde);
  await pagina.mouse.down();
  await mover(pagina, donde, hasta);
}

const quieto = (donde: Locator) =>
  expect
    .poll(() =>
      donde.evaluate(
        (elemento) =>
          elemento.querySelectorAll('.banco-dato').length +
          [...elemento.querySelectorAll<HTMLElement>('[data-pieza]')].filter(
            ({ style }) => style.translate !== '' || style.opacity !== '' || style.zIndex !== '',
          ).length,
      ),
    )
    .toBe(0);

type Caja = NonNullable<Awaited<ReturnType<Locator['boundingBox']>>>;

/** Cuánto tapa un papel de otra cosa, en píxeles cuadrados. */
function loQueTapa(papel: Caja, otra: Caja): number {
  const ancho = Math.min(papel.x + papel.width, otra.x + otra.width) - Math.max(papel.x, otra.x);
  const alto = Math.min(papel.y + papel.height, otra.y + otra.height) - Math.max(papel.y, otra.y);
  return ancho > 0.5 && alto > 0.5 ? ancho * alto : 0;
}

/** El dibujo ha llegado a ese paso. Sin esperarlo, «quieto» puede ser que aún no ha empezado a moverse. */
const enLaMarca = (donde: Locator, paso: number) =>
  expect
    .poll(() =>
      donde
        .locator('.banco__dibujo')
        .first()
        .evaluate((dibujo) => getComputedStyle(dibujo).getPropertyValue('--paso')),
    )
    .toBe(String(paso));

test('arranca sobre lo pintado al construir, sin errores ni avisos', async ({ page }) => {
  const errores = await abrir(page);
  await expect(banco(page, 1).locator('.banco__paso')).toHaveText('Paso 0 de 10');
  expect(errores).toEqual([]);
});

test('a medio paso el dato va de camino, y el valor no cambia hasta que llega', async ({ page }) => {
  await abrir(page);
  const comparado = banco(page, 1);
  const sinCerrojo = comparado.locator('.banco__historia').nth(1);
  const copia = pieza(sinCerrojo, 'hilo-1/copia').locator('[data-valor]');
  // Son diez pasos: hasta poco más de la mitad del primero, para que al soltar la tira acabe de darlo.
  await arrastrar(page, comparado, 0, 0.056);
  await expect(sinCerrojo.locator('.banco-dato')).toHaveText('0');
  await expect(copia).toHaveText('–');
  const centro = async (donde: Locator) => {
    const caja = await donde.boundingBox();
    if (caja === null) throw new Error('Falta algo por dibujar');
    return { x: caja.x + caja.width / 2, y: caja.y + caja.height / 2 };
  };
  const dato = await centro(sinCerrojo.locator('.banco-dato'));
  const salida = await centro(pieza(sinCerrojo, 'cuenta').locator('[data-valor]'));
  const llegada = await centro(copia);
  const lejos = (a: typeof dato, b: typeof dato) => Math.hypot(a.x - b.x, a.y - b.y);
  expect(lejos(dato, salida)).toBeGreaterThan(2);
  expect(lejos(dato, llegada)).toBeGreaterThan(2);
  expect(Math.max(lejos(dato, salida), lejos(dato, llegada))).toBeLessThan(lejos(salida, llegada));

  // La hoja de cada dibujo sabe en qué punto exacto del paso está.
  const pasoDe = (donde: Locator) =>
    donde.evaluate((elemento) => Number(getComputedStyle(elemento).getPropertyValue('--paso')));
  expect(await pasoDe(copia)).toBeCloseTo(0.56, 1);

  // En la otra historia, el cerrojo va de la memoria al hilo por encima de lo que cruza.
  const cerrojo = pieza(comparado.locator('.banco__historia').first(), 'cerrojo');
  expect(await cerrojo.evaluate(({ style }: HTMLElement) => style.translate)).not.toBe('');
  const loQueSeVeEnSuCentro = await cerrojo.evaluate((elemento) => {
    const { x, y, width, height } = elemento.getBoundingClientRect();
    const encima = document.elementFromPoint(x + width / 2, y + height / 2);
    return encima?.closest('[data-pieza]')?.getAttribute('data-pieza') ?? null;
  });
  expect(loQueSeVeEnSuCentro).toBe('cerrojo');

  await page.mouse.up();
  await quieto(comparado);
  await expect(copia).toHaveText('0');
  expect(await pasoDe(copia)).toBe(1);
});

test('al volver con el dedo por el mismo sitio se ve lo mismo', async ({ page }) => {
  await abrir(page);
  const comparado = banco(page, 1);
  const cerrojo = pieza(comparado.locator('.banco__historia').first(), 'cerrojo');
  await arrastrar(page, comparado, 0, 0.05);
  await expect.poll(() => cerrojo.evaluate(({ style }: HTMLElement) => style.translate)).not.toBe('');
  const ida = await cerrojo.boundingBox();
  await mover(page, comparado, 0.9, 0.05);
  await expect.poll(() => cerrojo.boundingBox()).toEqual(ida);
  await mover(page, comparado, 0);
  await page.mouse.up();
  await quieto(comparado);
  await expect(comparado.locator('.banco__paso')).toHaveText('Paso 0 de 10');
});

/** Un toque en la tira, sin tirar de ella: lleva hasta ese paso. */
async function tocarLaTira(pagina: Page, donde: Locator, punto: number): Promise<void> {
  await donde.locator('.tira__cuerpo').scrollIntoViewIfNeeded();
  await mover(pagina, donde, punto);
  await pagina.mouse.down();
  await pagina.mouse.up();
}

test('cambiar un ajuste con un dato a medio camino no deja escrito un valor de antes', async ({ page }) => {
  await abrir(page);
  const libre = banco(page, 2);
  await boton(libre, 'Como tú quieras').click();
  await libre.getByText('Con cerrojo', { exact: true }).click();
  const copia = pieza(libre, 'hilo-1/copia').locator('[data-valor]');
  await expect(copia).toHaveText('–');
  await tocarLaTira(page, libre, 0.1);
  await expect(libre.locator('.banco-dato')).toBeVisible();
  await libre.getByText('Con cerrojo', { exact: true }).click();
  await quieto(libre);
  await expect(copia).toHaveText('–');
  await expect(libre.locator('.banco__paso')).toHaveText('Paso 0 de 10');
});

test('la hoja del banco no pisa la de cada dibujo', async ({ page }) => {
  await abrir(page);
  const uno = banco(page, 0);
  const estilo = (donde: Locator, propiedad: string) =>
    donde.evaluate((elemento, cual) => getComputedStyle(elemento).getPropertyValue(cual), propiedad);
  expect(await estilo(pieza(uno, 'cuenta'), 'border-top-width')).toBe('1px');
  expect(await estilo(pieza(uno, 'cuenta'), 'padding-left')).not.toBe('0px');
  expect(await estilo(uno.locator('.muestra-hilo__programa').first(), 'list-style-type')).toBe('decimal');
});

test('con movimiento reducido cada paso se ve entero, sin trayecto', async ({ page }) => {
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await abrir(page);
  const comparado = banco(page, 1);
  await arrastrar(page, comparado, 0, 0.32);
  await expect(comparado.locator('.banco__paso')).toHaveText('Paso 3 de 10');
  await quieto(comparado);
  await page.mouse.up();
});

test('tirar deprisa pasa por los pasos de en medio en vez de saltárselos', async ({ page }) => {
  await abrir(page);
  const comparado = banco(page, 1);
  const cuenta = pieza(comparado.locator('.banco__historia').first(), 'cuenta').locator('[data-valor]');
  await cuenta.evaluate((elemento) => {
    const vistos = [elemento.textContent];
    new MutationObserver(() => {
      if (vistos.at(-1) !== elemento.textContent) vistos.push(elemento.textContent);
      elemento.setAttribute('data-vistos', vistos.join(' '));
    }).observe(elemento, { characterData: true, childList: true, subtree: true });
  });
  await arrastrar(page, comparado, 0, 1);
  await expect(cuenta).toHaveText('2');
  await expect(cuenta).toHaveAttribute('data-vistos', '0 1 2');
  await page.mouse.up();
});

test('cada mitad de la lengüeta da un paso hacia su lado', async ({ page }) => {
  await abrir(page);
  const comparado = banco(page, 1);
  const lengueta = comparado.locator('.tira__lengueta');
  await lengueta.scrollIntoViewIfNeeded();
  const tocar = async (parte: number) => {
    const caja = await lengueta.boundingBox();
    if (caja === null) throw new Error('La lengüeta no se ve');
    await page.mouse.click(caja.x + caja.width * parte, caja.y + caja.height / 2);
    await quieto(comparado);
  };
  await tocar(0.85);
  await expect(comparado.locator('.banco__paso')).toHaveText('Paso 1 de 10');
  await tocar(0.85);
  await expect(comparado.locator('.banco__paso')).toHaveText('Paso 2 de 10');
  await tocar(0.15);
  await expect(comparado.locator('.banco__paso')).toHaveText('Paso 1 de 10');
});

test('la rueda pone en marcha la historia, y al acabar la vuelve a contar', async ({ page }) => {
  await abrir(page);
  const comparado = banco(page, 1);
  for (const siguiente of ['al doble', 'por cuatro', 'por ocho']) {
    // En el aro, que el centro es del eje.
    await comparado
      .getByRole('button', { name: new RegExp(`Ponerla ${siguiente}`, 'u') })
      .click({ position: { x: 12, y: 42 } });
  }
  await boton(comparado, 'Poner en marcha').click();
  await expect(boton(comparado, 'Parar')).toBeVisible();
  await expect(comparado.locator('.banco__paso')).toHaveText('Paso 10 de 10');
  await expect(boton(comparado, 'Verlo otra vez')).toBeVisible();
});

test('la respuesta está debajo de una solapa que no mueve la página', async ({ page }) => {
  await abrir(page);
  const uno = banco(page, 0);
  const debajo = uno.locator('.solapa__debajo');
  const antes = await uno.boundingBox();
  await expect(debajo).toHaveAttribute('inert', '');
  await boton(uno, 'No, siempre acaba en 2').click();
  await uno.getByRole('button', { name: /levanta la solapa/u }).click();
  await expect(debajo).not.toHaveAttribute('inert', '');
  await expect(debajo.getByText('No es esa: acierta «Sí».').last()).toBeVisible();
  expect((await uno.boundingBox())?.height).toBe(antes?.height);
});

test('por la solapa cerrada no se ve nada de lo que tapa', async ({ page }) => {
  await abrir(page);
  const solapa = banco(page, 0).locator('.solapa');
  await solapa.scrollIntoViewIfNeeded();
  const conRespuesta = await solapa.screenshot();
  await page.addStyleTag({ content: '.solapa__debajo * { visibility: hidden !important }' });
  expect((await solapa.screenshot()).equals(conRespuesta)).toBe(true);
});

for (const ancho of [320, 390, 516, 548, 1024, 1440]) {
  test(`a ${ancho} píxeles la lámina mide lo mismo en todos los pasos de cada escena`, async ({ page }) => {
    await page.emulateMedia({ reducedMotion: 'reduce' });
    await abrir(page, ancho);
    for (const [cual, pasos] of [
      [0, 6],
      [1, 10],
    ] as const) {
      const lamina = banco(page, cual);
      const altos = [(await lamina.boundingBox())?.height];
      if (cual === 0) await boton(lamina, 'Prefiero mirar sin apostar').click();
      const tira = lamina.getByRole('slider');
      for (let paso = 1; paso <= pasos; paso += 1) {
        await tira.press('ArrowRight');
        await expect(lamina.locator('.banco__paso')).toHaveText(`Paso ${paso} de ${pasos}`);
        altos.push((await lamina.boundingBox())?.height);
      }
      expect(new Set(altos).size, `escena ${cual}: ${altos.join(', ')}`).toBe(1);
    }
  });
}

test('decidir otra cosa y volver a la historia del libro no mueve lo que viene detrás', async ({ page }) => {
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await abrir(page, 548);
  const uno = banco(page, 0);
  const alto = (await uno.boundingBox())?.height;
  await boton(uno, 'Prefiero mirar sin apostar').click();
  await boton(uno, 'El hilo 2 lee la cuenta').click();
  await expect(uno.getByText('Desde aquí la historia sigue de otra manera.')).toBeVisible();
  expect((await uno.boundingBox())?.height).toBe(alto);
  await boton(uno, 'Borra lo último').click();
  await expect(boton(uno, 'Borra lo último')).toHaveCount(0);
  expect((await uno.boundingBox())?.height).toBe(alto);
});

/** Al levantar el dedo, la página sigue un poco por su cuenta. Mientras, nada está donde se ha medido. */
async function sinDesplazarse(pagina: Page): Promise<void> {
  let antes = Number.NaN;
  await expect
    .poll(
      async () => {
        const ahora = await pagina.evaluate(() => window.scrollY);
        const parada = ahora === antes;
        antes = ahora;
        return parada;
      },
      { intervals: [150] },
    )
    .toBe(true);
}

test('desplazar la página con el dedo encima de la tira no cambia de paso', async ({ browser }) => {
  const contexto = await browser.newContext({ hasTouch: true, viewport: { width: 390, height: 700 } });
  const pagina = await contexto.newPage();
  await pagina.goto(sitio?.url ?? '');
  const comparado = banco(pagina, 1);
  await comparado.locator('.tira').scrollIntoViewIfNeeded();
  await expect(comparado).toHaveAttribute('data-viva', '', { timeout: 30_000 });
  const cdp = await contexto.newCDPSession(pagina);
  for (const [parte, sentido] of [
    [0.5, -1],
    [0.8, 1],
  ] as const) {
    const caja = await comparado.locator('.tira__cuerpo').boundingBox();
    if (caja === null) throw new Error('La tira no se ve');
    const antes = await pagina.evaluate(() => window.scrollY);
    const [x, y] = [caja.x + caja.width * parte, caja.y + caja.height / 2];
    await cdp.send('Input.dispatchTouchEvent', { type: 'touchStart', touchPoints: [{ x, y }] });
    for (let tramo = 1; tramo <= 12; tramo += 1)
      await cdp.send('Input.dispatchTouchEvent', {
        type: 'touchMove',
        touchPoints: [{ x: x + tramo / 4, y: y + sentido * tramo * 12 }],
      });
    await cdp.send('Input.dispatchTouchEvent', { type: 'touchEnd', touchPoints: [] });
    await expect.poll(() => pagina.evaluate(() => window.scrollY)).not.toBe(antes);
    await expect(comparado.locator('.banco__paso')).toHaveText('Paso 0 de 10');
    await sinDesplazarse(pagina);
  }
  // Un toque sin mover el dedo sí lleva a ese paso.
  const caja = await comparado.locator('.tira__cuerpo').boundingBox();
  if (caja === null) throw new Error('La tira no se ve');
  await pagina.touchscreen.tap(caja.x + caja.width * 0.5, caja.y + caja.height / 2);
  await expect(comparado.locator('.banco__paso')).toHaveText('Paso 5 de 10');
  await contexto.close();
});

test('lo que se desliza dentro de un dibujo se queda con la rueda y con el dedo: el libro no pasa la hoja', async ({
  page,
}) => {
  await abrir(page);
  const dibujo = banco(page, 0).locator('.banco__dibujo');
  await dibujo.evaluate((suyo) => {
    suyo.insertAdjacentHTML(
      'afterbegin',
      `<div class="banco__desliza" style="block-size: 60px; inline-size: 120px"><p style="block-size: 300px; inline-size: 400px">largo</p></div>
       <div class="banco__desliza" data-cabe><p>corto</p></div>`,
    );
    // Lo que le llega al libro, que escucha por fuera de la lámina.
    for (const gesto of ['wheel', 'pointerdown'])
      document.body.addEventListener(gesto, () => {
        document.body.dataset['llega'] = gesto;
      });
  });
  const [largo, corto] = [dibujo.locator('.banco__desliza').first(), dibujo.locator('[data-cabe]')];
  const loQueLlega = () => page.evaluate(() => document.body.dataset['llega'] ?? null);
  const tocar = (donde: Locator) =>
    donde.dispatchEvent('pointerdown', { bubbles: true, pointerType: 'touch', isPrimary: true });

  await largo.hover();
  await page.mouse.wheel(0, 600);
  await expect.poll(() => largo.evaluate(({ scrollTop }) => scrollTop)).toBeGreaterThan(200);
  // Ya está al final, y sigue siendo suya.
  await page.mouse.wheel(0, 100);
  await page.mouse.wheel(60, 0);
  await expect.poll(() => largo.evaluate(({ scrollLeft }) => scrollLeft)).toBeGreaterThan(0);
  await tocar(largo);
  expect(await loQueLlega()).toBeNull();

  await tocar(corto);
  expect(await loQueLlega()).toBe('pointerdown');
  await corto.hover();
  await page.mouse.wheel(0, 100);
  await expect.poll(loQueLlega).toBe('wheel');
});

test('con el teclado no se pierde el sitio al contestar, al levantar la solapa ni al elegir', async ({
  page,
}) => {
  await abrir(page);
  const uno = banco(page, 0);
  await boton(uno, 'Prefiero mirar sin apostar').press('Enter');
  await expect(uno.getByRole('slider')).toBeFocused();
  const dondeEstoy = () =>
    page.evaluate(() => document.activeElement?.closest('.banco__relatos, .tira')?.className ?? 'fuera');
  for (const eleccion of ['El hilo 2 lee la cuenta', 'El hilo 1 lee la cuenta']) {
    await boton(uno, eleccion).press('Enter');
    await expect(boton(uno, eleccion)).toHaveCount(0);
    await expect.poll(dondeEstoy).toBe('banco__relatos');
  }
  await uno.getByRole('button', { name: /levanta la solapa/u }).press('Enter');
  await expect(uno.locator('.solapa__debajo')).toBeFocused();
});

test('las lengüetas van todas en un renglón o todas en el canto', async ({ page }) => {
  for (const [ancho, enElCanto] of [
    [390, true],
    [516, true],
    [1024, false],
  ] as const) {
    await abrir(page, ancho);
    const lados = await banco(page, 2)
      .locator('.lengueta')
      .evaluateAll(
        (todas, canto) =>
          todas.map((una) => {
            const { x, bottom } = una.getBoundingClientRect();
            return canto ? x : bottom;
          }),
        enElCanto,
      );
    expect(lados).toHaveLength(3);
    // La elegida sale tres píxeles más que las otras.
    expect(Math.max(...lados) - Math.min(...lados), `a ${ancho}`).toBeLessThan(5);
  }
});

test('la tira se maneja con el teclado y cuenta dónde se ha parado', async ({ page }) => {
  await abrir(page);
  const comparado = banco(page, 1);
  await comparado.getByRole('slider').focus();
  await page.keyboard.press('ArrowRight');
  await page.keyboard.press('ArrowRight');
  await expect(comparado.getByRole('status')).toContainText('Paso 2 de 10');
  await page.keyboard.press('End');
  await expect(comparado.getByRole('status')).toContainText('Paso 10 de 10');
});

test('las piezas se recorren con el teclado y Intro abre su ficha', async ({ page }) => {
  await abrir(page);
  const uno = banco(page, 0);
  await boton(uno, 'Prefiero mirar sin apostar').click();
  await uno.getByRole('group', { name: /^Dibujo/u }).focus();
  const recorrido: string[] = [];
  for (let vuelta = 0; vuelta < 5; vuelta += 1) {
    await page.keyboard.press('PageDown');
    recorrido.push(await page.evaluate(() => document.activeElement?.getAttribute('data-pieza') ?? ''));
  }
  expect(recorrido).toEqual(['hilo-1', 'hilo-1/copia', 'cuenta', 'hilo-2', 'hilo-2/copia']);
  // La vista puede escuchar el clic de una pieza, y con el teclado tiene que llegarle igual que con el dedo.
  await pieza(uno, 'hilo-2/copia').evaluate((elemento) => {
    elemento.addEventListener('click', () => {
      elemento.setAttribute('data-tocada', '');
    });
  });
  await page.keyboard.press('Enter');
  await expect(pieza(uno, 'hilo-2/copia')).toHaveAttribute('data-tocada', '');
  // Quien llega con el teclado se queda dentro de la nota, y al quitarla vuelve a donde estaba.
  const nota = uno.getByRole('dialog', { name: 'La copia del hilo 2' });
  await expect(nota).toBeFocused();
  await page.keyboard.press('Escape');
  await expect(uno.locator('.nota')).toHaveCount(0);
  await expect(pieza(uno, 'hilo-2/copia')).toBeFocused();
});

test('de una nota se pasa a otra sin perder el sitio, y al quitarla se vuelve a la última pieza', async ({
  page,
}) => {
  await abrir(page);
  const uno = banco(page, 0);
  await boton(uno, 'Prefiero mirar sin apostar').click();
  await pieza(uno, 'cuenta').click();
  await boton(uno, 'Sigue a la vuelta').click();
  await boton(uno, 'La copia del hilo 1').click();
  await expect(uno.getByRole('dialog', { name: 'La copia del hilo 1' })).toBeFocused();
  await boton(uno, 'Quitar la nota').click();
  await expect(pieza(uno, 'hilo-1/copia')).toBeFocused();
});

test('al tocar una flecha la nota se abre por lo que une', async ({ page }) => {
  await abrir(page);
  const uno = banco(page, 0);
  await boton(uno, 'Prefiero mirar sin apostar').click();
  // La muestra no dibuja flechas: se pone una como las que pone una vista con `relacion`.
  await uno.locator('.banco__dibujo > :first-child').evaluate((dibujo) => {
    const flecha = document.createElement('span');
    flecha.textContent = 'flecha';
    for (const [nombre, valor] of [
      ['data-relacion', ''],
      ['data-desde', 'cuenta'],
      ['data-hacia', 'hilo-2/copia'],
    ] as const)
      flecha.setAttribute(nombre, valor);
    dibujo.append(flecha);
  });
  await uno.getByText('flecha', { exact: true }).click();
  await expect(uno.getByRole('dialog', { name: 'La cuenta' }).locator('[data-encendida]')).toBeVisible();
});

test('la nota no mueve la lámina ni tapa su pieza, y se quita tirando de la cinta', async ({ page }) => {
  await abrir(page, 548);
  const uno = banco(page, 0);
  await boton(uno, 'Prefiero mirar sin apostar').click();
  const antes = await uno.boundingBox();
  for (const id of ['hilo-1/copia', 'cuenta', 'hilo-2/copia']) {
    await pieza(uno, id).click();
    const nota = uno.locator('.nota');
    await expect(nota).toBeVisible();
    await nota.evaluate((elemento) => Promise.all(elemento.getAnimations().map(({ finished }) => finished)));
    expect(await uno.boundingBox()).toEqual(antes);
    const [suya, papel] = await Promise.all([pieza(uno, id).boundingBox(), nota.boundingBox()]);
    if (suya === null || papel === null) throw new Error('Falta la pieza o su nota');
    expect(loQueTapa(papel, suya)).toBe(0);
    await boton(uno, 'Quitar la nota').click();
    await expect(nota).toHaveCount(0);
  }
});

test('la nota sigue sin tapar su pieza cuando la pieza cambia de sitio', async ({ page }) => {
  await abrir(page, 548);
  const comparado = banco(page, 1);
  const cerrojo = pieza(comparado.locator('.banco__historia').first(), 'cerrojo');
  await cerrojo.click();
  const nota = comparado.locator('.nota');
  for (const paso of [1, 5, 6, 10]) {
    await tocarLaTira(page, comparado, paso / 10);
    await expect(comparado.getByRole('slider')).toHaveValue(String(paso));
    await enLaMarca(comparado, paso);
    await quieto(comparado);
    const [suya, papel] = await Promise.all([cerrojo.boundingBox(), nota.boundingBox()]);
    if (suya === null || papel === null) throw new Error('Falta la pieza o su nota');
    expect(loQueTapa(papel, suya)).toBe(0);
  }
});

for (const [ancho, alto] of [
  [1024, 768],
  [1440, 900],
  [548, 900],
  [390, 900],
] as const)
  test(`a ${ancho} × ${alto} la nota sale entera y deja libres su pieza, la tira y la rueda`, async ({
    page,
  }) => {
    await abrir(page, ancho);
    await page.setViewportSize({ width: ancho, height: alto });
    const uno = banco(page, 0);
    await boton(uno, 'Prefiero mirar sin apostar').click();
    for (const id of ['cuenta', 'hilo-1/copia', 'hilo-2/copia']) {
      await pieza(uno, id).evaluate((suya) => {
        suya.scrollIntoView({ block: 'center' });
      });
      await pieza(uno, id).click();
      const nota = uno.locator('.nota');
      await nota.evaluate((elemento) =>
        Promise.all(elemento.getAnimations().map(({ finished }) => finished)),
      );
      const papel = await nota.boundingBox();
      if (papel === null) throw new Error('La nota no se ve');
      expect(papel.y, id).toBeGreaterThanOrEqual(-1);
      expect(papel.y + papel.height, id).toBeLessThanOrEqual(alto + 1);
      for (const otra of [pieza(uno, id), uno.locator('.tira'), uno.locator('.rueda')]) {
        const suya = await otra.boundingBox();
        if (suya === null) throw new Error('Falta algo que la nota no puede tapar');
        expect(loQueTapa(papel, suya), `${id}: ${String(await otra.getAttribute('class'))}`).toBe(0);
      }
      await boton(uno, 'Quitar la nota').click();
    }
  });

test('en un teléfono la nota sale en la pantalla en la que se ha tocado', async ({ page }) => {
  await abrir(page, 390);
  await page.setViewportSize({ width: 390, height: 700 });
  const comparado = banco(page, 1);
  for (const cual of [0, 1]) {
    const suya = pieza(comparado.locator('.banco__historia').nth(cual), 'cuenta');
    await suya.scrollIntoViewIfNeeded();
    await suya.click();
    const nota = comparado.locator('.nota');
    await nota.evaluate((elemento) => Promise.all(elemento.getAnimations().map(({ finished }) => finished)));
    const papel = await nota.boundingBox();
    if (papel === null) throw new Error('La nota no se ve');
    expect(papel.y).toBeGreaterThanOrEqual(-1);
    expect(papel.y + papel.height).toBeLessThanOrEqual(701);
    await boton(comparado, 'Quitar la nota').click();
  }
});

test('con la letra al doble en un teléfono estrecho no se sale nada', async ({ page }) => {
  await abrir(page, 320);
  await page.addStyleTag({ content: 'html { font-size: 200% }' });
  const seSalen = await page
    .locator('.banco-marco')
    .evaluateAll((marcos) =>
      marcos.flatMap((marco) =>
        [...marco.querySelectorAll<HTMLElement>('*')]
          .filter(
            (parte) =>
              parte.checkVisibility({ visibilityProperty: true }) &&
              parte.closest('.tira__cauce, .solo-lector, svg') === null &&
              parte.getBoundingClientRect().right > document.documentElement.clientWidth + 1,
          )
          .map((parte) => `${parte.tagName} ${parte.className} ${parte.textContent.slice(0, 30)}`),
      ),
    );
  expect(seSalen).toEqual([]);
  expect(await page.evaluate(() => document.documentElement.scrollWidth - innerWidth)).toBe(0);
});

test('lo que no cabe en una cara de la nota sigue a la vuelta', async ({ page }) => {
  await abrir(page);
  const uno = banco(page, 0);
  await boton(uno, 'Prefiero mirar sin apostar').click();
  await pieza(uno, 'cuenta').click();
  await expect(uno.getByText('Está en la memoria que comparten los dos hilos.')).toBeVisible();
  await boton(uno, 'Sigue a la vuelta').click();
  await expect(uno.getByText('Está en la memoria que comparten los dos hilos.')).toBeHidden();
  await boton(uno, 'La copia del hilo 1').click();
  await expect(uno.locator('.nota')).toContainText('El registro donde el hilo hace la suma.');
});

for (const ancho of ANCHOS) {
  test(`a ${ancho} píxeles nada se sale ni es demasiado pequeño para el dedo`, async ({ page }) => {
    await abrir(page, ancho);
    await boton(banco(page, 0), 'Prefiero mirar sin apostar').click();
    await pieza(banco(page, 0), 'hilo-1/copia').click();
    expect(
      await page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth),
    ).toBe(0);
    // Un dedo necesita 24 píxeles por lo menos (WCAG 2.5.8). Las palabras que se tocan van dentro de una frase.
    // La lengüeta de una tira que aún no se puede coger está metida en la ranura.
    const pequenos = async () =>
      page
        .locator('.banco-marco :is(button:not(.toque), .lengueta, .tira:not([data-apagada]) .tira__lengueta)')
        .evaluateAll((partes: HTMLElement[]) =>
          partes
            .map((parte) => ({ clase: parte.className, caja: parte.getBoundingClientRect() }))
            .filter(({ caja }) => caja.width > 0 && Math.min(caja.width, caja.height) < 24)
            .map(({ clase }) => clase),
        );
    await expect.poll(pequenos).toEqual([]);
  });
}

for (const tema of ['light', 'dark'] as const) {
  test(`es accesible con el tema ${tema === 'light' ? 'claro' : 'oscuro'}`, async ({ page }) => {
    await page.emulateMedia({ colorScheme: tema });
    await abrir(page);
    await boton(banco(page, 0), 'Prefiero mirar sin apostar').click();
    await pieza(banco(page, 0), 'cuenta').click();
    expect(await fallosDeAccesibilidad(page)).toEqual([]);
  });
}

test('sin JavaScript y en papel quedan los fotogramas, y nada que tocar', async ({ browser, page }) => {
  const sinGuiones = await browser.newContext({ javaScriptEnabled: false });
  const quieta = await sinGuiones.newPage();
  await quieta.goto(sitio?.url ?? '');
  await expect(quieta.locator('.banco-fotograma').first()).toBeVisible();
  await expect(quieta.getByRole('button')).toHaveCount(0);
  await sinGuiones.close();

  await abrir(page);
  await expect(page.locator('.banco-fotograma').first()).toBeHidden();
  await page.emulateMedia({ media: 'print' });
  await expect(page.locator('.banco-fotograma').first()).toBeVisible();
  await expect(page.locator('.tira').first()).toBeHidden();
});

test.describe('una opción más larga que todas las que se sabían', () => {
  /** Un botón de la primera lámina, y lo que hace falta para alargarlo y volver a medir su hueco. */
  const prepararla = async (page: Page, cual: 'para decidir' | 'para volver' = 'para decidir') => {
    await abrir(page, 390);
    const uno = banco(page, 0);
    await boton(uno, 'Prefiero mirar sin apostar').click();
    const deDecidir = uno.locator('.banco__acciones button');
    // En la del libro no hay a qué volver.
    if (cual === 'para volver') await deDecidir.last().click();
    const opcion = cual === 'para volver' ? uno.locator('.banco__cierre .toque').first() : deDecidir.first();
    const caras = opcion.locator('xpath=ancestor::*[contains(@class, "hueco__caras")]');
    return {
      caras,
      opcion,
      letra: () => opcion.evaluate((una) => Number.parseFloat(getComputedStyle(una).fontSize)),
      alto: async () => (await uno.boundingBox())?.height,
      /** Hasta que mida tantas veces lo que su cara. */
      alargar: (veces: number) =>
        opcion.evaluate((suya: HTMLElement, cuantas) => {
          const cara = suya.closest('.hueco__caras');
          if (cara === null) throw new Error('El botón no está en un hueco');
          const escrito = suya.querySelector('span') ?? suya;
          while (suya.offsetHeight < cuantas * cara.clientHeight) escrito.append(', y otra más');
        }, veces),
      /**
       * El hueco se vuelve a medir cuando cambia su ancho. Se le quita la marca en cada cambio, y cuando vuelve es que ha
       * medido. Sin eso valdría la de la vez anterior, y si el ancho va y viene entre dos imágenes no se mide nada.
       */
      medirOtraVez: async () => {
        for (const width of [380, 390]) {
          await caras.evaluate((suyas) => {
            suyas.removeAttribute('data-encoge');
          });
          await page.setViewportSize({ width, height: 900 });
          await expect(caras).toHaveAttribute('data-encoge', '');
        }
      },
    };
  };

  test('con la letra al doble encoge hasta caber, sin bajar de la que tenía, y nada se mueve', async ({
    page,
  }) => {
    const { caras, opcion, letra, alto, alargar, medirOtraVez } = await prepararla(page);
    const sinSubir = await letra();
    await page.addStyleTag({ content: 'html { font-size: 200% }' });
    await expect.poll(letra).toBeGreaterThan(1.9 * sinSubir);
    await expect(caras).not.toHaveAttribute('data-encoge');
    const antes = await alto();

    await alargar(1.2);
    await medirOtraVez();
    await expect.poll(alto).toBe(antes);
    expect(await caras.evaluate((suyas) => suyas.scrollHeight - suyas.clientHeight)).toBeLessThan(2);
    expect((await opcion.boundingBox())?.height).toBeGreaterThanOrEqual(44);
    expect(await letra()).toBeGreaterThan(sinSubir);

    // Por larga que sea. La medida sale también del ancho de la página, y de una a otra cambian unas décimas.
    await alargar(9);
    await medirOtraVez();
    await expect.poll(alto).toBe(antes);
    expect(Math.abs((await letra()) - sinSubir)).toBeLessThan(0.5);
  });

  test('los botones con los que se vuelve a la historia del libro también encogen', async ({ page }) => {
    const { letra, alargar, medirOtraVez } = await prepararla(page, 'para volver');
    const suya = await letra();
    await alargar(9);
    await medirOtraVez();
    await expect.poll(letra).toBeLessThan(suya);
  });

  test('con la letra de siempre no baja de los 11 píxeles', async ({ page }) => {
    const { letra, alargar, medirOtraVez } = await prepararla(page);
    const suya = await letra();
    await alargar(9);
    await medirOtraVez();
    await expect.poll(letra).toBeLessThan(suya);
    expect(await letra()).toBeGreaterThanOrEqual(11);
  });
});

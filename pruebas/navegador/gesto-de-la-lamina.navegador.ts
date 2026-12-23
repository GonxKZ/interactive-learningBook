/**
 * Lo que hace la lámina levantada con el ratón y con los dedos, dentro de su página: qué se lleva la lámina, qué se lleva
 * la hoja, y qué pasa cuando el gesto acaba donde no debía o la ventana cambia a mitad.
 */
import { fileURLToPath } from 'node:url';
import { devices, expect, test } from '@playwright/test';
import type { Locator, Page } from '@playwright/test';
import { servirCarpeta } from '#herramientas/auditoria/navegador/servidor.ts';
import type { Servidor } from '#herramientas/auditoria/navegador/servidor.ts';
import { construir } from '../construccion/construir.ts';
import { conElProcesador } from './modulos.ts';

const RAIZ = new URL('../../', import.meta.url);
const PARRAFO =
  'El condensador guarda la carga, la puerta deja pasar la corriente y la línea de bit la lleva hasta el amplificador. ';
const TEXTO = Array.from({ length: 14 }, () => PARRAFO.repeat(6)).join('\n\n');
const LAMINA = 'lam-celda-dram';

// Dibuja en 3D sin tarjeta gráfica: dos a la vez se quitan el procesador y se les acaba el tiempo.
test.describe.configure({ mode: 'default' });
let servidor: Servidor;
test.beforeAll(async () => {
  // Con el equipo ocupado, construir el libro lleva varios minutos.
  test.setTimeout(600_000);
  const { bien, avisos } = await construir('gesto', {
    'v1/dram.mdx': `${TEXTO}\n\n<Lamina id="${LAMINA}" />\n\n${TEXTO}\n`,
  });
  expect(bien, avisos).toBe(true);
  servidor = await servirCarpeta(fileURLToPath(new URL('.cache/construccion/gesto/dist/', RAIZ)));
});
test.afterAll(() => servidor.cerrar());

interface Punto {
  readonly x: number;
  readonly y: number;
}
const corrido = ({ x, y }: Punto, dx: number, dy: number): Punto => ({ x: x + dx, y: y + dy });

const laLamina = (page: Page): Locator => page.locator('.levantable');
const elNombre = (page: Page): Locator => page.locator('.capa-de-lamina .rotulo');

/** La cámara ha llegado y el nombre de la pieza está escrito. */
const quieta = (page: Page): Promise<void> =>
  expect(elNombre(page)).toHaveCSS('opacity', '1', { timeout: 60_000 });

async function levantar(page: Page): Promise<void> {
  await conElProcesador(page);
  await page.goto(`${servidor.origen}/libro/dram/#${LAMINA}`);
  await expect(laLamina(page)).toHaveAttribute('data-viva', '');
  await laLamina(page).locator('a[data-senala="condensador"]').filter({ visible: true }).first().click();
  // Sin tarjeta gráfica y con otras pruebas a la vez, la primera imagen tarda más de un minuto.
  await expect(laLamina(page)).toHaveAttribute('data-en-el-aire', '', { timeout: 120_000 });
  await dondeSePara(page);
}

async function centro(uno: Locator): Promise<Punto> {
  const caja = await uno.boundingBox();
  if (caja === null) throw new Error('No se ve');
  return { x: caja.x + caja.width / 2, y: caja.y + caja.height / 2 };
}
/**
 * El punto de la pieza del que cuelga su nombre: si algo se mueve, se mueve él. Se busca y se mide de una vez, porque al
 * llegar la cámara se puede volver a escribir, y el de antes ya no está en la página.
 */
const elPunto = (page: Page): Promise<Punto> =>
  page.evaluate(() => {
    const punto = document.querySelector('.capa-de-lamina circle');
    if (punto === null) throw new Error('No hay ningún nombre colgado');
    const { x, y, width, height } = punto.getBoundingClientRect();
    return { x: x + width / 2, y: y + height / 2 };
  });

/** Un sitio de la lámina en el que no hay ninguna pieza, y otro del texto. */
async function sinPieza(page: Page): Promise<Punto> {
  const caja = await page.locator('.capa-de-lamina').boundingBox();
  if (caja === null) throw new Error('No está levantada');
  return { x: caja.x + 6, y: caja.y + 6 };
}
async function enElTexto(page: Page): Promise<Punto> {
  const { x, y } = await centro(laLamina(page).locator('.relato[data-presente] p').first());
  return { x, y };
}

const separados = (a: Punto, b: Punto): number => Math.hypot(a.x - b.x, a.y - b.y);

/** El mismo punto cuando ha dejado de moverse: al soltar la lámina, su nombre tarda un poco en ir detrás de ella. */
async function dondeSePara(page: Page): Promise<Punto> {
  let punto: Punto = { x: Number.NaN, y: Number.NaN };
  await expect(async () => {
    const antes = punto;
    await page.waitForTimeout(250);
    await quieta(page);
    punto = await elPunto(page);
    expect(separados(antes, punto)).toBeLessThan(1);
  }).toPass({ timeout: 60_000 });
  return punto;
}

/** Cuenta las hojas que se piden mientras se hace algo. */
async function contarHojas(page: Page): Promise<() => Promise<number>> {
  const cuenta = await page.evaluateHandle(() => {
    let cuantas = 0;
    document.querySelector('[data-libro]')?.addEventListener('libro:antes-de-pasar', () => {
      cuantas += 1;
    });
    return () => cuantas;
  });
  return () => cuenta.evaluate((dar) => dar());
}

/** Dedos de verdad: Chrome recibe los toques y decide él qué es un gesto, un clic o una ampliación. */
async function ponerDedos(page: Page) {
  const chrome = await page.context().newCDPSession(page);
  const mandar =
    (type: 'touchStart' | 'touchMove' | 'touchEnd') =>
    (...dedos: readonly Punto[]): Promise<unknown> =>
      chrome.send('Input.dispatchTouchEvent', {
        type,
        touchPoints: dedos.map((dedo, id) => ({ ...dedo, id })),
      });
  return { posar: mandar('touchStart'), mover: mandar('touchMove'), levantar: mandar('touchEnd') };
}

/** La lámina sigue levantada, encima de su estampa y con el nombre de su pieza escrito dentro. */
async function sigueEnSuSitio(page: Page): Promise<void> {
  await expect(laLamina(page)).toHaveAttribute('data-en-el-aire', '', { timeout: 60_000 });
  await quieta(page);
  await expect(async () => {
    const cajas = await Promise.all([
      page.locator('.capa-de-lamina').boundingBox(),
      laLamina(page).locator('.vista').filter({ visible: true }).boundingBox(),
      elNombre(page).boundingBox(),
    ]);
    const [capa, estampa, nombre] = cajas;
    if (capa === null || estampa === null || nombre === null) throw new Error('Falta algo');
    expect(capa.y).toBeCloseTo(estampa.y, 0);
    expect(capa.height).toBeCloseTo(estampa.height, 0);
    expect(capa.x + capa.width / 2).toBeCloseTo(estampa.x + estampa.width / 2, 0);
    expect(nombre.x).toBeGreaterThanOrEqual(capa.x);
    expect(nombre.y).toBeGreaterThanOrEqual(capa.y);
    expect(nombre.x + nombre.width).toBeLessThanOrEqual(capa.x + capa.width);
    expect(nombre.y + nombre.height).toBeLessThanOrEqual(capa.y + capa.height);
  }).toPass({ timeout: 30_000 });
}

test.describe('con el ratón', () => {
  test.use({ viewport: { width: 1280, height: 800 } });

  test('arrastrar la lámina la gira y no pasa la hoja; arrastrar fuera de ella no la mueve', async ({
    page,
  }) => {
    test.setTimeout(240_000);
    await levantar(page);
    const hojas = await contarHojas(page);
    const antes = await elPunto(page);
    const fondo = await sinPieza(page);

    await page.mouse.move(fondo.x, fondo.y);
    await page.mouse.down();
    await page.mouse.move(fondo.x + 160, fondo.y + 20, { steps: 3 });
    await page.mouse.up();
    const girada = await dondeSePara(page);
    expect(separados(antes, girada)).toBeGreaterThan(4);

    // Empieza en el texto y pasa por encima del dibujo.
    const texto = await enElTexto(page);
    await page.mouse.move(texto.x, texto.y);
    await page.mouse.down();
    await page.mouse.move(girada.x, girada.y, { steps: 3 });
    await page.mouse.move(girada.x + 120, girada.y, { steps: 3 });
    await page.mouse.up();
    expect(separados(girada, await dondeSePara(page))).toBeLessThan(1);
    await expect(laLamina(page)).toHaveAttribute('data-en-el-aire', '');
    expect(await hojas()).toBe(0);
  });

  test('de un tirón se sale de la ventana: al soltar fuera, la pieza vuelve y el ratón ya no lleva nada', async ({
    page,
  }) => {
    test.setTimeout(240_000);
    await levantar(page);
    const punto = await elPunto(page);
    await page.mouse.move(punto.x, punto.y);
    await page.mouse.down();
    // El primer aviso llega ya desde fuera.
    await page.mouse.move(-60, 300);
    await expect(laLamina(page)).toHaveAttribute('data-en-mano', '');
    await page.mouse.up();
    await expect(laLamina(page)).not.toHaveAttribute('data-en-mano');
    expect(separados(punto, await dondeSePara(page))).toBeLessThan(2);

    await page.mouse.move(punto.x + 40, punto.y + 10, { steps: 4 });
    await page.mouse.move(punto.x + 140, punto.y + 10, { steps: 4 });
    await expect(laLamina(page)).not.toHaveAttribute('data-en-mano');
    expect(separados(punto, await elPunto(page))).toBeLessThan(2);
    await expect(laLamina(page)).toHaveAttribute('data-en-el-aire', '');
  });

  test('ni la rueda ni el botón derecho cambian nada', async ({ page }) => {
    test.setTimeout(240_000);
    await levantar(page);
    const hojas = await contarHojas(page);
    const punto = await elPunto(page);
    const dicho = await laLamina(page).locator('.dicho').textContent();
    await page.mouse.move(punto.x, punto.y);
    for (const giro of [400, -400, 900]) await page.mouse.wheel(0, giro);
    const fondo = await sinPieza(page);
    await page.mouse.click(fondo.x, fondo.y, { button: 'right' });
    await sigueEnSuSitio(page);
    expect(separados(punto, await dondeSePara(page))).toBeLessThan(1);
    await expect(laLamina(page).locator('.dicho')).toHaveText(dicho ?? '');
    expect(await page.evaluate(() => scrollY)).toBe(0);
    expect(await hojas()).toBe(0);
  });

  test('si la ventana pasa a ser alta y estrecha, se sigue en la misma pieza sobre la otra estampa', async ({
    page,
  }) => {
    test.setTimeout(240_000);
    await levantar(page);
    const relato = laLamina(page).locator('.relato[data-pieza="condensador"]');
    for (const [width, height] of [
      [800, 1280],
      [1280, 800],
      [1100, 760],
    ] as const) {
      await page.setViewportSize({ width, height });
      await sigueEnSuSitio(page);
      await expect(relato).toHaveAttribute('data-presente', '');
    }
  });
});

const { defaultBrowserType: _, ...TELEFONO } = devices['Pixel 7'];
test.describe('con los dedos', () => {
  test.use(TELEFONO);

  test('de lado se gira la lámina sin pasar la hoja, y el dedo puede acabar fuera de ella', async ({
    page,
  }) => {
    test.setTimeout(240_000);
    await levantar(page);
    const hojas = await contarHojas(page);
    const dedos = await ponerDedos(page);
    const antes = await elPunto(page);
    const fondo = await sinPieza(page);
    await dedos.posar(fondo);
    for (let paso = 1; paso <= 4; paso += 1) await dedos.mover(corrido(fondo, paso * 35, 0));
    await quieta(page);
    expect(separados(antes, await elPunto(page))).toBeGreaterThan(3);

    // Baja hasta el texto y se sale de la ventana.
    const texto = await enElTexto(page);
    await dedos.mover(texto);
    await dedos.mover({ x: -30, y: texto.y });
    await dedos.levantar();
    await expect(laLamina(page)).toHaveAttribute('data-en-el-aire', '');
    await expect(laLamina(page)).not.toHaveAttribute('data-en-mano');
    expect(await hojas()).toBe(0);
    await sigueEnSuSitio(page);
  });

  test('el segundo dedo ni quita la pieza al primero ni toca nada', async ({ page }) => {
    test.setTimeout(240_000);
    await levantar(page);
    const hojas = await contarHojas(page);
    const dedos = await ponerDedos(page);
    const punto = await elPunto(page);
    const dicho = await laLamina(page).locator('.dicho').textContent();
    const lejos = await sinPieza(page);

    // Dos dedos que se posan y se levantan sin moverse.
    await dedos.posar(punto);
    await dedos.posar(punto, lejos);
    await dedos.levantar(punto);
    await dedos.levantar();
    await expect(laLamina(page)).toHaveAttribute('data-en-el-aire', '');
    await expect(laLamina(page).locator('.dicho')).toHaveText(dicho ?? '');

    // Uno lleva la pieza y el otro se posa después.
    await dedos.posar(punto);
    for (let paso = 1; paso <= 3; paso += 1) await dedos.mover(corrido(punto, paso * 16, 0));
    await expect(laLamina(page)).toHaveAttribute('data-en-mano', '');
    const llevada = corrido(punto, 48, 0);
    await dedos.posar(llevada, lejos);
    await dedos.mover(llevada, corrido(lejos, 5, 5));
    const ahora = await elPunto(page);
    // O la sigue llevando el primero, o Chrome ha empezado a ampliar y ha vuelto a su sitio. Nunca se va con el segundo.
    expect(Math.min(separados(ahora, llevada), separados(ahora, punto))).toBeLessThan(14);
    await dedos.levantar(llevada);
    await dedos.levantar();
    await expect(laLamina(page)).not.toHaveAttribute('data-en-mano');
    await expect(laLamina(page)).toHaveAttribute('data-en-el-aire', '');
    expect(await hojas()).toBe(0);
  });

  test('al girar el teléfono, quieta o a mitad de un viaje, la lámina sigue en su sitio', async ({
    page,
  }) => {
    test.setTimeout(300_000);
    await levantar(page);
    const de = page.viewportSize() ?? { width: 412, height: 839 };
    const tumbado = { width: de.height, height: de.width };
    await page.setViewportSize(tumbado);
    await sigueEnSuSitio(page);
    await page.setViewportSize(de);
    await sigueEnSuSitio(page);

    // En una sola página, del hilo se ven la pieza en la que se está y las dos de al lado.
    const otra = laLamina(page)
      .locator('.hilo-de-paradas a:not([aria-current])')
      .filter({ visible: true })
      .last();
    const pieza = (await otra.getAttribute('data-senala')) ?? '';
    await otra.tap();
    // La cámara acaba de salir.
    await page.waitForTimeout(250);
    await page.setViewportSize(tumbado);
    await sigueEnSuSitio(page);
    await expect(laLamina(page).locator(`.relato[data-pieza="${pieza}"]`)).toHaveAttribute(
      'data-presente',
      '',
    );
  });

  for (const [width, height, letra] of [
    [320, 568, 100],
    [390, 844, 100],
    [320, 568, 200],
    [844, 390, 200],
  ] as const) {
    test(`a ${width} × ${height}, con la letra al ${letra} %, se ven a la vez la pieza, su nombre y su texto`, async ({
      page,
    }) => {
      test.setTimeout(420_000);
      await page.setViewportSize({ width, height });
      // Como lo pide quien agranda la letra en los ajustes de su navegador.
      const chrome = await page.context().newCDPSession(page);
      await chrome.send('Page.setFontSizes', { fontSizes: { standard: (16 * letra) / 100 } });
      await levantar(page);
      const deLaVista = async (): Promise<number> =>
        (await laLamina(page).locator('.plancha').boundingBox())?.y ?? NaN;
      const estaba = await deLaVista();
      const nombres = laLamina(page).locator('.hilo-de-paradas a[data-senala]');
      for (const pieza of await nombres.evaluateAll((todos) =>
        todos.map((uno) => uno.getAttribute('data-senala') ?? ''),
      )) {
        await laLamina(page).locator(`.hilo-de-paradas a[data-senala="${pieza}"]`).first().tap();
        await expect(laLamina(page).locator(`.relato[data-pieza="${pieza}"]`)).toHaveAttribute(
          'data-presente',
          '',
        );
        await sigueEnSuSitio(page);
        const estorbos = await page.evaluate(() => {
          const capa = document.querySelector('.capa-de-lamina')?.getBoundingClientRect();
          const punto = document.querySelector('.capa-de-lamina circle')?.getBoundingClientRect();
          const contado = document.querySelector('.relato[data-presente]');
          const relato = contado?.getBoundingClientRect();
          const parrafo = contado?.querySelector('p');
          if (capa === undefined || relato === undefined || !parrafo) return ['falta algo'];
          // Con poco alto van uno al lado del otro.
          const sePisan = (a: DOMRect, b: DOMRect): boolean =>
            a.top < b.bottom - 1 && a.bottom > b.top + 1 && a.left < b.right - 1 && a.right > b.left + 1;
          const texto = parrafo.getBoundingClientRect();
          const renglon = parseFloat(getComputedStyle(parrafo).lineHeight);
          const seLee =
            Math.min(texto.bottom, relato.bottom, innerHeight) - Math.max(texto.top, relato.top, 0);
          const debajo =
            punto === undefined
              ? null
              : document.elementFromPoint(punto.x + punto.width / 2, punto.y + punto.height / 2);
          return [
            sePisan(relato, capa) ? 'el relato, el dibujo' : '',
            debajo?.closest('.plancha') === null ? `${debajo.tagName}, la pieza` : '',
            seLee < Math.min(texto.height, 2 * renglon) - 1 ? `solo se ven ${String(seLee)} px de texto` : '',
          ].filter(Boolean);
        });
        expect(estorbos, pieza).toEqual([]);
        // Al pasar de una pieza a otra, el dibujo no salta.
        expect(await deLaVista(), pieza).toBeCloseTo(estaba, 0);
      }
    });
  }
});

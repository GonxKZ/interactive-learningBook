/**
 * Lo que se cuenta de una pieza puede no caber en su sitio. Entonces sigue en otras hojas, y aquí se leen todas, palabra
 * por palabra: ninguna falta, ninguna sale dos veces y ninguna queda cortada, mida lo que mida la ventana.
 */
import { fileURLToPath } from 'node:url';
import { expect, test } from '@playwright/test';
import type { Locator, Page } from '@playwright/test';
import { servirCarpeta } from '#herramientas/auditoria/navegador/servidor.ts';
import type { Servidor } from '#herramientas/auditoria/navegador/servidor.ts';
import { construir } from '../construccion/construir.ts';
import { cambiar } from './modulos.ts';

const PARRAFO =
  'El condensador guarda la carga, la puerta deja pasar la corriente y la línea de bit la lleva hasta el amplificador. ';
/** Con tantos sale de tres hojas en la ventana más grande. */
const PARRAFOS = 60;

let servidor: Servidor;
test.beforeAll(async () => {
  test.setTimeout(600_000);
  const { bien, avisos } = await construir('relatos-largos', {
    'v1/dram.mdx': `${PARRAFO}\n\n<Lamina id="lam-celda-dram" />\n`,
  });
  expect(bien, avisos).toBe(true);
  servidor = await servirCarpeta(
    fileURLToPath(new URL('../../.cache/construccion/relatos-largos/dist/', import.meta.url)),
  );
});
test.afterAll(() => servidor.cerrar());

const relato = (page: Page): Locator => page.locator('.levantable .relato[data-presente]');
const sigue = (page: Page): Locator => page.locator('.levantable .vuelta');
const atras = (page: Page): Locator => page.locator('.levantable .vuelta-atras');
const cuenta = (page: Page): Locator => page.locator('.levantable .linea-de-vuelta span');

/**
 * Toca un botón donde se ve, como quien lee. Con `click()`, si algo lo tapa, Playwright mueve la página hasta que deja de
 * taparlo, y entonces acierta donde un dedo no acertaría.
 */
async function tocar(page: Page, boton: Locator): Promise<void> {
  const caja = await boton.boundingBox();
  expect(caja, 'no se ve').not.toBeNull();
  if (caja !== null) await page.mouse.click(caja.x + caja.width / 2, caja.y + caja.height / 2);
}

/** Como lo pide quien agranda la letra en los ajustes de su navegador. */
async function ponerLetra(page: Page, letra: number): Promise<void> {
  const chrome = await page.context().newCDPSession(page);
  await chrome.send('Page.setFontSizes', { fontSizes: { standard: (16 * letra) / 100 } });
}

/** Abre la lámina con un relato larguísimo en una de sus piezas, y devuelve el nombre con el que se va a ella. */
async function preparar(
  page: Page,
  [width, height]: readonly [number, number],
  letra: number,
): Promise<{ readonly nombre: Locator; readonly pieza: string }> {
  // El dibujo no se levanta: aquí solo se lee.
  await cambiar(page, ['HTMLCanvasElement', 'getContext'], (pedir, tipo, ...orden) =>
    tipo === 'webgl2' ? null : pedir(tipo, ...orden),
  );
  await page.setViewportSize({ width, height });
  await ponerLetra(page, letra);
  await page.goto(`${servidor.origen}/libro/dram/#lam-celda-dram`);
  const lamina = page.locator('.levantable');
  await expect(lamina).toHaveAttribute('data-viva', '');
  const nombre = lamina.locator('.hilo-de-paradas a[data-senala]').filter({ visible: true }).last();
  const pieza = (await nombre.getAttribute('data-senala')) ?? '';
  await lamina.locator(`.relato[data-pieza="${pieza}"]`).evaluate(
    (suyo, { parrafo, cuantos }) => {
      for (let i = 1; i <= cuantos; i += 1) {
        const otro = document.createElement('p');
        otro.textContent = `Párrafo ${String(i)}. ${parrafo}`;
        suyo.append(otro);
      }
      const enlace = document.createElement('a');
      enlace.href = '#';
      enlace.textContent = 'La última palabra.';
      suyo.append(enlace);
    },
    { parrafo: PARRAFO.trim(), cuantos: PARRAFOS },
  );
  await page.evaluate(() => document.fonts.ready);
  return { nombre, pieza };
}

/** Y además lo enseña. */
async function abrir(page: Page, ventana: readonly [number, number], letra: number): Promise<void> {
  const { nombre, pieza } = await preparar(page, ventana, letra);
  await nombre.click();
  await expect(relato(page)).toHaveAttribute('data-pieza', pieza);
}

/** Lo que dice la última línea, si cabe en un renglón sin salirse ni pisarse. Si no, qué le pasa. */
const ultimaLinea = (page: Page): Promise<string> =>
  page.locator('.levantable .linea-de-vuelta').evaluate((linea) => {
    const marco = linea.getBoundingClientRect();
    const trozos = [...linea.children]
      .filter((uno) => getComputedStyle(uno).visibility === 'visible')
      .map((uno) => {
        const letras = document.createRange();
        letras.selectNodeContents(uno);
        return { dice: letras.toString(), caja: letras.getBoundingClientRect() };
      });
    const renglones = Math.round(marco.height / Number.parseFloat(getComputedStyle(linea).lineHeight));
    if (renglones !== 1) return `ocupa ${String(renglones)} renglones`;
    const seSale = trozos.some(({ caja }) => caja.left < marco.left - 1 || caja.right > marco.right + 1);
    if (seSale) return 'se sale por un lado';
    const sePisan = trozos.some(({ caja }, i) => caja.right > (trozos[i + 1]?.caja.left ?? Infinity));
    return sePisan ? 'un trozo pisa a otro' : trozos.map(({ dice }) => dice).join(' · ');
  });

interface Hoja {
  /** El lugar en el texto de cada palabra que se ve. */
  readonly vistas: readonly number[];
  /** Las que se ven a medias, o debajo de la última línea. */
  readonly cortadas: readonly string[];
  readonly todas: number;
}

const leer = (page: Page): Promise<Hoja> =>
  relato(page).evaluate((suyo) => {
    const marco = suyo.getBoundingClientRect();
    const linea = suyo.parentElement?.querySelector('.linea-de-vuelta, .vuelta')?.getBoundingClientRect();
    const suelo =
      linea === undefined || linea.height === 0 ? marco.bottom : Math.min(marco.bottom, linea.top);
    // Quien escucha la página oye también el nombre de cada obra citada, que no se ve y no cuenta aquí.
    const textos = document.createTreeWalker(suyo, NodeFilter.SHOW_ELEMENT | NodeFilter.SHOW_TEXT, (nodo) => {
      if (!(nodo instanceof Element)) return NodeFilter.FILTER_ACCEPT;
      const { display, clipPath } = getComputedStyle(nodo);
      return display === 'none' || clipPath !== 'none' ? NodeFilter.FILTER_REJECT : NodeFilter.FILTER_SKIP;
    });
    const vistas: number[] = [];
    const cortadas: string[] = [];
    let todas = 0;
    for (let nodo = textos.nextNode(); nodo !== null; nodo = textos.nextNode()) {
      for (const { index, 0: palabra } of (nodo.textContent ?? '').matchAll(/\S+/gu)) {
        const rango = document.createRange();
        rango.setStart(nodo, index);
        rango.setEnd(nodo, index + palabra.length);
        // Una palabra partida con guion son dos trozos, y pueden caer en dos hojas.
        const trozos = [...rango.getClientRects()].filter(({ width }) => width > 0);
        const aLaVista = trozos.filter(({ left, right }) => right > marco.left + 1 && left < marco.right - 1);
        if (aLaVista.length > 0 && aLaVista.includes(trozos[0] ?? new DOMRect())) vistas.push(todas);
        if (
          aLaVista.some(
            ({ left, right, top, bottom }) =>
              left < marco.left - 1.5 ||
              right > marco.right + 1.5 ||
              (top + bottom) / 2 > suelo ||
              top < marco.top - 6,
          )
        )
          cortadas.push(palabra);
        todas += 1;
      }
    }
    return { vistas, cortadas, todas };
  });

/** Pulsa «sigue» hasta que se acaba, y devuelve lo que se ha leído en cada hoja. */
async function leerEntero(page: Page): Promise<readonly Hoja[]> {
  const hojas = [await leer(page)];
  while ((await sigue(page).innerText()) === 'sigue') {
    // Si no se llega nunca al final, la prueba lo dice en vez de quedarse pulsando.
    expect(hojas.length, 'no se acaba').toBeLessThan(80);
    await tocar(page, sigue(page));
    hojas.push(await leer(page));
  }
  return hojas;
}

const VENTANAS = [
  [[1366, 768], 100],
  [[1920, 1080], 100],
  [[390, 844], 100],
  [[1366, 768], 200],
  [[390, 844], 200],
  [[844, 390], 100],
] as const;

for (const [ventana, letra] of VENTANAS) {
  const donde = `a ${ventana.join(' × ')}, con la letra al ${String(letra)} %`;

  test(`un relato de muchas hojas se lee entero, y ninguna repite la anterior, ${donde}`, async ({
    page,
  }) => {
    await abrir(page, ventana, letra);
    const hojas = await leerEntero(page);
    const [primera] = hojas;
    expect(hojas.length).toBeGreaterThanOrEqual(3);
    expect(hojas.flatMap(({ cortadas }) => cortadas)).toEqual([]);
    expect(hojas.flatMap(({ vistas }) => vistas)).toEqual(
      Array.from({ length: primera?.todas ?? 0 }, (_, lugar) => lugar),
    );
    await tocar(page, sigue(page));
    expect(await leer(page)).toEqual(primera);
  });

  test(`se sabe en qué hoja se está, y se puede volver atrás hasta la primera, ${donde}`, async ({
    page,
  }) => {
    await abrir(page, ventana, letra);
    await expect(atras(page)).toBeHidden();
    const hojas = await leerEntero(page);
    for (const [lugar, hoja] of [...hojas.entries()].toReversed()) {
      const dice = [
        ...(lugar > 0 ? ['atrás'] : []),
        `${String(lugar + 1)} de ${String(hojas.length)}`,
        lugar === hojas.length - 1 ? 'al principio' : 'sigue',
      ];
      expect(await ultimaLinea(page)).toBe(dice.join(' · '));
      expect(await leer(page)).toEqual(hoja);
      if (lugar > 0) await tocar(page, atras(page));
    }
    await expect(atras(page)).toBeHidden();
  });

  test(`con dos toques seguidos se pasan dos hojas, ${donde}`, async ({ page }) => {
    await abrir(page, ventana, letra);
    const [primera, , tercera] = await leerEntero(page);
    await tocar(page, sigue(page));
    expect(await leer(page)).toEqual(primera);
    await sigue(page).evaluate((boton) => {
      if (!(boton instanceof HTMLElement)) return;
      boton.click();
      boton.click();
    });
    expect(await leer(page)).toEqual(tercera);
    await expect(cuenta(page)).toHaveText(/^3 de /u);
  });
}

test('al girar el teléfono se sigue por donde se iba, en una hoja entera', async ({ page }) => {
  await abrir(page, [390, 844], 100);
  for (let i = 0; i < 4; i += 1) await tocar(page, sigue(page));
  const antes = await leer(page);
  await page.setViewportSize({ width: 844, height: 390 });
  await expect.poll(async () => (await leer(page)).cortadas).toEqual([]);
  // Las hojas son otras, y la que se ve lleva lo primero que se estaba leyendo.
  expect((await leer(page)).vistas).toContain(antes.vistas[0]);
  await page.setViewportSize({ width: 390, height: 844 });
  await expect.poll(() => leer(page)).toEqual(antes);
});

test('al esconderse la barra del navegador caben más líneas, y no se vuelve a la hoja anterior', async ({
  page,
}) => {
  await abrir(page, [390, 790], 100);
  await tocar(page, sigue(page));
  const antes = await leer(page);
  await page.setViewportSize({ width: 390, height: 844 });
  await expect.poll(async () => (await leer(page)).vistas).not.toEqual(antes.vistas);
  await expect(cuenta(page)).toHaveText(/^2 de /u);
  await page.setViewportSize({ width: 390, height: 790 });
  await expect.poll(() => leer(page)).toEqual(antes);
});

test('al agrandar la letra se sigue por la primera palabra que se estaba leyendo', async ({ page }) => {
  await abrir(page, [390, 844], 100);
  for (let i = 0; i < 2; i += 1) await tocar(page, sigue(page));
  const antes = await leer(page);
  await ponerLetra(page, 200);
  await expect.poll(async () => (await leer(page)).vistas.length).toBeLessThan(antes.vistas.length / 2);
  await expect.poll(async () => (await leer(page)).vistas).toContain(antes.vistas[0]);
  await ponerLetra(page, 100);
  await expect.poll(() => leer(page)).toEqual(antes);
});

test.describe('con el dedo', () => {
  test.use({ hasTouch: true, isMobile: true });

  test('debajo de la esquina, «atrás» y «sigue» pasan la hoja del relato, y la punta, la del libro', async ({
    page,
  }) => {
    await abrir(page, [390, 844], 100);
    const lugar = page.locator('[data-aviso]');
    const pagina = (await lugar.textContent()) ?? '';
    expect(pagina).toMatch(/^Página \d+ de/u);
    const conElDedo = async (boton: Locator): Promise<void> => {
      const { x, y, width, height } = (await boton.boundingBox()) ?? new DOMRect();
      const [suX, suY] = [x + width / 2, y + height / 2];
      // Si la esquina dejara de pisarlo, esta prueba no diría nada.
      const encima = await page.evaluate(
        ([a, b]) => document.elementFromPoint(a, b)?.matches('.agarre, .agarre *') ?? false,
        [suX, suY] as const,
      );
      expect(encima, 'la esquina lo pisa').toBe(true);
      await page.touchscreen.tap(suX, suY);
    };
    await conElDedo(sigue(page));
    await expect(cuenta(page)).toHaveText(/^2 de /u);
    await conElDedo(atras(page));
    await expect(cuenta(page)).toHaveText(/^1 de /u);
    // Con la lengüeta de una solapa pasa lo mismo.
    await page.locator('.levantable .linea-de-vuelta').evaluate((linea) => {
      const solapa = document.createElement('details');
      solapa.append(document.createElement('summary'));
      solapa.firstElementChild?.append('Ver');
      linea.append(solapa);
    });
    await conElDedo(page.locator('.linea-de-vuelta summary'));
    await expect(page.locator('.linea-de-vuelta details')).toHaveAttribute('open');
    await expect(lugar).toHaveText(pagina);
    await page.touchscreen.tap(3, 841);
    await expect(lugar).not.toHaveText(pagina);
  });
});

test('con el tabulador se llega a lo que está en la última hoja, y se ve entera', async ({ page }) => {
  await abrir(page, [1366, 768], 100);
  const hojas = await leerEntero(page);
  await tocar(page, sigue(page));
  await relato(page).locator('a').last().focus();
  expect(await leer(page)).toEqual(hojas.at(-1));
  await expect(cuenta(page)).toHaveText(`${String(hojas.length)} de ${String(hojas.length)}`);
});

test('al volver a la primera hoja con el teclado, el foco pasa a «sigue»', async ({ page }) => {
  await abrir(page, [1366, 768], 100);
  await sigue(page).press('Enter');
  await atras(page).press('Enter');
  await expect(cuenta(page)).toHaveText(/^1 de /u);
  await expect(sigue(page)).toBeFocused();
});

test('si los nombres de los casos no dejan sitio para leer, se lee al tocar una pieza', async ({ page }) => {
  const { nombre } = await preparar(page, [390, 844], 100);
  await page.locator('.levantable .casos').evaluate((casos) => {
    for (let i = 1; i <= 14; i += 1) {
      const otro = document.createElement('li');
      otro.textContent = `Un caso con un nombre de cinco palabras, ${String(i)}`;
      casos.append(otro);
    }
  });
  await page.setViewportSize({ width: 844, height: 390 });
  await expect(relato(page)).toBeHidden();
  await expect(sigue(page)).toBeHidden();
  await nombre.evaluate((uno) => {
    if (uno instanceof HTMLElement) uno.click();
  });
  await expect(relato(page)).toBeVisible();
  await expect(cuenta(page)).toBeVisible();
  expect((await leer(page)).cortadas).toEqual([]);
});

test('al pasar a otra pieza se empieza por el principio, y si cabe entera no se dice nada', async ({
  page,
}) => {
  await abrir(page, [1366, 768], 100);
  const [primera] = await leerEntero(page);
  const nombres = page.locator('.levantable .hilo-de-paradas a[data-senala]').filter({ visible: true });
  await nombres.first().click();
  await expect(sigue(page)).toBeHidden();
  await nombres.last().click();
  expect(await leer(page)).toEqual(primera);
  await expect(cuenta(page)).toHaveText(/^1 de /u);
});

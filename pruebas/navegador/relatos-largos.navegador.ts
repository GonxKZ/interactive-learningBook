/**
 * Lo que se cuenta de una pieza puede no caber en su sitio. Entonces sigue en otras hojas, y aquí se leen todas, palabra
 * por palabra: ninguna falta, ninguna sale dos veces y ninguna queda cortada, mida lo que mida la ventana.
 */
import { fileURLToPath } from 'node:url';
import { expect, test } from '@playwright/test';
import type { Locator, Page } from '@playwright/test';
import fc from 'fast-check';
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
    'v1/dram.mdx': [
      PARRAFO,
      '<Lamina id="lam-celda-dram" />',
      ...Array.from({ length: 30 }, () => `${PARRAFO}Se puede [volver a la lámina](#lam-celda-dram).`),
    ].join('\n\n'),
  });
  expect(bien, avisos).toBe(true);
  servidor = await servirCarpeta(
    fileURLToPath(new URL('../../.cache/construccion/relatos-largos/dist/', import.meta.url)),
  );
});
test.afterAll(() => servidor.cerrar());

/** La de la página. Mientras pasa una hoja del libro puede haber otra, copiada en ella. */
const LAMINA = 'main .levantable';
const relato = (page: Page): Locator => page.locator(`${LAMINA} .relato[data-presente]`);
const sigue = (page: Page): Locator => page.locator(`${LAMINA} .vuelta`);
const atras = (page: Page): Locator => page.locator(`${LAMINA} .vuelta-atras`);
const cuenta = (page: Page): Locator => page.locator(`${LAMINA} .linea-de-vuelta span`);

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
  const lamina = page.locator(LAMINA);
  await expect(lamina).toHaveAttribute('data-viva', '');
  const nombre = lamina.locator('.hilo-de-paradas a[data-senala]').filter({ visible: true }).last();
  const pieza = (await nombre.getAttribute('data-senala')) ?? '';
  await lamina.locator(`.relato[data-pieza="${pieza}"]`).evaluate(
    (suyo, { parrafo, cuantos }) => {
      const cita = suyo.querySelector('.ed-f');
      for (let i = 1; i <= cuantos; i += 1) {
        const otro = document.createElement('p');
        otro.append(`Párrafo ${String(i)}. ${parrafo}`, cita?.cloneNode(true) ?? '');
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

/** Empieza un caso con pasos muy largos. Con menos movimiento, los siguientes no pasan solos: se tocan. */
async function abrirUnCaso(page: Page): Promise<void> {
  await preparar(page, [390, 844], 100);
  await page.locator(`${LAMINA} .relato[data-caso-de] [data-paso]`).evaluateAll((pasos, parrafo) => {
    for (const paso of pasos) paso.append(` ${parrafo.repeat(4)}`);
  }, PARRAFO);
  await page.locator(`${LAMINA} .casos a[data-caso]`).first().click();
  await expect(relato(page)).toHaveAttribute('data-en-paso', '');
}

/** Lo que dice la última línea, si cabe en un renglón sin salirse ni pisarse. Si no, qué le pasa. */
const ultimaLinea = (page: Page): Promise<string> =>
  page.locator(`${LAMINA} .linea-de-vuelta`).evaluate((linea) => {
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
  /** El lugar de la primera palabra de lo que tiene el foco, si es algo del texto. */
  readonly enfocada: number | null;
}

const leer = (page: Page): Promise<Hoja> =>
  relato(page).evaluate((suyo) => {
    const marco = suyo.getBoundingClientRect();
    const linea = suyo.parentElement?.querySelector('.linea-de-vuelta, .vuelta')?.getBoundingClientRect();
    const suelo =
      linea === undefined || linea.height === 0 ? marco.bottom : Math.min(marco.bottom, linea.top);
    // Quien escucha la página oye también el nombre de cada obra citada, que no se ve. Y la fuente que se abre cuelga de
    // la palabra que la ha abierto. Nada de eso cuenta aquí.
    const textos = document.createTreeWalker(suyo, NodeFilter.SHOW_ELEMENT | NodeFilter.SHOW_TEXT, (nodo) => {
      if (!(nodo instanceof Element)) return NodeFilter.FILTER_ACCEPT;
      const { display, clipPath } = getComputedStyle(nodo);
      return display === 'none' || clipPath !== 'none' || nodo.matches('[popover]')
        ? NodeFilter.FILTER_REJECT
        : NodeFilter.FILTER_SKIP;
    });
    const vistas: number[] = [];
    const cortadas: string[] = [];
    const foco = document.activeElement;
    let enfocada: number | null = null;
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
        if (foco !== suyo && suyo.contains(foco) && foco?.contains(nodo) === true) enfocada ??= todas;
        todas += 1;
      }
    }
    return { vistas, cortadas, todas, enfocada };
  });

/** Pulsa «sigue» hasta que se acaba, y devuelve lo que se ha leído en cada hoja. */
async function leerEntero(page: Page): Promise<readonly Hoja[]> {
  const hojas = [await leer(page)];
  while ((await sigue(page).innerText()) === 'sigue') {
    // Si no se llega nunca al final, la prueba lo dice en vez de quedarse pulsando.
    const dichas = Number((await cuenta(page).innerText()).split(' de ')[1]);
    expect(hojas.length, 'no se acaba').toBeLessThan(dichas);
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

  test(`si el navegador mueve el texto para enseñar un párrafo, se ve en una hoja entera, ${donde}`, async ({
    page,
  }) => {
    await abrir(page, ventana, letra);
    const { enSuSitio, ensenados } = await page.locator(LAMINA).evaluate(async (lamina) => {
      const suyo = lamina.querySelector('.relato[data-presente]');
      const linea = lamina.querySelector('.linea-de-vuelta span');
      const boton = lamina.querySelector('.vuelta');
      if (suyo === null || linea === null || !(boton instanceof HTMLElement))
        throw new Error('No se está leyendo nada');
      const queSeVe = (): string => `${linea.textContent}, a ${String(Math.round(suyo.scrollLeft))} píxeles`;
      const asoma = (uno: Element): boolean => {
        const { left, right } = suyo.getBoundingClientRect();
        return [...uno.getClientRects()].some((caja) => caja.left > left - 2 && caja.right < right + 2);
      };
      const hojas = Number(linea.textContent.split(' de ')[1]);
      const pasadas = Array.from({ length: hojas }, () => {
        const vista = queSeVe();
        boton.click();
        return vista;
      });
      const parrafos = [...suyo.querySelectorAll('p')];
      const seguidos = [...parrafos, ...parrafos.toReversed()];
      const salteados = parrafos.flatMap((_, i) => parrafos[(i * 37) % parrafos.length] ?? []);
      const vistos: { readonly parrafo: string; readonly seVe: boolean; readonly hoja: string }[] = [];
      // Un lector de pantalla va de uno al siguiente, y unos navegadores lo corren lo justo y otros lo dejan en el centro.
      // Ahí dejan también lo que se busca, que puede estar en cualquier sitio.
      for (const [inline, cuales] of [
        ['nearest', seguidos],
        ['center', seguidos],
        ['center', salteados],
      ] as const)
        for (const parrafo of cuales) {
          if (inline === 'nearest' || !asoma(parrafo)) parrafo.scrollIntoView({ block: 'start', inline });
          for (let i = 0; i < 2; i += 1) await new Promise((listo) => requestAnimationFrame(listo));
          vistos.push({
            parrafo: `${inline}: ${parrafo.textContent.slice(0, 20)}`,
            seVe: asoma(parrafo) && suyo.scrollTop === 0,
            hoja: queSeVe(),
          });
        }
      return { enSuSitio: pasadas, ensenados: vistos };
    });
    expect(new Set(enSuSitio).size).toBeGreaterThanOrEqual(3);
    expect(ensenados.filter(({ seVe, hoja }) => !seVe || !enSuSitio.includes(hoja))).toEqual([]);
  });
}

for (const [ventana, letra] of [
  [[844, 390], 100],
  [[667, 375], 100],
  [[1366, 420], 100],
  [[1366, 768], 200],
] as const)
  test(`con la ventana baja, el dibujo va en una página y lo que se lee en la otra, a ${ventana.join(' × ')} y al ${String(letra)} %`, async ({
    page,
  }) => {
    await abrir(page, ventana, letra);
    const { lomo, dibujo, texto, renglones } = await page.locator(LAMINA).evaluate((lamina) => {
      const suyo = lamina.querySelector('.relato[data-presente]');
      const marco = lamina.closest('.paginas')?.getBoundingClientRect();
      const vista = [...lamina.querySelectorAll('.vista')]
        .map((una) => una.getBoundingClientRect())
        .find(({ width }) => width > 0);
      if (suyo === null || marco === undefined || vista === undefined) throw new Error('No hay lámina');
      const { left, height } = suyo.getBoundingClientRect();
      return {
        lomo: marco.left + marco.width / 2,
        dibujo: vista.right,
        texto: left,
        renglones: height / Number.parseFloat(getComputedStyle(suyo).lineHeight),
      };
    });
    expect(dibujo).toBeLessThan(lomo);
    expect(texto).toBeGreaterThan(lomo);
    expect(renglones).toBeGreaterThan(10);
  });

test('un título no queda partido entre dos hojas', async ({ page }) => {
  for (const [ventana, letra] of VENTANAS) {
    await abrir(page, ventana, letra);
    // Los que no se están leyendo no se ven, pero están colocados igual.
    const partidos = await page
      .locator(LAMINA)
      .evaluate((lamina) =>
        [...lamina.querySelectorAll('.relato :is(h3, h4)')]
          .filter((uno) => new Set([...uno.getClientRects()].map(({ left }) => Math.round(left))).size !== 1)
          .map(({ textContent }) => textContent),
      );
    expect(partidos, `a ${ventana.join(' × ')}, con la letra al ${String(letra)} %`).toEqual([]);
  }
});

/**
 * Qué párrafos y qué pasos se ven, aunque sea en parte. Un paso largo ocupa tres hojas con el teléfono tumbado, y de lo que
 * va partido `toBeInViewport` solo mira el primer trozo.
 */
const asoman = (page: Page): Promise<readonly boolean[]> =>
  relato(page).evaluate((suyo) => {
    const { left, right } = suyo.getBoundingClientRect();
    return [...suyo.querySelectorAll('p, li')].map((uno) =>
      [...uno.getClientRects()].some((caja) => caja.left > left - 2 && caja.right < right + 2),
    );
  });

/** Lo que hace un lector de pantalla con el párrafo al que llega, o el navegador con lo que se busca en la página. */
async function ensenar(page: Page, masAlla: number, inline: ScrollLogicalPosition): Promise<boolean> {
  const seVen = await asoman(page);
  // Tantos después del último que se ve. Al acabarse, se sigue por el principio.
  const lugar = (seVen.lastIndexOf(true) + masAlla) % seVen.length;
  if (seVen[lugar] === true) return false;
  await relato(page).evaluate(
    (suyo, [cual, como]) => {
      suyo.querySelectorAll('p, li')[cual]?.scrollIntoView({ block: 'start', inline: como });
    },
    [lugar, inline] as const,
  );
  await quieto(page);
  expect((await asoman(page))[lugar], `no se ve el trozo ${String(lugar)}`).toBe(true);
  return true;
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

test('la hoja del libro que vuela lleva el relato por donde se iba', async ({ page }) => {
  await abrir(page, [390, 844], 100);
  for (let i = 0; i < 2; i += 1) await tocar(page, sigue(page));
  await quieto(page);
  // Antes de pasar, la lámina vuelve al papel. Allí los nombres le quitan sitio al relato, y lo que se leía puede caer en otra
  // de sus hojas: por eso se mira por dónde iba el del libro al copiarlo, que es lo que lleva apuntado cada copia.
  const enElAire = page.evaluate(async () => {
    const copias = (): readonly Element[] => [...document.querySelectorAll('.vuelo .relato[data-presente]')];
    const corridas = new Map<string, { readonly suya: number; readonly delLibro: number }>();
    while (copias().length === 0) await new Promise((listo) => requestAnimationFrame(listo));
    while (copias().length > 0) {
      for (const copia of copias()) {
        const suya = copia.scrollLeft;
        const delLibro = Number.parseFloat(copia.getAttribute('data-corrido') ?? '0');
        corridas.set([suya, delLibro].join(), { suya, delLibro });
      }
      await new Promise((listo) => requestAnimationFrame(listo));
    }
    return [...corridas.values()];
  });
  await porLaEsquina(page, 'siguiente');
  const vistas = await enElAire;
  expect(vistas.length).toBeGreaterThan(0);
  for (const { suya, delLibro } of vistas) {
    expect(delLibro).toBeGreaterThan(300);
    expect(suya).toBe(delLibro);
  }
});

/** Un teléfono: de pie o tumbado, con la barra del navegador a la vista o no, y con la letra que haya puesto su dueño. */
interface Telefono {
  readonly tumbado: boolean;
  readonly barra: boolean;
  readonly letra: number;
}
const DE_PIE: Telefono = { tumbado: false, barra: false, letra: 100 };

/** Por dónde va quien lee. */
interface Lectura {
  readonly telefono: Telefono;
  /** La última hoja que ha elegido, y con qué teléfono. */
  readonly elegida: { readonly telefono: Telefono; readonly hoja: Hoja };
  /** La palabra que tiene que seguir viendo. */
  readonly palabra: number;
}

/** Lo que queda después de algo que pasa mientras se lee: el teléfono, y si quien lee ha ido a otra hoja. */
interface Despues {
  readonly telefono: Telefono;
  readonly otraHoja?: boolean;
}
type Suceso = (page: Page, telefono: Telefono) => Promise<Despues>;

/**
 * Espera a que nada se mueva y a que la hoja del libro haya caído. Rehacer las páginas tarda varios fotogramas, y a mitad
 * todo parece en su sitio.
 */
const quieto = (page: Page): Promise<void> =>
  page.evaluate(async (lamina) => {
    const comoEsta = (): string => {
      const suyo = document.querySelector(`${lamina} .relato[data-presente]`);
      const { left, width, height } = suyo?.getBoundingClientRect() ?? new DOMRect();
      return [left, width, height, suyo?.scrollLeft, suyo?.scrollWidth].join();
    };
    let [antes, iguales] = ['', 0];
    while (iguales < 12) {
      await new Promise((listo) => requestAnimationFrame(listo));
      const ahora = comoEsta();
      iguales = ahora === antes && document.querySelector('.vuelo') === null ? iguales + 1 : 0;
      antes = ahora;
    }
  }, LAMINA);

async function poner(page: Page, telefono: Telefono): Promise<Telefono> {
  const { tumbado, barra, letra } = telefono;
  await ponerLetra(page, letra);
  await page.setViewportSize(
    tumbado ? { width: 844, height: 390 } : { width: 390, height: barra ? 790 : 844 },
  );
  await quieto(page);
  return telefono;
}

/** Toca por su primera línea lo último de esa clase que se ve en la hoja. Si no hay nada, no hace nada. */
async function tocarElUltimo(page: Page, cuales: string): Promise<boolean> {
  const sitio = await relato(page).evaluate((suyo, selector) => {
    const { left, right } = suyo.getBoundingClientRect();
    const cajas = [...suyo.querySelectorAll(selector)].flatMap((uno) => uno.getClientRects()[0] ?? []);
    const caja = cajas.findLast((una) => una.width > 0 && una.left > left - 1 && una.right < right + 1);
    return caja === undefined ? null : { x: caja.left + caja.width / 2, y: caja.top + caja.height / 2 };
  }, cuales);
  if (sitio !== null) await page.mouse.click(sitio.x, sitio.y);
  return sitio !== null;
}

const fuente = (page: Page): Locator => page.locator('[data-ed-panel]');

/** Mira que aquello a lo que ha ido el foco esté en el relato y se vea, y devuelve su primera palabra. */
async function loEnfocado(page: Page): Promise<number> {
  const { vistas, enfocada } = await leer(page);
  expect(enfocada, 'el foco no está en el relato').not.toBeNull();
  expect(vistas).toContain(enfocada);
  return enfocada ?? NaN;
}

/** Cierra la fuente, y el foco vuelve a su palabra. Si estaba en otra hoja, se va a esa. */
async function cerrarLaFuente(page: Page): Promise<{ readonly otraHoja: boolean }> {
  const { vistas } = await leer(page);
  await page.keyboard.press('Escape');
  await expect(fuente(page)).toBeHidden();
  await quieto(page);
  return { otraHoja: !vistas.includes(await loEnfocado(page)) };
}

/** La página en la que se está, como la oye quien no la ve. */
const laPagina = (page: Page): Locator => page.locator('[data-aviso]');

/** Pasa la hoja del libro por la punta de una esquina. Más arriba, en un teléfono, puede haber algo que se toca. */
async function porLaEsquina(page: Page, paso: 'anterior' | 'siguiente'): Promise<void> {
  const caja = await page.locator(`.agarre[data-paso="${paso}"]`).boundingBox();
  expect(caja, 'no hay hoja que pasar').not.toBeNull();
  if (caja === null) return;
  const x = paso === 'anterior' ? caja.x + 3 : caja.x + caja.width - 3;
  await page.mouse.click(x, caja.y + caja.height - 3);
}

/**
 * Con la hoja del libro ya caída, toca en el pie el nombre de lo que se estaba leyendo. En el papel, los demás nombres
 * dejan menos sitio para leerlo.
 */
async function tocarSuNombre(page: Page): Promise<void> {
  await quieto(page);
  const suyo = await relato(page).evaluate(({ dataset }) => [dataset['pieza'], dataset['casoDe']] as const);
  const [pieza = '', caso = ''] = suyo;
  await page.locator(`${LAMINA} figcaption :is(a[data-senala="${pieza}"], a[data-caso="${caso}"])`).click();
  await quieto(page);
}

/** Va a la página de antes, hace algo allí, vuelve a la lámina y toca otra vez lo que estaba leyendo. */
async function salirYVolver(
  page: Page,
  fuera: () => Promise<unknown> = () => quieto(page),
  salir: () => Promise<void> = () => page.keyboard.press('ArrowLeft'),
): Promise<void> {
  const pagina = (await laPagina(page).textContent()) ?? '';
  await salir();
  await expect(laPagina(page)).not.toHaveText(pagina);
  await fuera();
  await page.evaluate(() => {
    location.hash = 'lam-celda-dram';
  });
  await expect(page.locator(LAMINA)).toBeInViewport({ ratio: 0.9 });
  await tocarSuNombre(page);
}

const PASAR = {
  sigue: async (page, telefono) => {
    const { vistas } = await leer(page);
    const dice = await sigue(page).innerText();
    await tocar(page, sigue(page));
    expect((await leer(page)).vistas[0]).toBe(dice === 'sigue' ? (vistas.at(-1) ?? NaN) + 1 : 0);
    return { telefono, otraHoja: true };
  },
  atrás: async (page, telefono) => {
    if (await atras(page).isHidden()) return { telefono };
    const { vistas } = await leer(page);
    await tocar(page, atras(page));
    expect((await leer(page)).vistas.at(-1)).toBe((vistas[0] ?? NaN) - 1);
    return { telefono, otraHoja: true };
  },
} satisfies Record<string, Suceso>;

/** Lo mueve el navegador, sin que nadie toque nada. */
const SOLO = {
  'un lector de pantalla llega al párrafo siguiente': async (page, telefono) => ({
    telefono,
    otraHoja: await ensenar(page, 1, 'nearest'),
  }),
  'buscar una palabra': async (page, telefono) => ({
    telefono,
    otraHoja: await ensenar(page, 23, 'center'),
  }),
} satisfies Record<string, Suceso>;

const girado = (telefono: Telefono): Telefono => ({ ...telefono, tumbado: !telefono.tumbado });

const CAMBIAR_DE_TAMANO = {
  'girar el teléfono': async (page, telefono) => ({ telefono: await poner(page, girado(telefono)) }),
  'sale o se esconde la barra': async (page, telefono) => ({
    telefono: await poner(page, { ...telefono, barra: !telefono.barra }),
  }),
  'cambiar la letra': async (page, telefono) => ({
    telefono: await poner(page, { ...telefono, letra: telefono.letra === 100 ? 150 : 100 }),
  }),
} satisfies Record<string, Suceso>;

const DE_UNA_PIEZA = {
  ...PASAR,
  ...SOLO,
  ...CAMBIAR_DE_TAMANO,
  'abrir una fuente y cerrarla': async (page, telefono) => {
    if (!(await tocarElUltimo(page, '.ed-f'))) return { telefono };
    await expect(fuente(page)).toBeVisible();
    return { telefono, ...(await cerrarLaFuente(page)) };
  },
  'abrir una fuente, girar y cerrarla': async (page, telefono) => {
    const hay = await tocarElUltimo(page, '.ed-f');
    if (hay) await expect(fuente(page)).toBeVisible();
    const ahora = await poner(page, girado(telefono));
    if (!hay) return { telefono: ahora };
    await expect(fuente(page), 'se ha cerrado al girar').toBeVisible();
    return { telefono: ahora, ...(await cerrarLaFuente(page)) };
  },
  'pasar la página y volver': async (page, telefono) => {
    await salirYVolver(page);
    return { telefono };
  },
  'pasar la página con una fuente abierta, y volver': async (page, telefono) => {
    if (await tocarElUltimo(page, '.ed-f')) await expect(fuente(page)).toBeVisible();
    await salirYVolver(page, undefined, () => porLaEsquina(page, 'anterior'));
    await expect(fuente(page)).toBeHidden();
    return { telefono };
  },
  'pasar la página, girar y volver': async (page, telefono) => {
    await salirYVolver(page, () => poner(page, girado(telefono)));
    return { telefono: girado(telefono) };
  },
  'mirar otra pieza y volver a esta': async (page, telefono) => {
    const nombres = page.locator(`${LAMINA} .hilo-de-paradas a[data-senala]`);
    const suya = (await relato(page).getAttribute('data-pieza')) ?? '';
    await nombres.filter({ visible: true }).first().click();
    await nombres.and(page.locator(`[data-senala="${suya}"]`)).click();
    await quieto(page);
    expect((await leer(page)).vistas[0]).toBe(0);
    return { telefono, otraHoja: true };
  },
} satisfies Record<string, Suceso>;

const DE_UN_CASO = {
  ...PASAR,
  ...SOLO,
  ...CAMBIAR_DE_TAMANO,
  'tocar un paso': async (page, telefono) => {
    if (!(await tocarElUltimo(page, '[data-paso]'))) return { telefono };
    await loEnfocado(page);
    return { telefono, otraHoja: true };
  },
  // Al tocarlo otra vez, el caso empieza por su primer paso.
  'pasar la página y volver': async (page, telefono) => {
    await salirYVolver(page);
    expect((await leer(page)).vistas).toContain(0);
    return { telefono, otraHoja: true };
  },
} satisfies Record<string, Suceso>;

/** Mira que la hoja esté entera, que sea la que dice la última línea y que en ella siga lo que se estaba leyendo. */
async function sigueAhi(
  page: Page,
  { elegida, palabra }: Lectura,
  { telefono, otraHoja = false }: Despues,
): Promise<Lectura> {
  const vista = await leer(page);
  const { vistas, enfocada } = vista;
  expect(vista.cortadas).toEqual([]);
  const [cual, cuantas] = (await cuenta(page).innerText()).split(' de ').map(Number);
  expect([cual === 1, cual === cuantas]).toEqual([vistas[0] === 0, vistas.at(-1) === vista.todas - 1]);
  if (otraHoja) {
    // Lo enfocado puede haberse quedado en otra hoja: entonces se sigue por el principio de esta.
    const suya = enfocada !== null && vistas.includes(enfocada) ? enfocada : vistas[0];
    return { telefono, elegida: { telefono, hoja: vista }, palabra: suya ?? NaN };
  }
  const { tumbado, letra, barra } = elegida.telefono;
  const soloLineas = telefono.tumbado === tumbado && telefono.letra === letra;
  if (soloLineas && telefono.barra === barra) expect(vistas).toEqual(elegida.hoja.vistas);
  // De la palabra que empezaba la hoja puede haberse quedado en la de antes el primer trozo, con su guion. Y con unas
  // líneas más o menos, la palabra entera: entonces se ve casi todo lo demás.
  const sigue = vistas.includes(palabra) || vistas.includes(palabra - 1);
  expect(
    sigue || (soloLineas && vistas.some((una) => elegida.hoja.vistas.includes(una))),
    `se iba por la palabra ${String(palabra)} y se ven de la ${String(vistas[0])} a la ${String(vistas.at(-1))}`,
  ).toBe(true);
  return { telefono, elegida, palabra };
}

test('con una fuente abierta se gira, se pasa la página, se vuelve y se gira otra vez, y se sigue en la misma hoja', async ({
  page,
}) => {
  await abrir(page, [390, 844], 100);
  await tocar(page, sigue(page));
  const antes = await leer(page);
  expect(await tocarElUltimo(page, '.ed-f')).toBe(true);
  await expect(fuente(page)).toBeVisible();
  await poner(page, girado(DE_PIE));
  // Sigue abierta, y detrás de ella, lo que se estaba leyendo.
  await expect(fuente(page)).toBeVisible();
  const tumbado = await leer(page);
  expect(tumbado.vistas).toContain(antes.vistas[0]);
  // Al tocar la esquina, la fuente se cierra y la hoja del libro pasa volando.
  const pagina = (await laPagina(page).textContent()) ?? '';
  await porLaEsquina(page, 'anterior');
  await expect(laPagina(page)).not.toHaveText(pagina);
  await expect(fuente(page)).toBeHidden();
  await porLaEsquina(page, 'siguiente');
  await expect(laPagina(page)).toHaveText(pagina);
  await tocarSuNombre(page);
  expect((await leer(page)).vistas).toEqual(tumbado.vistas);
  await poner(page, DE_PIE);
  expect((await leer(page)).vistas).toEqual(antes.vistas);
});

const LECTURAS: readonly {
  readonly que: string;
  readonly abrirlo: (page: Page) => Promise<void>;
  readonly primero: string;
  readonly sucesos: Readonly<Record<string, Suceso>>;
  /** Lo que ha pedido quien lee en su sistema. Con el movimiento normal, un caso pasa solo de un paso al siguiente. */
  readonly movimientos: readonly ('reduce' | 'no-preference')[];
}[] = [
  {
    que: 'el relato de una pieza',
    abrirlo: (page) => abrir(page, [390, 844], 100),
    primero: 'sigue',
    sucesos: DE_UNA_PIEZA,
    movimientos: ['reduce', 'no-preference'],
  },
  {
    que: 'un caso, paso a paso',
    abrirlo: abrirUnCaso,
    primero: 'tocar un paso',
    sucesos: DE_UN_CASO,
    movimientos: ['reduce'],
  },
];

for (const { que, abrirlo, primero, sucesos, movimientos } of LECTURAS)
  for (const semilla of [1, 2, 3])
    test(`leyendo ${que}, pase lo que pase se sigue por donde se iba (${String(semilla)})`, async ({
      context,
    }) => {
      test.setTimeout(400_000);
      const nombres = Object.keys(sucesos);
      await fc.assert(
        fc.asyncProperty(
          // Lo que más se hace es pasar la hoja. Así se llega lejos del principio, que es donde cuesta volver.
          fc.array(fc.constantFrom('sigue', 'sigue', ...nombres), { minLength: 3, maxLength: 9 }),
          fc.constantFrom(...movimientos),
          async (seguidos, reducedMotion) => {
            const page = await context.newPage();
            await page.emulateMedia({ reducedMotion });
            await abrirlo(page);
            await quieto(page);
            const hoja = await leer(page);
            let lectura: Lectura = { telefono: DE_PIE, elegida: { telefono: DE_PIE, hoja }, palabra: 0 };
            for (const nombre of [primero, ...seguidos]) {
              const { telefono } = lectura;
              const despues = (await sucesos[nombre]?.(page, telefono)) ?? { telefono };
              lectura = await sigueAhi(page, lectura, despues);
            }
            await page.close();
          },
        ),
        {
          seed: semilla,
          numRuns: 6,
          // Si falla, busca la mezcla más corta que falla, y hay que dejarle tiempo para decirla.
          plugins: [fc.interruptAfterTimeLimit(300_000, { failOnInterrupt: true })],
        },
      );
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
    // Si estuviera desactivado no haría nada, y entonces se pasa la del libro.
    await sigue(page).evaluate((boton) => boton.toggleAttribute('disabled', true));
    await conElDedo(sigue(page));
    await expect(lugar).not.toHaveText(pagina);
    await page.touchscreen.tap(3, 841);
    await expect(lugar).toHaveText(pagina);
    // Con la lengüeta de una solapa pasa lo mismo que con un botón.
    await page.locator(`${LAMINA} .linea-de-vuelta`).evaluate((linea) => {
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

  test('al deslizar el dedo por el relato se pasa la página, como en el resto del libro', async ({
    page,
  }) => {
    await abrir(page, [390, 844], 100);
    const pagina = (await laPagina(page).textContent()) ?? '';
    const caja = await relato(page).boundingBox();
    expect(caja).not.toBeNull();
    if (caja === null) return;
    const chrome = await page.context().newCDPSession(page);
    const enElRelato = (lado: number) => [
      { x: caja.x + lado * caja.width, y: caja.y + caja.height / 2, id: 0 },
    ];
    await chrome.send('Input.dispatchTouchEvent', { type: 'touchStart', touchPoints: enElRelato(0.2) });
    for (const lado of [0.3, 0.4, 0.5, 0.6, 0.7, 0.8])
      await chrome.send('Input.dispatchTouchEvent', { type: 'touchMove', touchPoints: enElRelato(lado) });
    await chrome.send('Input.dispatchTouchEvent', { type: 'touchEnd', touchPoints: [] });
    await expect(laPagina(page)).not.toHaveText(pagina);
  });
});

test('con el tabulador se llega a lo que está en la última hoja, y se ve entera', async ({ page }) => {
  await abrir(page, [1366, 768], 100);
  const hojas = await leerEntero(page);
  await tocar(page, sigue(page));
  await relato(page).locator('a').last().focus();
  expect((await leer(page)).vistas).toEqual(hojas.at(-1)?.vistas);
  await expect(cuenta(page)).toHaveText(`${String(hojas.length)} de ${String(hojas.length)}`);
});

test('al cerrar una fuente del relato, las flechas pasan la página', async ({ page }) => {
  await abrir(page, [1366, 768], 100);
  expect(await tocarElUltimo(page, '.ed-f')).toBe(true);
  await expect(fuente(page)).toBeVisible();
  await cerrarLaFuente(page);
  const pagina = (await laPagina(page).textContent()) ?? '';
  await page.keyboard.press('ArrowLeft');
  await expect(laPagina(page)).not.toHaveText(pagina);
});

test('las hojas tapadas de una lámina no se llevan el tabulador desde otra página', async ({ page }) => {
  await abrir(page, [390, 844], 100);
  const deLaLamina = (await laPagina(page).textContent()) ?? '';
  await page.keyboard.press('ArrowRight');
  await expect(laPagina(page)).not.toHaveText(deLaLamina);
  const pagina = (await laPagina(page).textContent()) ?? '';
  await page.keyboard.press('Tab');
  await expect(page.locator('.paginas > p a:focus')).toBeInViewport();
  await expect(laPagina(page)).toHaveText(pagina);
});

for (const ventana of [
  [390, 844],
  [844, 390],
  [768, 1024],
  [1366, 768],
] as const)
  test(`el tabulador va siempre a algo que se ve, a ${ventana.join(' × ')}`, async ({ page }) => {
    await preparar(page, ventana, 100);
    // Se llega pasando hojas, y no hay nada enfocado.
    await expect(page.locator(':focus')).toHaveCount(0);
    await page.keyboard.press('Tab');
    await expect(page.locator(`${LAMINA} :focus`)).toBeInViewport();
    await page.evaluate(() => {
      if (document.activeElement instanceof HTMLElement) document.activeElement.blur();
    });
    const deLaLamina = (await laPagina(page).textContent()) ?? '';
    await page.keyboard.press('ArrowRight');
    await expect(laPagina(page)).not.toHaveText(deLaLamina);
    // Con mayúsculas, a lo último de antes. Los relatos que no se están leyendo también tienen enlaces, y no se ven.
    await page.keyboard.press('Shift+Tab');
    await expect(page.locator('main :focus')).toBeInViewport();
    await expect(laPagina(page)).toHaveText(deLaLamina);
  });

test('si lo que se busca está en una lámina, el libro va a su página, y ella, a su hoja', async ({
  page,
}) => {
  await preparar(page, [1366, 768], 100);
  await relato(page).evaluate((suyo, parrafo) => {
    for (let i = 0; i < 60; i += 1) {
      const otro = document.createElement('p');
      otro.append(parrafo);
      suyo.append(otro);
    }
  }, PARRAFO);
  const deLaLamina = (await laPagina(page).textContent()) ?? '';
  await page.keyboard.press('ArrowRight');
  await expect(laPagina(page)).not.toHaveText(deLaLamina);
  const buscado = relato(page).locator('p').nth(-20);
  await expect(buscado).not.toBeInViewport();
  await buscado.evaluate((uno) => {
    uno.scrollIntoView({ block: 'center', inline: 'center' });
  });
  await expect(laPagina(page)).toHaveText(deLaLamina);
  await quieto(page);
  await expect(buscado).toBeInViewport();
  await expect(cuenta(page)).not.toHaveText(/^1 de /u);
  expect((await leer(page)).cortadas).toEqual([]);
});

test('al elegir texto con el ratón y salirse de la hoja, se sigue en ella', async ({ page }) => {
  await abrir(page, [1366, 768], 100);
  await tocar(page, sigue(page));
  const antes = await leer(page);
  const caja = await relato(page).boundingBox();
  expect(caja).not.toBeNull();
  if (caja === null) return;
  const [derecha, enMedio] = [caja.x + caja.width, caja.y + caja.height / 2];
  await page.mouse.move(derecha - 60, enMedio);
  await page.mouse.down();
  await page.mouse.move(derecha + 30, enMedio, { steps: 6 });
  await quieto(page);
  expect((await leer(page)).vistas).toEqual(antes.vistas);
  await page.mouse.up();
  await quieto(page);
  expect((await leer(page)).vistas).toEqual(antes.vistas);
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
  await page.locator(`${LAMINA} .casos`).evaluate((casos) => {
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
  const nombres = page.locator(`${LAMINA} .hilo-de-paradas a[data-senala]`).filter({ visible: true });
  const otra = (await nombres.first().getAttribute('data-senala')) ?? '';
  // Lo que cuenta la lámina puede no caber en una hoja. Con el nombre y un párrafo sobra sitio.
  await page.locator(`${LAMINA} .relato[data-pieza="${otra}"]`).evaluate((suyo) => {
    suyo.replaceChildren(...[...suyo.children].slice(0, 2));
  });
  await nombres.first().click();
  await expect(sigue(page)).toBeHidden();
  await nombres.last().click();
  expect(await leer(page)).toEqual(primera);
  await expect(cuenta(page)).toHaveText(/^1 de /u);
});

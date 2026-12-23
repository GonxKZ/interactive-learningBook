/**
 * Cada gesto avanza una hoja, también al llegar a una página sin letras. Una lámina más alta que la página deja en blanco
 * la primera en la que cae, y ahí el libro no tiene una letra por la que acordarse de dónde está. Como se recompone cada
 * vez que llega una letra nueva, volvía al principio de la lámina: ocho toques seguidos y siempre la misma página.
 */
import { existsSync, readdirSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { expect, test } from '@playwright/test';
import type { Browser, Page } from '@playwright/test';
import { servirCarpeta } from '#herramientas/auditoria/navegador/servidor.ts';
import type { Servidor } from '#herramientas/auditoria/navegador/servidor.ts';
import { construir } from '../construccion/construir.ts';

const RAIZ = new URL('../../', import.meta.url);
const PARRAFO =
  'Cuando ejecutas un programa, el sistema operativo le prepara una zona de memoria propia y le deja correr hasta que el reloj lo interrumpe. Después le toca a otro.';
/** Lo de dentro no se puede partir y no cabe en una página con el margen de fuera: baja entero y deja la hoja vacía. */
const LAMINA = `<figure>
  <div style="padding-block: 1rem; background: var(--papel-elevado)">
    <div style="block-size: 130vh; contain: size; break-inside: avoid">Lo de dentro.</div>
  </div>
</figure>`;
const CAPITULO = [PARRAFO, PARRAFO, LAMINA, PARRAFO, PARRAFO].join('\n\n');

const TAMANOS = [
  [320, 640],
  [390, 844],
  [768, 1024],
  [1366, 768],
] as const;

async function abrir(
  navegador: Browser,
  ancho: number,
  alto: number,
  movimiento: 'no-preference' | 'reduce',
  { origen, capitulo }: { readonly origen: string; readonly capitulo: string },
): Promise<Page> {
  const contexto = await navegador.newContext({
    viewport: { width: ancho, height: alto },
    reducedMotion: movimiento,
    hasTouch: true,
  });
  const pagina = await contexto.newPage();
  await pagina.goto(`${origen}/libro/${capitulo}/`);
  await pagina.evaluate(() => document.fonts.ready);
  await expect(pagina.locator('[data-libro]')).toHaveAttribute('data-abierto', '');
  return pagina;
}

/** El número de la página que se ve, el de la última y cuántas se ven a la vez. */
const dondeEsta = (pagina: Page) =>
  pagina.evaluate(() => {
    const [cual = 0, total = 0] = (
      document.querySelector('[data-aviso]')?.textContent.match(/\d+/gu) ?? []
    ).map(Number);
    const libro = document.querySelector('[data-libro]');
    if (libro === null) throw new Error('No hay libro');
    return { cual, total, hojas: Number(getComputedStyle(libro).getPropertyValue('--hojas')) };
  });

/** Qué páginas del capítulo no tienen ni una letra y cuál es la primera que se ve. La primera de todas es la 0. */
const enBlanco = (pagina: Page) =>
  pagina.evaluate(() => {
    const paginas = document.querySelector('.paginas');
    const libro = document.querySelector('[data-libro]');
    if (paginas === null || libro === null) throw new Error('No hay libro');
    const hojas = Number(getComputedStyle(libro).getPropertyValue('--hojas'));
    const ancho = paginas.clientWidth / hojas;
    const inicio = paginas.getBoundingClientRect().left - paginas.scrollLeft;
    const conLetras = new Set<number>();
    const tramo = document.createRange();
    const textos = document.createTreeWalker(paginas, NodeFilter.SHOW_TEXT);
    while (textos.nextNode() !== null) {
      if (textos.currentNode.textContent?.trim() === '') continue;
      tramo.selectNodeContents(textos.currentNode);
      // El texto que no cabe en una lámina queda tapado a su derecha, a la altura de otra página: vale la lámina.
      const caja = textos.currentNode.parentElement?.closest('[data-caja]') ?? tramo;
      for (const { left, right, width } of caja.getClientRects()) {
        if (width === 0) continue;
        for (let cual = Math.floor((left - inicio) / ancho); cual * ancho < right - inicio - 1; cual += 1)
          conLetras.add(cual);
      }
    }
    const total = Math.round(paginas.scrollWidth / ancho);
    return {
      hojas,
      blancas: Array.from({ length: total }, (_, cual) => cual).filter((cual) => !conLetras.has(cual)),
      primera: Math.round(paginas.scrollLeft / ancho),
    };
  });

/** Lo que hace el navegador cada vez que acaba de cargar una letra, y con ello el libro. */
const llegaUnaLetra = (pagina: Page): Promise<void> =>
  pagina.evaluate(async () => {
    document.fonts.dispatchEvent(new Event('loadingdone'));
    for (let cuadro = 0; cuadro < 2; cuadro += 1) await new Promise(requestAnimationFrame);
  });

/** Las tres maneras de pasar la hoja. 1 es hacia delante, y −1, hacia atrás. */
async function gestosDe(pagina: Page, ancho: number, alto: number) {
  const chrome = await pagina.context().newCDPSession(pagina);
  const dedo = (type: 'touchStart' | 'touchMove' | 'touchEnd', x: number): Promise<unknown> =>
    chrome.send('Input.dispatchTouchEvent', {
      type,
      touchPoints: type === 'touchEnd' ? [] : [{ x, y: alto / 2 }],
    });
  const boton = (sentido: 1 | -1) =>
    pagina.locator(`.agarre[data-paso="${sentido === 1 ? 'siguiente' : 'anterior'}"]`);
  return {
    'con un toque en la esquina': (sentido: 1 | -1) => boton(sentido).tap(),
    'con las flechas': (sentido: 1 | -1) => pagina.keyboard.press(sentido === 1 ? 'ArrowRight' : 'ArrowLeft'),
    'arrastrando con el dedo': async (sentido: 1 | -1) => {
      const [de, a] = sentido === 1 ? [0.85 * ancho, 0.1 * ancho] : [0.15 * ancho, 0.9 * ancho];
      await dedo('touchStart', de);
      for (let paso = 1; paso <= 10; paso += 1) await dedo('touchMove', de + ((a - de) * paso) / 10);
      await dedo('touchEnd', a);
    },
  };
}

let servidor: Servidor;
test.describe('en un capítulo con una lámina más alta que la página', () => {
  test.describe.configure({ mode: 'default' });
  test.beforeAll(async () => {
    test.setTimeout(240_000);
    const { bien, avisos } = await construir('paginas-sin-texto', { 'v2/procesos.mdx': CAPITULO });
    expect(bien, avisos).toBe(true);
    servidor = await servirCarpeta(
      fileURLToPath(new URL('.cache/construccion/paginas-sin-texto/dist/', RAIZ)),
    );
  });
  test.afterAll(() => servidor.cerrar());
  const donde = () => ({ origen: servidor.origen, capitulo: 'procesos' });

  for (const [ancho, alto] of TAMANOS) {
    for (const movimiento of ['no-preference', 'reduce'] as const) {
      test(`a ${ancho} × ${alto}, con el movimiento ${movimiento === 'reduce' ? 'reducido' : 'normal'}, cada gesto pasa una hoja`, async ({
        browser,
      }) => {
        test.setTimeout(150_000);
        const pagina = await abrir(browser, ancho, alto, movimiento, donde());
        const gestos = await gestosDe(pagina, ancho, alto);
        const { cual: primera, total, hojas } = await dondeEsta(pagina);
        expect((await enBlanco(pagina)).blancas, 'hay una página en blanco').not.toEqual([]);
        for (const [nombre, pasar] of Object.entries(gestos)) {
          for (const sentido of [1, -1] as const) {
            const ultima = sentido === 1 ? primera + hojas * Math.floor((total - primera) / hojas) : primera;
            for (let toca = (await dondeEsta(pagina)).cual; toca !== ultima; toca += sentido * hojas) {
              await pasar(sentido);
              await expect(pagina.locator('.vuelo')).toHaveCount(0);
              await llegaUnaLetra(pagina);
              expect((await dondeEsta(pagina)).cual, `${nombre}, desde la ${toca}`).toBe(
                toca + sentido * hojas,
              );
            }
          }
        }
        await pagina.context().close();
      });
    }
  }

  test('al girar el teléfono en una página en blanco se sigue por la lámina, y no por otro sitio', async ({
    browser,
  }) => {
    const pagina = await abrir(browser, 390, 844, 'reduce', donde());
    const todoEnBlanco = async (): Promise<boolean> => {
      const { blancas, primera, hojas } = await enBlanco(pagina);
      return Array.from({ length: hojas }, (_, lugar) => primera + lugar).every((cual) =>
        blancas.includes(cual),
      );
    };
    for (let vuelta = 0; vuelta < 20 && !(await todoEnBlanco()); vuelta += 1) {
      await pagina.keyboard.press('ArrowRight');
    }
    expect(await todoEnBlanco()).toBe(true);
    for (const [width, height] of [
      [844, 390],
      [390, 844],
    ] as const) {
      await pagina.setViewportSize({ width, height });
      await expect
        .poll(() =>
          pagina.locator('.paginas figure').evaluate((lamina) => {
            const libro = document.querySelector('.hojas')?.getBoundingClientRect();
            return [...lamina.getClientRects()].some(
              ({ left, right }) => libro !== undefined && left < libro.right && right > libro.left,
            );
          }),
        )
        .toBe(true);
    }
    await pagina.context().close();
  });
});

/** El libro que se publica. En la integración continua ya está construido; en un equipo, si se ha construido. */
const SITIO = fileURLToPath(new URL('dist/', RAIZ));
const CONSTRUIDO = existsSync(`${SITIO}libro`);
const CAPITULOS = CONSTRUIDO ? readdirSync(`${SITIO}libro`) : [];
/** Con `LIBRO_A_TODOS_LOS_ANCHOS=1` se recorre también a los demás: tarda varios minutos. */
const ANCHOS_DEL_LIBRO =
  process.env['LIBRO_A_TODOS_LOS_ANCHOS'] === undefined ? ([[390, 844]] as const) : TAMANOS;

/** Cada cuántas hojas llega una letra nueva, además de en las páginas sin letras y en las de al lado. */
const UNA_DE_CADA = 10;

test.describe('en el libro entero', () => {
  let publicado: Servidor;
  test.beforeAll(async () => {
    publicado = await servirCarpeta(SITIO);
  });
  test.afterAll(() => publicado.cerrar());
  test.skip(!CONSTRUIDO && process.env['CI'] === undefined, 'El sitio no está construido: pnpm build');

  test('hay capítulos que recorrer', () => {
    expect(CAPITULOS.length).toBeGreaterThan(40);
  });

  for (const capitulo of CAPITULOS) {
    for (const [ancho, alto] of ANCHOS_DEL_LIBRO) {
      test(`en «${capitulo}», a ${ancho} × ${alto}, se llega a la última página sin repetir ninguna`, async ({
        browser,
      }) => {
        test.setTimeout(90_000);
        const pagina = await abrir(browser, ancho, alto, 'reduce', { origen: publicado.origen, capitulo });
        const { blancas } = await enBlanco(pagina);
        const { numeros, total, hojas } = await pagina.evaluate(
          async ({ sinLetras, unaDeCada }) => {
            const libro = document.querySelector('[data-libro]');
            const aviso = document.querySelector('[data-aviso]');
            const paginas = document.querySelector('.paginas');
            if (libro === null || aviso === null || paginas === null) throw new Error('No hay libro');
            const hojas = Number(getComputedStyle(libro).getPropertyValue('--hojas'));
            const leer = () => {
              const [cual = 0, total = 0] = (aviso.textContent.match(/\d+/gu) ?? []).map(Number);
              return { cual, total };
            };
            const cuadro = (): Promise<unknown> => new Promise(requestAnimationFrame);
            /** Componer el capítulo entero es lo que tarda: solo donde el libro no tiene una letra que recordar, y al lado. */
            const conviene = (vez: number): boolean => {
              const aqui = Math.round((paginas.scrollLeft / paginas.clientWidth) * hojas);
              const cerca = sinLetras.some((blanca) => blanca >= aqui - hojas && blanca < aqui + 2 * hojas);
              return cerca || vez % unaDeCada === 0;
            };
            const numeros = [leer().cual];
            // Al pasar de la última se sale del capítulo.
            for (
              let { cual, total } = leer();
              cual + hojas <= total && numeros.length <= total;
              { cual, total } = leer()
            ) {
              document.dispatchEvent(new KeyboardEvent('keydown', { key: 'ArrowRight', bubbles: true }));
              if (leer().cual === cual) await cuadro();
              if (conviene(numeros.length)) {
                document.fonts.dispatchEvent(new Event('loadingdone'));
                await cuadro();
                await cuadro();
              }
              numeros.push(leer().cual);
            }
            return { numeros, hojas, total: leer().total };
          },
          { sinLetras: blancas, unaDeCada: UNA_DE_CADA },
        );
        const [primera = 0] = numeros;
        expect(numeros).toEqual(numeros.map((_, vez) => primera + vez * hojas));
        expect((numeros.at(-1) ?? 0) + hojas).toBeGreaterThan(total);
        await pagina.context().close();
      });
    }
  }
});

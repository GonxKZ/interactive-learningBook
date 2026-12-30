/**
 * Una lámina ocupa el libro abierto, así que se lleva al principio de un pliego y el texto de detrás pasa a llenar las páginas
 * de antes. Se componen capítulos al azar, con títulos, párrafos y listados, en columnas de verdad: el texto se lee en el
 * mismo orden, nadie se queda sin lo que va con él y no sobra sitio donde aún cabía texto.
 */
import { expect, test } from '@playwright/test';
import type { Page } from '@playwright/test';
import fc from 'fast-check';
import { abrirConModulos } from './modulos.ts';

/** Un título, un párrafo de tantas palabras o un párrafo que presenta un listado de tantas líneas. */
type Bloque =
  | { readonly que: 'titulo' }
  | { readonly que: 'parrafo'; readonly palabras: number }
  | {
      readonly que: 'listado';
      readonly palabras: number;
      readonly lineas: number;
      readonly entero: boolean;
    };

interface Trozo {
  readonly etiqueta: string;
  readonly texto: string;
  readonly renglones: number;
  /** Si va con lo que tiene detrás. */
  readonly pegado: boolean;
  /** Si es la primera mitad de un párrafo partido, o la segunda. */
  readonly mitad: 'primera' | 'segunda' | null;
}

interface Compuesto {
  readonly escrito: string;
  readonly leido: string;
  readonly laminaALaIzquierda: boolean;
  /** Cuando no hay texto para llenar un pliego se deja una página en blanco. */
  readonly enBlanco: boolean;
  /** Lo que se lee justo antes de la lámina y justo después. */
  readonly antes: Trozo | null;
  readonly detras: Trozo | null;
  /** Los renglones que caben todavía en la página de antes. */
  readonly libres: number;
}

declare global {
  interface Window {
    componer: (html: string, hojas: number) => Compuesto;
  }
}

const RENGLON = 25;
/** Una hoja de veinte renglones. Todo mide un número entero de ellos, para que las cuentas salgan justas. */
const PAGINA = `
  <style>
    * { margin: 0; }
    main {
      position: relative; box-sizing: border-box; block-size: 540px; padding: 20px; overflow: hidden;
      column-width: 360px; column-gap: 40px; column-fill: auto; font: 16px / ${String(RENGLON)}px serif;
    }
    main > * { font: inherit; }
    p { orphans: 2; widows: 2; }
    h2, p:has(+ pre) { break-after: avoid; }
    pre { orphans: 3; widows: 3; }
    pre[data-entero] { break-inside: avoid; }
    .levantable, .otra-mitad { block-size: 500px; break-before: column; break-inside: avoid; break-after: column; }
  </style>
  <main class="paginas"></main>
  <script type="module">
    import { vaConElSiguiente } from '#ui/armazon/calco.ts';
    import { ponerEnSuPliego } from '#ui/libro/en-su-pliego.ts';
    let paginas = document.querySelector('main');
    const altura = (uno) => [...uno.getClientRects()].reduce((suma, { height }) => suma + height, 0);
    const texto = (unos) => unos.map(({ textContent }) => textContent).join(' ').replace(/\\s+/g, ' ').trim();
    const deTexto = () => [...paginas.children].filter((uno) => uno.matches('p, h2, pre'));
    const ver = (uno) => uno === undefined ? null : {
      etiqueta: uno.tagName,
      texto: uno.textContent,
      renglones: Math.round(altura(uno) / ${String(RENGLON)}),
      pegado: vaConElSiguiente(uno),
      mitad: 'partido' in uno.dataset ? 'primera' : 'sigue' in uno.dataset ? 'segunda' : null,
    };
    globalThis.componer = (html, hojas) => {
      // Otras páginas cada vez: de las que ya ha compuesto, el libro recuerda cómo quedaron.
      const nuevas = paginas.cloneNode(false);
      paginas.replaceWith(nuevas);
      paginas = nuevas;
      paginas.style.inlineSize = String(400 * hojas) + 'px';
      paginas.innerHTML = html;
      const escrito = texto(deTexto());
      ponerEnSuPliego(paginas, 400, hojas);
      const lamina = paginas.querySelector('.levantable');
      const cual = Math.floor((lamina.getBoundingClientRect().left - paginas.getBoundingClientRect().left) / 400);
      const vieneAntes = (uno) => (lamina.compareDocumentPosition(uno) & Node.DOCUMENT_POSITION_PRECEDING) !== 0;
      const antes = deTexto().findLast(vieneAntes);
      const fin = antes === undefined ? 0 : [...antes.getClientRects()].at(-1).bottom;
      return {
        escrito,
        leido: texto(deTexto()),
        laminaALaIzquierda: cual % hojas === 0,
        enBlanco: paginas.querySelector('[data-en-blanco]') !== null,
        antes: ver(antes),
        detras: ver(deTexto().find((uno) => !vieneAntes(uno))),
        libres: Math.floor((paginas.getBoundingClientRect().bottom - 20 - fin) / ${String(RENGLON)}),
      };
    };
    document.body.dataset.listo = '';
  </script>`;

const bloque: fc.Arbitrary<Bloque> = fc.oneof(
  { arbitrary: fc.constant({ que: 'titulo' } as const), weight: 1 },
  {
    arbitrary: fc.record({ que: fc.constant('parrafo' as const), palabras: fc.integer({ min: 1, max: 90 }) }),
    weight: 4,
  },
  {
    arbitrary: fc.record({
      que: fc.constant('listado' as const),
      palabras: fc.integer({ min: 4, max: 60 }),
      lineas: fc.integer({ min: 1, max: 16 }),
      entero: fc.boolean(),
    }),
    weight: 2,
  },
);

function escribir(bloques: readonly Bloque[], donde: number): string {
  let van = 0;
  const decir = (cuantas: number): string =>
    Array.from({ length: cuantas }, () => `palabra${String((van += 1))}`).join(' ');
  const suyos = bloques.map((uno) => {
    if (uno.que === 'titulo') return `<h2>${decir(2)}</h2>`;
    if (uno.que === 'parrafo') return `<p>${decir(uno.palabras)}.</p>`;
    const lineas = Array.from({ length: uno.lineas }, () => decir(1)).join('\n');
    return `<p>${decir(uno.palabras)}:</p><pre${uno.entero ? ' data-entero' : ''}>${lineas}</pre>`;
  });
  return [
    ...suyos.slice(0, donde),
    '<div class="levantable"></div><div class="otra-mitad"></div>',
    ...suyos.slice(donde),
  ].join('');
}

const abrir = async (page: Page): Promise<void> => {
  await abrirConModulos(page, PAGINA);
  await expect(page.locator('body')).toHaveAttribute('data-listo', '');
};
const componer = (page: Page, html: string, hojas: number): Promise<Compuesto> =>
  page.evaluate(([uno, cuantas]) => window.componer(uno, cuantas), [html, hojas] as const);

for (const [libro, hojas] of [
  ['el libro abierto', 2],
  ['un teléfono', 1],
] as const)
  test(`en ${libro}, la lámina no separa lo que va junto ni deja sitio donde cabía texto`, async ({
    page,
  }) => {
    await abrir(page);
    let partidos = 0;
    await fc.assert(
      fc.asyncProperty(
        fc.array(bloque, { minLength: 4, maxLength: 24 }),
        fc.nat({ max: 23 }),
        async (bloques, sitio) => {
          const html = escribir(bloques, 1 + (sitio % (bloques.length - 1)));
          const { escrito, leido, laminaALaIzquierda, enBlanco, antes, detras, libres } = await componer(
            page,
            html,
            hojas,
          );
          expect(leido).toBe(escrito);
          expect(laminaALaIzquierda).toBe(true);
          // Sin texto que llene la página de antes, la lámina se queda detrás de lo que haya.
          if (enBlanco || antes === null || detras === null) return;
          if (antes.mitad === 'primera') {
            partidos += 1;
            expect({ antes: antes.renglones >= 2, detras: detras.renglones >= 2 }).toEqual({
              antes: true,
              detras: true,
            });
          } else {
            expect(antes.pegado, `«${antes.texto.slice(0, 40)}» va con lo que tiene detrás`).toBe(false);
          }
          // Dos renglones a cada lado es lo menos que se parte un párrafo: con menos de cuatro pasa entero, y con él el
          // listado que presente.
          const largo = detras.mitad === 'segunda' || detras.renglones >= 4;
          if (detras.etiqueta === 'P' && (largo || !detras.pegado))
            expect(
              detras.mitad === 'segunda' && detras.pegado ? 0 : libres,
              `«${detras.texto.slice(0, 40)}», de ${String(detras.renglones)} renglones, cabía antes`,
            ).toBeLessThan(largo ? 2 : Math.max(2, detras.renglones));
        },
      ),
      { numRuns: 300 },
    );
    expect(partidos).toBeGreaterThan(60);
  });

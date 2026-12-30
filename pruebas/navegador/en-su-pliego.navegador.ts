/**
 * Una lámina ocupa el libro abierto, así que se lleva al principio de un pliego y el texto de detrás pasa a llenar las páginas
 * de antes. Se componen capítulos al azar, con títulos, párrafos, listados y hasta cinco láminas, en columnas de verdad: el
 * texto y las láminas se leen en el orden en que se escribieron, nadie se queda sin lo que va con él y no sobra sitio donde
 * aún cabía texto.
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

interface Lamina {
  /** La que hacía al escribirlas. */
  readonly cual: number;
  readonly aLaIzquierda: boolean;
  /** Cuando no hay texto para llenar un pliego se deja una página en blanco. */
  readonly enBlanco: boolean;
  /** Lo que se lee justo antes de ella y justo después, si no es otra lámina. */
  readonly antes: Trozo | null;
  readonly detras: Trozo | null;
  /** Los renglones que caben todavía en la página de antes. */
  readonly libres: number;
}

interface Compuesto {
  readonly escrito: string;
  readonly leido: string;
  readonly laminas: readonly Lamina[];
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
    const ver = (uno) => uno === null || !uno.matches('p, h2, pre') ? null : {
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
      const { left, bottom } = paginas.getBoundingClientRect();
      const laminas = [...paginas.querySelectorAll('.levantable')].map((lamina) => {
        const antes = lamina.previousElementSibling;
        const fin = antes === null ? 0 : [...antes.getClientRects()].at(-1).bottom;
        return {
          cual: Number(lamina.dataset.cual),
          aLaIzquierda: Math.floor((lamina.getBoundingClientRect().left - left) / 400) % hojas === 0,
          enBlanco: antes?.matches('[data-en-blanco]') ?? false,
          antes: ver(antes),
          detras: ver(lamina.nextElementSibling.nextElementSibling),
          libres: Math.floor((bottom - 20 - fin) / ${String(RENGLON)}),
        };
      });
      return { escrito, leido: texto(deTexto()), laminas };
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

const laminaCual = (cual: number): string =>
  `<div class="levantable" data-cual="${String(cual)}"></div><div class="otra-mitad"></div>`;

/** Cada lámina va detrás de su bloque, contado desde 1. Con el mismo sitio, una detrás de otra. */
function escribir(bloques: readonly Bloque[], donde: readonly number[]): string {
  let van = 0;
  const decir = (cuantas: number): string =>
    Array.from({ length: cuantas }, () => `palabra${String((van += 1))}`).join(' ');
  const suyos = bloques.map((uno) => {
    if (uno.que === 'titulo') return `<h2>${decir(2)}</h2>`;
    if (uno.que === 'parrafo') return `<p>${decir(uno.palabras)}.</p>`;
    const lineas = Array.from({ length: uno.lineas }, () => decir(1)).join('\n');
    return `<p>${decir(uno.palabras)}:</p><pre${uno.entero ? ' data-entero' : ''}>${lineas}</pre>`;
  });
  const enOrden = donde.toSorted((a, b) => a - b);
  const laminasDe = (sitio: number): string =>
    enOrden.flatMap((suyo, cual) => (suyo === sitio ? [laminaCual(cual)] : [])).join('');
  return suyos.map((uno, i) => `${uno}${laminasDe(i + 1)}`).join('');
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
  test(`en ${libro}, una lámina no separa lo que va junto ni deja sitio donde cabía texto`, async ({
    page,
  }) => {
    await abrir(page);
    let partidos = 0;
    const comprobar = ({ aLaIzquierda, enBlanco, antes, detras, libres }: Lamina): void => {
      expect(aLaIzquierda).toBe(true);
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
      // Dos renglones a cada lado es lo menos que se parte un párrafo: con menos de cuatro pasa entero, y con él el listado
      // que presente.
      const largo = detras.mitad === 'segunda' || detras.renglones >= 4;
      if (detras.etiqueta === 'P' && (largo || !detras.pegado))
        expect(
          detras.mitad === 'segunda' && detras.pegado ? 0 : libres,
          `«${detras.texto.slice(0, 40)}», de ${String(detras.renglones)} renglones, cabía antes`,
        ).toBeLessThan(largo ? 2 : Math.max(2, detras.renglones));
    };
    await fc.assert(
      fc.asyncProperty(
        fc.array(bloque, { minLength: 4, maxLength: 40 * hojas }),
        fc.array(fc.nat({ max: 99 }), { minLength: 1, maxLength: 5 }),
        async (bloques, sitios) => {
          const donde = sitios.map((sitio) => 1 + (sitio % (bloques.length - 1)));
          const { escrito, leido, laminas } = await componer(page, escribir(bloques, donde), hojas);
          expect(leido).toBe(escrito);
          expect(laminas.map(({ cual }) => cual)).toEqual(donde.map((_, i) => i));
          laminas.forEach(comprobar);
        },
      ),
      { numRuns: 400 },
    );
    expect(partidos).toBeGreaterThan(100);
  });

/** Con los renglones justos, para saber dónde acaba cada página. */
const deRenglones = (etiqueta: 'p' | 'pre', cuantos: number): string =>
  `<${etiqueta}>${Array.from({ length: cuantos }, (_, i) => `renglón ${String(i + 1)}`).join('<br>')}</${etiqueta}>`;

// La página de antes de la lámina acaba con un listado, y en ella empieza otro que sigue en la siguiente. La lámina no lo
// puede partir: o lo hace pasar entero, y su sitio se queda en blanco, o espera a que acabe el pliego de detrás.
for (const { delPrimero, yaCaben, antes, libres } of [
  { delPrimero: 4, yaCaben: 8, antes: 'P', libres: 0 },
  { delPrimero: 9, yaCaben: 3, antes: 'PRE', libres: 3 },
])
  test(`si de un listado ya caben ${String(yaCaben)} renglones, la lámina ${libres === 0 ? 'espera al pliego siguiente' : 'va delante de él'}`, async ({
    page,
  }) => {
    await abrir(page);
    const parrafo = deRenglones('p', 10);
    const html = [
      parrafo,
      laminaCual(0),
      parrafo,
      deRenglones('p', 8),
      deRenglones('pre', delPrimero),
      deRenglones('pre', 12),
      ...Array.from({ length: 12 }, () => parrafo),
    ].join('');
    const { laminas } = await componer(page, html, 2);
    expect(laminas.map((una) => ({ antes: una.antes?.etiqueta, libres: una.libres }))).toEqual([
      { antes, libres },
    ]);
  });

test('con solo párrafos, el capítulo se reparte las mismas veces con dos láminas que con ocho', async ({
  page,
}) => {
  await abrir(page);
  const chrome = await page.context().newCDPSession(page);
  await chrome.send('Performance.enable');
  const repartos = async (): Promise<number> => {
    const { metrics } = await chrome.send('Performance.getMetrics');
    return metrics.find(({ name }) => name === 'LayoutCount')?.value ?? 0;
  };
  // Todos se pueden partir: ninguno pasa entero, y nada cambia de altura.
  const parrafos = Array.from({ length: 90 }, (_, i): Bloque => ({
    que: 'parrafo',
    palabras: 40 + ((i * 7) % 60),
  }));
  const contar = async (cuantas: number): Promise<number> => {
    const html = escribir(
      parrafos,
      Array.from({ length: cuantas }, (_, i) => 5 + i * 10),
    );
    const antes = await repartos();
    const { laminas } = await componer(page, html, 2);
    expect(laminas).toHaveLength(cuantas);
    return (await repartos()) - antes;
  };
  const conDos = await contar(2);
  expect(conDos).toBeGreaterThan(0);
  expect(await contar(8)).toBe(conDos);
});

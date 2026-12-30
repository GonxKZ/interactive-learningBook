/**
 * Un párrafo que no cabe en su página se parte en dos, y al cambiar la ventana se vuelve a juntar. Se parten párrafos al azar
 * por cualquier letra: no se pierde nada, no queda ninguna etiqueta vacía y, junto otra vez, es el que escribió el autor.
 */
import { expect, test } from '@playwright/test';
import fc from 'fast-check';
import { abrirConModulos } from './modulos.ts';

interface Partido {
  /** Si se ha llegado a partir. Por la primera palabra no se puede: pasa entero. */
  readonly partido: boolean;
  readonly mitades: readonly string[];
  /** Las etiquetas que han quedado sin nada escrito en una de las dos mitades. */
  readonly vacias: readonly string[];
  /** Lo que no se parte y está en las dos. */
  readonly repetidas: readonly string[];
  readonly junto: string;
}

declare global {
  interface Window {
    /** Parte un párrafo por delante de su letra número tantas, y lo vuelve a juntar. */
    partirPor: (texto: string, letra: number) => Partido;
  }
}

/** Lo que se lee en voz alta de una nota no está en el renglón: su texto sigue hacia la derecha y acaba en otra página. */
const PAGINA = `
  <style>.oculto { position: absolute; inline-size: 1px; overflow: hidden; white-space: nowrap; }</style>
  <main></main>
  <script type="module">
    import { dondeAcaba, juntarParrafo, partirParrafo } from '#ui/libro/partir.ts';
    globalThis.partirPor = (texto, cual) => {
      const main = document.querySelector('main');
      main.innerHTML = '<p>' + texto + '</p>';
      const parrafo = main.firstElementChild;
      const corte = dondeAcaba(parrafo, (letra) => {
        if (letra.startContainer.parentElement.closest('.oculto') !== null) return true;
        const delante = document.createRange();
        delante.setStart(parrafo, 0);
        delante.setEnd(letra.startContainer, letra.startOffset);
        return delante.toString().length >= cual;
      });
      const segunda = corte === null ? null : partirParrafo(parrafo, corte);
      if (segunda !== null) parrafo.after(segunda);
      const mitades = [...main.children];
      const nombres = (de) => [...de.querySelectorAll('[title]')].map(({ title }) => title);
      const vista = {
        partido: segunda !== null,
        mitades: mitades.map(({ textContent }) => textContent),
        vacias: mitades
          .flatMap((mitad) => [mitad, ...mitad.querySelectorAll('*')])
          .filter(({ textContent }) => textContent.trim() === '')
          .map(({ tagName }) => tagName),
        repetidas:
          segunda === null
            ? []
            : nombres(parrafo).filter((uno) => nombres(segunda).includes(uno)),
      };
      if (segunda !== null) juntarParrafo(segunda);
      return { ...vista, junto: main.innerHTML.replaceAll('&nbsp;', '\u00A0') };
    };
    document.body.dataset.listo = '';
  </script>`;

type Trozo = (decir: (cuantas: number) => string) => string;
const frase = fc.integer({ min: 1, max: 6 });
const suelta: fc.Arbitrary<Trozo> = frase.map((n) => (decir) => decir(n));
const enlace: fc.Arbitrary<Trozo> = frase.map((n) => (decir) => `<a href="#a">${decir(n)}</a>`);
/** Una etiqueta dentro de otra, que pueden empezar en la misma letra. */
const metida: fc.Arbitrary<Trozo> = fc
  .record({ antes: fc.integer({ min: 0, max: 2 }), dentro: frase, detras: fc.integer({ min: 0, max: 2 }) })
  .map(
    ({ antes, dentro, detras }) =>
      (decir) =>
        `<em>${[antes === 0 ? '' : decir(antes), `<a href="#b">${decir(dentro)}</a>`, detras === 0 ? '' : decir(detras)].filter((uno) => uno !== '').join(' ')}</em>`,
  );
/** Lo que se toca y las llamadas a nota no se parten. Llevan un nombre para encontrarlas. */
const entera: fc.Arbitrary<Trozo> = fc
  .record({ n: frase, como: fc.constantFrom('button', 'span class="ed-f"') })
  .map(({ n, como }) => (decir) => {
    const dice = decir(n);
    return `<${como} title="${dice}">${dice}</${como.split(' ')[0] ?? ''}>`;
  });

/** Una nota va pegada a su palabra, sin espacio. */
const conNota: fc.Arbitrary<Trozo> = frase.map((n) => (decir) => {
  const dice = decir(n);
  return `${dice}<span class="ed-f" title="nota de ${dice}"><sup>3</sup><span class="oculto"> (fuente 3)</span></span>`;
});
/** Una cifra y su unidad, con un espacio duro. */
const conUnidad: fc.Arbitrary<Trozo> = fc.constant((decir) => `${decir(1)}\u00A0MiB`);
/** Lo que se toca, entre comillas: el signo que abre no se queda solo al final del renglón. */
const entreComillas: fc.Arbitrary<Trozo> = frase.map((n) => (decir) => {
  const dice = decir(n);
  return `«<button title="${dice}">${dice}</button>».`;
});

/** Algo que no se parte, dentro de otra etiqueta. Si pasa entero y era lo primero, la de fuera pasa con él. */
const enteraMetida: fc.Arbitrary<Trozo> = fc
  .record({ antes: fc.integer({ min: 0, max: 2 }), suya: entera, detras: fc.integer({ min: 0, max: 2 }) })
  .map(
    ({ antes, suya, detras }) =>
      (decir) =>
        `<em>${[antes === 0 ? '' : decir(antes), suya(decir), detras === 0 ? '' : decir(detras)].filter((uno) => uno !== '').join(' ')}</em>`,
  );

const parrafo: fc.Arbitrary<string> = fc
  .array(
    fc.oneof(
      { arbitrary: suelta, weight: 3 },
      { arbitrary: enlace, weight: 3 },
      { arbitrary: metida, weight: 2 },
      { arbitrary: entera, weight: 2 },
      { arbitrary: enteraMetida, weight: 2 },
      { arbitrary: conNota, weight: 3 },
      { arbitrary: conUnidad, weight: 1 },
      { arbitrary: entreComillas, weight: 1 },
    ),
    { minLength: 1, maxLength: 14 },
  )
  .map((trozos) => {
    let van = 0;
    const decir = (cuantas: number): string =>
      Array.from({ length: cuantas }, () => `palabra${String((van += 1))}`).join(' ');
    return trozos.map((uno) => uno(decir)).join(' ');
  });

test('un párrafo que cabe entero no se parte', async ({ page }) => {
  await abrirConModulos(page, PAGINA);
  await expect(page.locator('body')).toHaveAttribute('data-listo', '');
  const texto = 'Se copian 64 MiB en 5 milisegundos, y en el orden que dice el programa';
  const { partido, mitades } = await page.evaluate(([uno, letra]) => window.partirPor(uno, letra), [
    texto,
    texto.length,
  ] as const);
  expect({ partido, mitades }).toEqual({ partido: false, mitades: [texto] });
});

test('partido por cualquier letra, un párrafo no pierde nada ni deja etiquetas vacías', async ({ page }) => {
  await abrirConModulos(page, PAGINA);
  await expect(page.locator('body')).toHaveAttribute('data-listo', '');
  let partidos = 0;
  await fc.assert(
    fc.asyncProperty(parrafo, fc.nat(), async (texto, cual) => {
      const escrito = texto.replaceAll(/<[^>]+>/gu, '');
      const { partido, mitades, vacias, repetidas, junto } = await page.evaluate(
        ([uno, letra]) => window.partirPor(uno, letra),
        [texto, cual % escrito.length] as const,
      );
      if (partido) partidos += 1;
      expect(mitades.join('')).toBe(escrito);
      expect(vacias).toEqual([]);
      expect(repetidas).toEqual([]);
      expect(junto).toBe(`<p>${texto}</p>`);
      // Solo se parte por un espacio que no sea duro: ni una palabra y su nota ni una cifra y su unidad quedan en dos páginas.
      if (partido) expect(mitades.join('|')).toMatch(/ \||\| /u);
    }),
    { numRuns: 400 },
  );
  expect(partidos).toBeGreaterThan(200);
});

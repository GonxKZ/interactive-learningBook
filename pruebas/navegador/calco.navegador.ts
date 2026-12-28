/**
 * La copia de una página que se dobla al pasar la hoja lleva las mismas líneas que ella, en el mismo sitio, caiga donde caiga
 * el corte. Se compone un capítulo al azar con las reglas del libro y se copian todas sus páginas.
 */
import { readFile } from 'node:fs/promises';
import { expect, test } from '@playwright/test';
import fc from 'fast-check';
import { abrirConModulos } from './modulos.ts';

const REGLAS = [
  'estilo/tokens.css',
  'estilo/prosa.css',
  'evidencia/evidencia.css',
  'editorial/editorial.css',
  'editorial/ejercicio.css',
  'armazon/composicion.css',
  'armazon/libro.css',
];

declare global {
  interface Window {
    /** Las líneas que faltan en alguna copia, o que sobran, y cuántas páginas se han mirado. */
    copiarTodas: (texto: string) => { readonly paginas: number; readonly distintas: readonly string[] };
  }
}

const PAGINA = `
  <div class="libro" data-libro data-abierto><div class="hojas"><div class="paginas" data-entera></div></div></div>
  <script type="module">
    import { calcar, medirBloques } from '#ui/armazon/calco.ts';
    const paginas = document.querySelector('.paginas');
    const lineasDe = (raiz, x, y) => {
      const lineas = [];
      const textos = document.createTreeWalker(raiz, NodeFilter.SHOW_TEXT);
      const tramo = document.createRange();
      while (textos.nextNode() !== null) {
        const texto = textos.currentNode.data.trim();
        if (texto === '') continue;
        tramo.selectNodeContents(textos.currentNode);
        for (const { left, top, width, height } of tramo.getClientRects())
          if (width > 1 && height > 1) lineas.push([texto.slice(0, 24), left - x, top - y]);
      }
      return lineas;
    };
    const faltan = (unas, otras) =>
      unas.filter(([texto, x, y]) =>
        !otras.some(([otro, x2, y2]) => otro === texto && Math.abs(x - x2) < 2 && Math.abs(y - y2) < 2));
    globalThis.copiarTodas = (texto) => {
      paginas.innerHTML = texto;
      const hojas = Number(getComputedStyle(document.querySelector('.libro')).getPropertyValue('--hojas'));
      const ancho = paginas.clientWidth / hojas;
      const bloques = medirBloques(paginas, ancho);
      const marco = paginas.getBoundingClientRect();
      const todas = lineasDe(paginas, marco.left, marco.top);
      const total = Math.max(...bloques.map(({ hasta }) => hasta));
      const distintas = [];
      for (let pagina = 1; pagina <= total; pagina += 1) {
        const donde = document.createElement('div');
        donde.className = 'vuelo';
        donde.style.insetInlineStart = '0';
        document.querySelector('.libro').append(donde);
        const cara = calcar(paginas, bloques, pagina, ancho, donde);
        const { left, top } = cara.getBoundingClientRect();
        const enEsta = ([, x]) => x >= 0 && x < ancho;
        const suyas = lineasDe(cara, left, top).filter(enEsta);
        const buenas = todas.map(([uno, x, y]) => [uno, x - (pagina - 1) * ancho, y]).filter(enEsta);
        for (const [de, lineas] of [['en la página', faltan(buenas, suyas)], ['en la copia', faltan(suyas, buenas)]])
          for (const [uno, x, y] of lineas) distintas.push(pagina + ', solo ' + de + ': «' + uno + '» en ' + x.toFixed(1) + ', ' + y.toFixed(1));
        donde.remove();
      }
      return { paginas: total, distintas };
    };
    document.body.dataset.listo = '';
  </script>`;

// — Un capítulo al azar ————————————————————————————————————————————————————

/** Con palabras que no se repiten, cada línea es distinta de todas las demás. */
const frase = fc.integer({ min: 3, max: 30 });
type Trozo = (decir: (cuantas: number) => string) => string;

const parrafo: fc.Arbitrary<Trozo> = fc
  .integer({ min: 3, max: 140 })
  .map((cuantas) => (decir) => `<p>${decir(cuantas)}</p>`);
const titulo: fc.Arbitrary<Trozo> = fc
  .constantFrom('h2', 'h3')
  .map((cual) => (decir) => `<${cual}>${decir(3)}</${cual}>`);
const lista: fc.Arbitrary<Trozo> = fc
  .array(frase, { minLength: 2, maxLength: 45 })
  .map(
    (puntos) => (decir) =>
      `<ol>${puntos.map((n) => `<li>${decir(n)} <b>${decir(2)}</b></li>`).join('')}</ol>`,
  );
const listado: fc.Arbitrary<Trozo> = fc
  .record({ lineas: fc.integer({ min: 1, max: 40 }), pie: fc.array(frase, { maxLength: 2 }) })
  .map(({ lineas, pie }) => (decir) => {
    const codigo = Array.from(
      { length: lineas },
      () => `<span class="linea"><span class="linea-codigo">${decir(2)}</span></span>`,
    ).join('');
    const piezas = [
      `<figcaption class="codigo-cabecera"><span class="codigo-archivo">${decir(1)}.c</span></figcaption>`,
      `<div class="codigo-marco"><pre class="codigo-texto"><code>${codigo}</code></pre></div>`,
      pie.length === 0
        ? ''
        : `<footer class="evidencia-pie">${pie.map((n) => `<p>${decir(n)}</p>`).join('')}</footer>`,
    ];
    return `<p>${decir(12)}</p><figure class="codigo">${piezas.join('')}</figure>`;
  });
const ejercicio: fc.Arbitrary<Trozo> = fc
  .array(fc.integer({ min: 3, max: 60 }), { minLength: 1, maxLength: 50 })
  .map(
    (parrafos) => (decir) =>
      `<ed-ejercicio><div class="ed-ejercicio"><div class="ed-ejercicio-cabecera"><p class="ed-ejercicio-titulo">${decir(4)}</p></div><div class="ed-ejercicio-enunciado">${parrafos.map((n) => `<p>${decir(n)}</p>`).join('')}</div></div></ed-ejercicio>`,
  );
const nota: fc.Arbitrary<Trozo> = fc.tuple(frase, frase, fc.integer({ min: 10, max: 90 })).map(
  ([suya, una, otra]) =>
    (decir) =>
      `<aside class="ed-nota" data-hueco="margen"><p>${decir(suya)}</p></aside><p>${decir(una)}</p><p>${decir(otra)}</p>`,
);
const tabla: fc.Arbitrary<Trozo> = fc
  .array(fc.integer({ min: 1, max: 14 }), { minLength: 1, maxLength: 24 })
  .map(
    (filas) => (decir) =>
      `<div class="tabla"><table><thead><tr><th>${decir(1)}</th><th>${decir(1)}</th></tr></thead><tbody>${filas.map((n) => `<tr><td>${decir(1)}</td><td>${decir(n)}</td></tr>`).join('')}</tbody></table></div>`,
  );

/** La página que lleva delante todo capítulo: lo que se sabrá al terminar y dónde está cada cosa. */
const guion: fc.Arbitrary<Trozo> = fc
  .record({
    promesa: frase,
    puntos: fc.array(fc.integer({ min: 2, max: 9 }), { minLength: 3, maxLength: 34 }),
  })
  .map(
    ({ promesa, puntos }) =>
      (decir) =>
        `<section class="guion"><p class="guion__promesa">${decir(promesa)}</p><nav class="portadilla__indice"><ol>${puntos.map((n) => `<li><a><span>${decir(n)}</span> <b>${decir(1)}</b></a></li>`).join('')}</ol></nav></section>`,
  );

const capitulo: fc.Arbitrary<string> = fc
  .tuple(
    guion,
    fc.array(
      fc.oneof(
        { arbitrary: parrafo, weight: 5 },
        { arbitrary: titulo, weight: 2 },
        { arbitrary: lista, weight: 1 },
        { arbitrary: listado, weight: 2 },
        { arbitrary: ejercicio, weight: 1 },
        { arbitrary: nota, weight: 1 },
        { arbitrary: tabla, weight: 1 },
      ),
      { minLength: 4, maxLength: 22 },
    ),
  )
  .map(([primero, trozos]) => {
    let van = 0;
    const decir = (cuantas: number): string =>
      Array.from({ length: cuantas }, () => `${'aeiou'.charAt(van % 5)}${String((van += 1))}`).join(' ');
    // Acaba en un párrafo, como todos los capítulos: un título no se queda solo.
    return [...[primero, ...trozos].map((uno) => uno(decir)), `<p>${decir(8)}</p>`].join('');
  });

for (const { nombre, ventana } of [
  { nombre: 'abierto por dos páginas', ventana: { width: 1440, height: 900 } },
  { nombre: 'en un teléfono', ventana: { width: 390, height: 844 } },
])
  test(`caiga donde caiga el corte, la copia lleva las líneas de su página, ${nombre}`, async ({ page }) => {
    test.setTimeout(90_000);
    const reglas = await Promise.all(
      REGLAS.map((cual) => readFile(new URL(`../../src/ui/${cual}`, import.meta.url), 'utf8')),
    );
    await page.setViewportSize(ventana);
    await abrirConModulos(page, `<style>${reglas.join('\n')}</style>${PAGINA}`);
    await page.evaluate(() => document.documentElement.setAttribute('data-js', ''));
    await expect(page.locator('body')).toHaveAttribute('data-listo', '');
    let mayor = 0;
    await fc.assert(
      fc.asyncProperty(capitulo, async (texto) => {
        const { paginas, distintas } = await page.evaluate((uno) => window.copiarTodas(uno), texto);
        mayor = Math.max(mayor, paginas);
        expect(distintas).toEqual([]);
      }),
      { numRuns: 60 },
    );
    expect(mayor).toBeGreaterThan(5);
  });

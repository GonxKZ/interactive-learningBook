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
    copiarTodas: (texto: string) => {
      readonly paginas: number;
      readonly distintas: readonly string[];
      readonly enlaces: number;
    };
    /** Lo que empieza a moverse en las copias, y lo que en alguna se ve más claro o más oscuro que en su página. */
    loQueSeAnima: (texto: string) => Promise<readonly string[]>;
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
      let enlaces = 0;
      for (let pagina = 1; pagina <= total; pagina += 1) {
        const donde = document.createElement('div');
        donde.className = 'vuelo';
        donde.style.insetInlineStart = '0';
        document.querySelector('.libro').append(donde);
        const cara = calcar(paginas, bloques, pagina, ancho, donde);
        const { left, top } = cara.getBoundingClientRect();
        enlaces += cara.querySelectorAll('link[href]').length;
        const enEsta = ([, x]) => x >= 0 && x < ancho;
        const suyas = lineasDe(cara, left, top).filter(enEsta);
        const buenas = todas.map(([uno, x, y]) => [uno, x - (pagina - 1) * ancho, y]).filter(enEsta);
        for (const [de, lineas] of [['en la página', faltan(buenas, suyas)], ['en la copia', faltan(suyas, buenas)]])
          for (const [uno, x, y] of lineas) distintas.push(pagina + ', solo ' + de + ': «' + uno + '» en ' + x.toFixed(1) + ', ' + y.toFixed(1));
        donde.remove();
      }
      return { paginas: total, distintas, enlaces };
    };
    globalThis.loQueSeAnima = async (texto) => {
      paginas.innerHTML = texto;
      const conReloj = (una) => una.timeline === document.timeline;
      await Promise.all(document.getAnimations().filter(conReloj).map(({ finished }) => finished));
      const ancho = paginas.clientWidth / Number(getComputedStyle(document.querySelector('.libro')).getPropertyValue('--hojas'));
      const bloques = medirBloques(paginas, ancho);
      const salen = [];
      for (let pagina = 1; pagina <= Math.max(...bloques.map(({ hasta }) => hasta)); pagina += 1) {
        const donde = document.createElement('div');
        donde.className = 'vuelo';
        document.querySelector('.libro').append(donde);
        const cara = calcar(paginas, bloques, pagina, ancho, donde);
        // Por dónde va lo que se corre se sabe al pintar.
        for (let i = 0; i < 2; i += 1) await new Promise((listo) => requestAnimationFrame(listo));
        for (const una of cara.getAnimations({ subtree: true }).filter(conReloj))
          salen.push(pagina + ': se anima ' + una.effect.target.className);
        for (const suyo of cara.querySelectorAll('[data-mirar]')) {
          const original = paginas.querySelector('[data-mirar="' + suyo.dataset.mirar + '"]');
          const [a, b] = [original, suyo].map((uno) => getComputedStyle(uno).opacity);
          if (a !== b) salen.push(pagina + ': ' + suyo.dataset.mirar + ' tiene opacidad ' + b + ' y en su página ' + a);
        }
        donde.remove();
      }
      return salen;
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

// — Lo que la prueba no llevaba ———————————————————————————————————————————————

const cita: fc.Arbitrary<Trozo> = fc
  .array(fc.integer({ min: 3, max: 60 }), { minLength: 1, maxLength: 22 })
  .map(
    (parrafos) => (decir) => `<blockquote>${parrafos.map((n) => `<p>${decir(n)}</p>`).join('')}</blockquote>`,
  );
const anidada: fc.Arbitrary<Trozo> = fc
  .array(fc.array(frase, { minLength: 0, maxLength: 24 }), { minLength: 1, maxLength: 5 })
  .map(
    (puntos) => (decir) =>
      `<ul>${puntos.map((hijos) => `<li><p>${decir(12)}</p>${hijos.length === 0 ? '' : `<ul>${hijos.map((n) => `<li>${decir(n)}</li>`).join('')}</ul>`}</li>`).join('')}</ul>`,
  );
const figura: fc.Arbitrary<Trozo> = fc
  .integer({ min: 40, max: 620 })
  .map(
    (alto) => (decir) =>
      `<figure class="lamina" data-caja="ancha"><div style="block-size: ${String(alto)}px"></div><figcaption>${decir(6)}</figcaption></figure>`,
  );
const suelto: fc.Arbitrary<Trozo> = fc.constantFrom<Trozo>(
  () => '<style></style>',
  () => '<style></style><style></style>',
  (decir) => `<p hidden>${decir(3)}</p>`,
  () => '<script type="application/json">{}</script>',
);
const notaSuelta: fc.Arbitrary<Trozo> = fc
  .record({
    suya: fc.integer({ min: 3, max: 90 }),
    detras: fc.array(fc.integer({ min: 2, max: 160 }), { maxLength: 3 }),
  })
  .map(
    ({ suya, detras }) =>
      (decir) =>
        `<aside class="ed-nota" data-hueco="margen"><p>${decir(suya)}</p></aside>${detras.map((n) => `<p>${decir(n)}</p>`).join('')}`,
  );
const definiciones: fc.Arbitrary<Trozo> = fc
  .array(frase, { minLength: 1, maxLength: 40 })
  .map(
    (puntos) => (decir) =>
      `<dl>${puntos.map((n) => `<dt>${decir(2)}</dt><dd>${decir(n)}</dd>`).join('')}</dl>`,
  );
const conDeTodo: fc.Arbitrary<Trozo> = fc
  .record({
    antes: frase,
    puntos: fc.array(frase, { minLength: 1, maxLength: 45 }),
    filas: fc.array(frase, { maxLength: 12 }),
  })
  .map(
    ({ antes, puntos, filas }) =>
      (decir) =>
        `<ed-ejercicio><div class="ed-ejercicio"><div class="ed-ejercicio-cabecera"><p class="ed-ejercicio-titulo">${decir(4)}</p></div><div class="ed-ejercicio-enunciado"><p>${decir(antes)}</p><ol>${puntos.map((n) => `<li>${decir(n)}</li>`).join('')}</ol>${filas.length === 0 ? '' : `<div class="tabla"><table><tbody>${filas.map((n) => `<tr><td>${decir(1)}</td><td>${decir(n)}</td></tr>`).join('')}</tbody></table></div>`}</div></div></ed-ejercicio>`,
  );
const programa: fc.Arbitrary<Trozo> = fc
  .integer({ min: 1, max: 60 })
  .map(
    (lineas) => (decir) =>
      `<p>${decir(9)}</p><pre class="astro-code"><code>${Array.from({ length: lineas }, () => `<span class="line">${decir(3)}</span>`).join('\n')}</code></pre>`,
  );
const pequeno: fc.Arbitrary<Trozo> = fc.constant((decir) => `<h4>${decir(3)}</h4>`);
const desde: fc.Arbitrary<Trozo> = fc
  .record({
    start: fc.integer({ min: 2, max: 90 }),
    puntos: fc.array(frase, { minLength: 15, maxLength: 60 }),
  })
  .map(
    ({ start, puntos }) =>
      (decir) =>
        `<ol start="${String(start)}">${puntos.map((n) => `<li>${decir(n)} <i>${decir(1)}</i> <b>${decir(1)}</b></li>`).join('')}</ol>`,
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
        { arbitrary: cita, weight: 1 },
        { arbitrary: anidada, weight: 1 },
        { arbitrary: figura, weight: 1 },
        { arbitrary: suelto, weight: 2 },
        { arbitrary: notaSuelta, weight: 2 },
        { arbitrary: definiciones, weight: 1 },
        { arbitrary: conDeTodo, weight: 1 },
        { arbitrary: programa, weight: 1 },
        { arbitrary: pequeno, weight: 1 },
        { arbitrary: desde, weight: 1 },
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
    test.setTimeout(840_000);
    const reglas = await Promise.all(
      REGLAS.map((cual) => readFile(new URL(`../../src/ui/${cual}`, import.meta.url), 'utf8')),
    );
    await page.setViewportSize(ventana);
    await abrirConModulos(page, `<style>${reglas.join('\n')}</style>${PAGINA}`);
    await page.evaluate(() => document.documentElement.setAttribute('data-js', ''));
    await expect(page.locator('body')).toHaveAttribute('data-listo', '');
    let mayor = 0;
    const salida = await fc.check(
      fc.asyncProperty(capitulo, async (texto) => {
        const { paginas, distintas } = await page.evaluate((uno) => window.copiarTodas(uno), texto);
        mayor = Math.max(mayor, paginas);
        expect(distintas).toEqual([]);
      }),
      { numRuns: 4000, interruptAfterTimeLimit: 700_000 },
    );
    const [texto = ''] = salida.counterexample ?? [];
    console.log(
      `AZAR ${nombre}: ${String(salida.numRuns)} capítulos, falla ${String(salida.failed)}, el mayor ${String(mayor)} páginas`,
    );
    if (salida.failed) {
      const { distintas } = await page.evaluate((uno) => window.copiarTodas(uno), texto);
      console.log(`AZAR semilla ${String(salida.seed)} · ${JSON.stringify(distintas.slice(0, 8))}`);
      console.log(`AZAR capítulo ${texto.slice(0, 6000)}`);
    }
    expect(salida.failed).toBe(false);
    expect(mayor).toBeGreaterThan(5);
  });

test('la copia no trae hojas de estilo enlazadas', async ({ page }) => {
  const reglas = await Promise.all(
    REGLAS.map((cual) => readFile(new URL(`../../src/ui/${cual}`, import.meta.url), 'utf8')),
  );
  await page.setViewportSize({ width: 1440, height: 900 });
  await abrirConModulos(page, `<style>${reglas.join('\n')}</style>${PAGINA}`);
  await page.evaluate(() => document.documentElement.setAttribute('data-js', ''));
  await expect(page.locator('body')).toHaveAttribute('data-listo', '');
  const parrafo = `<p>${'Una línea de texto cualquiera. '.repeat(30)}</p>`;
  const { paginas, enlaces, distintas } = await page.evaluate(
    (uno) => window.copiarTodas(uno),
    `<section class="guion"><p>Guion</p></section>${Array.from({ length: 24 }, () => `${parrafo}<link rel="stylesheet" href="/x.css">`).join('')}${parrafo}`,
  );
  console.log(
    `AZAR enlaces: ${String(paginas)} páginas, ${String(enlaces)} hojas enlazadas en las copias, distintas ${String(distintas.length)}`,
  );
  expect(enlaces).toBe(0);
});

test('lo que se anima al aparecer no vuelve a empezar en la copia', async ({ page }) => {
  const reglas = await Promise.all(
    [...REGLAS, 'editorial/papel/solapa.css', 'libro/papel/papel.css'].map((cual) =>
      readFile(new URL(`../../src/ui/${cual}`, import.meta.url), 'utf8'),
    ),
  );
  // Una sombra que está mientras quede algo por correr, como la de un listado largo: no depende del reloj.
  const seCorre =
    '@keyframes queda { from, 90% { opacity: 1 } } .marco { overflow: auto; block-size: 60px } .queda { opacity: 0; animation: queda linear both; animation-timeline: scroll(nearest block) }';
  await page.setViewportSize({ width: 390, height: 844 });
  await abrirConModulos(page, `<style>${reglas.join('\n')}${seCorre}</style>${PAGINA}`);
  await page.evaluate(() => document.documentElement.setAttribute('data-js', ''));
  await expect(page.locator('body')).toHaveAttribute('data-listo', '');
  const parrafo = `<p>${'Una línea de texto cualquiera. '.repeat(12)}</p>`;
  const tramo = (cual: string): string => `<div class="ed-tramo" data-mirar="${cual}">${parrafo}</div>`;
  const salen = await page.evaluate(
    (uno) => window.loQueSeAnima(uno),
    [
      parrafo,
      `<details class="ed-solapa" open><summary class="ed-solapa-lengueta">La respuesta</summary>${tramo('primero')}${tramo('segundo')}${tramo('tercero')}</details>`,
      `<div class="nota" data-mirar="nota"><div class="nota__cara" data-visible data-mirar="cara de la nota">${parrafo}</div></div>`,
      `<div class="marco" data-mirar="marco"><div class="queda" data-mirar="lo que queda">Queda</div>${parrafo}${parrafo}</div>`,
      parrafo,
    ].join(''),
  );
  expect(salen).toEqual([]);
});

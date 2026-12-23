import { fc, test } from '@fast-check/vitest';
import { describe, expect, it } from 'vitest';
import { enumeracionHtml, escapar, lineaHtml, ordenHtml, trozosHtml } from './html.ts';

describe('el HTML de las líneas de código', () => {
  it('la flecha de un puntero no se parte entre dos renglones', () => {
    expect(trozosHtml([{ texto: 'f->ops->area', clase: null }])).toBe(
      'f<span class="junto">-&gt;</span>ops<span class="junto">-&gt;</span>area',
    );
  });

  it('escapa lo que el navegador leería como marcado', () => {
    expect(escapar('a < b && c > "d"')).toBe('a &lt; b &amp;&amp; c &gt; &quot;d&quot;');
  });

  it('pinta cada trozo con su clase y lo marcado dentro de <mark>', () => {
    expect(
      trozosHtml([
        { texto: '    ', clase: null },
        { texto: 'static ', clase: 'clave', marcado: true },
        { texto: 'int', clase: 'clave', marcado: false },
        { texto: ' x < 1', clase: null, marcado: false },
      ]),
    ).toBe(
      '    <mark class="codigo-palabra"><span class="tk-clave">static </span></mark><span class="tk-clave">int</span> x &lt; 1',
    );
  });

  it('una línea lleva su número fuera del texto, para que no se copie ni se lea', () => {
    expect(lineaHtml({ numero: 7, trozos: [{ texto: 'return 0;', clase: null }] })).toBe(
      '<span class="linea" data-n="7"><span class="linea-codigo">return 0;\n</span></span>',
    );
  });

  it('una línea resaltada, con llamada, identificador y cambio', () => {
    expect(
      lineaHtml({
        numero: 12,
        trozos: [{ texto: 'free(p);', clase: null }],
        resaltada: true,
        llamada: 2,
        cambio: 'anadida',
        id: 'codigo-lista-l12',
      }),
    ).toBe(
      '<mark class="linea" data-n="12" id="codigo-lista-l12" data-cambio="anadida">' +
        '<span class="linea-llamada" aria-hidden="true"><span>2</span></span>' +
        '<span class="solo-lector">Línea añadida. Llamada 2. </span>' +
        '<span class="linea-codigo">free(p);\n</span></mark>',
    );
  });

  it('en un bloque con llamadas, las líneas sin llamada dejan su hueco para que el código no se mueva', () => {
    expect(
      lineaHtml(
        { numero: 4, trozos: [{ texto: 'x++;', clase: null }], llamada: null },
        { conLlamadas: true },
      ),
    ).toBe(
      '<span class="linea" data-n="4"><span class="linea-llamada" aria-hidden="true"></span>' +
        '<span class="linea-codigo">x++;\n</span></span>',
    );
  });

  it('una línea vacía sigue ocupando su sitio', () => {
    expect(lineaHtml({ numero: 3, trozos: [] })).toBe(
      '<span class="linea" data-n="3"><span class="linea-codigo">\n</span></span>',
    );
  });
});

describe('leyes del HTML de código', () => {
  test.prop([
    fc.array(
      fc.record({
        texto: fc.string({ minLength: 1, maxLength: 8 }),
        clase: fc.constantFrom(null, 'clave' as const),
      }),
    ),
  ])('quitando las etiquetas y deshaciendo los escapes queda el texto tal cual', (trozos) => {
    const html = trozosHtml(trozos);
    const texto = html
      .replace(/<[^>]*>/gu, '')
      .replaceAll('&lt;', '<')
      .replaceAll('&gt;', '>')
      .replaceAll('&quot;', '"')
      .replaceAll('&amp;', '&');
    expect(texto).toBe(trozos.map((trozo) => trozo.texto).join(''));
    // Ningún texto puede abrir una etiqueta.
    expect(html.replace(/<\/?(?:span|mark)(?: [^>]*)?>/gu, '')).not.toMatch(/[<>]/u);
  });
});

describe('las órdenes', () => {
  it('se parten solo entre argumentos: «-Wall» nunca queda en dos líneas', () => {
    expect(ordenHtml('gcc -std=c23 -Wall a.c && ./a')).toBe(
      '<span class="argumento">gcc</span> <span class="argumento">-std=c23</span> ' +
        '<span class="argumento">-Wall</span> <span class="argumento">a.c</span> ' +
        '<span class="argumento">&amp;&amp;</span> <span class="argumento">./a</span>',
    );
  });

  it('conservan los espacios tal cual', () => {
    expect(ordenHtml('  a  b ')).toBe(
      '  <span class="argumento">a</span>  <span class="argumento">b</span> ',
    );
  });
});

describe('las enumeraciones de datos', () => {
  const PUNTO = '\u00a0· ';

  it('el separador va pegado a lo anterior y la última palabra de cada parte, a la penúltima', () => {
    expect(enumeracionHtml(['Terminó con el código 1', 'gcc 15.2.0', '15 errores'], PUNTO)).toBe(
      'Terminó con el código\u00a01\u00a0· gcc\u00a015.2.0\u00a0· 15\u00a0errores',
    );
    expect(enumeracionHtml(['clang++ 21.1.8', 'No compila, a propósito'], '; ')).toBe(
      'clang++\u00a021.1.8; No compila, a\u00a0propósito',
    );
  });

  it('una parte de una sola palabra queda como está, y el texto se escapa', () => {
    expect(enumeracionHtml(['valgrind', '<1 & 2>'], PUNTO)).toBe('valgrind\u00a0· &lt;1 &amp;\u00a02&gt;');
    expect(enumeracionHtml([], PUNTO)).toBe('');
  });
});

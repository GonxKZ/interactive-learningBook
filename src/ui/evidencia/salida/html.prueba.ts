import { describe, expect, it } from 'vitest';
import type { LineaDeDiagnostico } from './diagnosticos.ts';
import { lineaDeSalidaHtml } from './html.ts';

const sinDestino = (): null => null;

describe('el HTML de una línea de salida', () => {
  it('el texto corriente, escapado y con su salto', () => {
    const linea: LineaDeDiagnostico = { texto: 'a < b', clase: 'texto', ubicacion: null, propia: false };
    expect(lineaDeSalidaHtml(linea, sinDestino)).toBe(
      '<span class="sl" data-clase="texto">a &lt; b\n</span>',
    );
  });

  it('el lugar de nuestro código abre las líneas de alrededor, y la gravedad se destaca', () => {
    const linea: LineaDeDiagnostico = {
      texto: 'promedio.c:5:9: warning: ‘suma’ is used uninitialized',
      clase: 'titular',
      ubicacion: { archivo: 'promedio.c', linea: 5, columna: 9, desde: 0, hasta: 14 },
      propia: true,
    };
    expect(lineaDeSalidaHtml(linea, (archivo, numero) => `lugar-${archivo}-${numero}`)).toBe(
      '<span class="sl" data-clase="titular" data-propia>' +
        '<button type="button" class="sl-lugar" popovertarget="lugar-promedio.c-5">promedio.c:5:9</button>' +
        ': <strong class="sl-gravedad">warning</strong>: ‘suma’ is used uninitialized\n</span>',
    );
  });

  it('el lugar de una biblioteca no se enlaza y la línea se atenúa', () => {
    const linea: LineaDeDiagnostico = {
      texto: '/usr/include/c++/15/bits/hashtable.h:210:51: note: evaluates to false',
      clase: 'nota',
      ubicacion: {
        archivo: '/usr/include/c++/15/bits/hashtable.h',
        linea: 210,
        columna: 51,
        desde: 0,
        hasta: 43,
      },
      propia: false,
    };
    expect(lineaDeSalidaHtml(linea, () => 'nunca')).toBe(
      '<span class="sl" data-clase="nota" data-ajena>/usr/include/c++/15/bits/hashtable.h:210:51: note: evaluates to false\n</span>',
    );
  });

  it('sin destino, el lugar propio queda como texto', () => {
    const linea: LineaDeDiagnostico = {
      texto: "cajero.c:(.text+0xe): undefined reference to `retirar'",
      clase: 'titular',
      ubicacion: { archivo: 'cajero.c', linea: null, columna: null, desde: 0, hasta: 8 },
      propia: true,
    };
    expect(lineaDeSalidaHtml(linea, sinDestino)).toBe(
      `<span class="sl" data-clase="titular" data-propia>cajero.c:(.text+0xe): undefined reference to \`retirar'\n</span>`,
    );
  });

  it('destaca la gravedad en los titulares de cualquier herramienta', () => {
    const titular = (texto: string): LineaDeDiagnostico => ({
      texto,
      clase: 'titular',
      ubicacion: null,
      propia: false,
    });
    expect(lineaDeSalidaHtml(titular('error[E0502]: cannot borrow'), sinDestino)).toContain(
      '<strong class="sl-gravedad">error</strong>[E0502]: cannot borrow',
    );
    expect(
      lineaDeSalidaHtml(titular('media.c:6:15: runtime error: signed integer overflow'), sinDestino),
    ).toContain('<strong class="sl-gravedad">runtime error</strong>:');
    expect(lineaDeSalidaHtml(titular("KeyError: 'clavo'"), sinDestino)).toBe(
      `<span class="sl" data-clase="titular">KeyError: 'clavo'\n</span>`,
    );
  });
});

describe('cómo se parte una línea larga', () => {
  const texto = (contenido: string, clase: LineaDeDiagnostico['clase'] = 'texto'): LineaDeDiagnostico => ({
    texto: contenido,
    clase,
    ubicacion: null,
    propia: false,
  });

  it('lo que sigue en la línea de abajo se alinea con su texto, no con el margen', () => {
    expect(lineaDeSalidaHtml(texto('    #1 0x7ebadfe2a600 in main', 'pila'), sinDestino)).toBe(
      '<span class="sl" data-clase="pila" style="--sangria:4">    #1 0x7ebadfe2a600 in main\n</span>',
    );
    // Un tabulador llega hasta la siguiente columna múltiplo de ocho, como en un terminal.
    expect(lineaDeSalidaHtml(texto('  \tnota', 'nota'), sinDestino)).toContain('style="--sangria:8"');
  });

  it('una palabra con guiones no se parte por ellos', () => {
    expect(lineaDeSalidaHtml(texto('try `rustc --explain E0502`.', 'texto'), sinDestino)).toBe(
      '<span class="sl" data-clase="texto">try `rustc <span class="argumento">--explain</span> E0502`.\n</span>',
    );
  });

  it('el código citado y sus marcas nunca se parten', () => {
    expect(lineaDeSalidaHtml(texto('    5 |     lecturas.push(41);', 'extracto'), sinDestino)).toBe(
      '<span class="sl" data-clase="extracto">    5 |     lecturas.push(41);\n</span>',
    );
  });

  it('lo que el programa escribe en columnas tampoco', () => {
    expect(lineaDeSalidaHtml(texto('  mov    0x2fd9(%rip),%rax        # <x-y>'), sinDestino)).toBe(
      '<span class="sl" data-clase="texto" data-columnas>  mov    0x2fd9(%rip),%rax        # &lt;x-y&gt;\n</span>',
    );
  });
});

describe('las rayas de adorno', () => {
  it('se cortan al ancho de la columna en lugar de partirse en dos líneas', () => {
    const raya = '='.repeat(65);
    expect(
      lineaDeSalidaHtml({ texto: raya, clase: 'texto', ubicacion: null, propia: false }, sinDestino),
    ).toBe(
      `<span class="sl" data-clase="texto" data-raya data-auditoria="permite-recorte: raya decorativa cortada al ancho de la columna">${raya}\n</span>`,
    );
    expect(
      lineaDeSalidaHtml({ texto: 'a == b', clase: 'texto', ubicacion: null, propia: false }, sinDestino),
    ).not.toContain('data-raya');
  });
});

describe('los tabuladores', () => {
  it('en lo que se parte se convierten en espacios, porque la sangría francesa movería sus paradas', () => {
    const marco: LineaDeDiagnostico = {
      texto: '\tat Reparto.dividir(Reparto.java:3)',
      clase: 'pila',
      ubicacion: { archivo: 'Reparto.java', linea: 3, columna: null, desde: 20, hasta: 34 },
      propia: true,
    };
    expect(lineaDeSalidaHtml(marco, () => 'v')).toBe(
      '<span class="sl" data-clase="pila" data-propia style="--sangria:8">        at Reparto.dividir(' +
        '<button type="button" class="sl-lugar" popovertarget="v">Reparto.java:3</button>)\n</span>',
    );
  });

  it('en lo que va en columnas se quedan, y el navegador los alinea solo', () => {
    expect(
      lineaDeSalidaHtml(
        { texto: '\tsub    $0x8,%rsp', clase: 'texto', ubicacion: null, propia: false },
        sinDestino,
      ),
    ).toBe('<span class="sl" data-clase="texto" data-columnas>\tsub    $0x8,%rsp\n</span>');
    expect(
      lineaDeSalidaHtml({ texto: '\tendbr64', clase: 'texto', ubicacion: null, propia: false }, sinDestino),
    ).toBe('<span class="sl" data-clase="texto" data-columnas>\tendbr64\n</span>');
  });
});

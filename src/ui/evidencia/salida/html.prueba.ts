import { describe, expect, it } from 'vitest';
import type { LineaDeDiagnostico } from './diagnosticos.ts';
import { lineaDeSalidaHtml, tablaDeSalida, vistaDe } from './html.ts';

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

  it('el código citado sabe dónde empieza, detrás del número y de la raya, por si hay que partirlo', () => {
    expect(lineaDeSalidaHtml(texto('    5 |     lecturas.push(41);', 'extracto'), sinDestino)).toBe(
      '<span class="sl" data-clase="extracto" style="--sangria:12">    5 |     lecturas.push(41);\n</span>',
    );
  });

  it('una sola línea con blancos no es una tabla: no tiene nada debajo con lo que ir en columna', () => {
    const una = [texto('33eecb4f6a6db349ff167ba7b1b91b97  disco.img')];
    expect(tablaDeSalida(una)).toBeNull();
    expect(vistaDe(una, null, sinDestino)).toEqual({
      html: '<span class="sl" data-clase="texto">33eecb4f6a6db349ff167ba7b1b91b97  disco.img\n</span>',
      estilo: undefined,
    });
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
  it('se quedan como están, dentro de un hueco que mide lo que ocuparían en un terminal', () => {
    const marco: LineaDeDiagnostico = {
      texto: '\tat Reparto.dividir(Reparto.java:3)',
      clase: 'pila',
      ubicacion: { archivo: 'Reparto.java', linea: 3, columna: null, desde: 20, hasta: 34 },
      propia: true,
    };
    expect(lineaDeSalidaHtml(marco, () => 'v')).toBe(
      '<span class="sl" data-clase="pila" data-propia style="--sangria:8">' +
        '<i class="sl-blanco" style="--f:8">\t</i>at Reparto.dividir(' +
        '<button type="button" class="sl-lugar" popovertarget="v">Reparto.java:3</button>)\n</span>',
    );
  });
});

describe('una tabla', () => {
  const texto = (contenido: string): LineaDeDiagnostico => ({
    texto: contenido,
    clase: 'texto',
    ubicacion: null,
    propia: false,
  });
  const lineas = ['claves de prueba         ida', '            5000     0.51 <ms>'].map(texto);

  it('dice cuánto mide junta, lo que le sobra y por dónde se dobla, y solo la primera fila lleva el botón', () => {
    const { html, estilo } = vistaDe(lineas, tablaDeSalida(lineas), sinDestino, { hoja: 'entera' });
    expect(estilo).toBe(
      '--letras:27;--sobran:3;--dobla:max(' +
        'min(17ch, (var(--llega) - 17ch) * 9999), ' +
        'min(round(down, var(--llega), 1ch), (17ch - var(--llega)) * 9999))',
    );
    expect(html).toBe(
      '<span class="sl" data-clase="texto" data-fila>claves de prueba<i class="sl-blanco" style="--f:6;--s:3">         </i>ida' +
        '<button type="button" class="sl-doblez" popovertarget="entera" aria-label="Desplegar la salida entera"></button>\n</span>' +
        '<span class="sl" data-clase="texto" data-fila>            5000<i class="sl-blanco" style="--f:2;--s:3">     </i>0.51 &lt;ms&gt;\n</span>',
    );
  });

  it('una línea de texto que la acompaña se sigue partiendo', () => {
    const { html } = vistaDe(
      [texto('Una frase larga antes de la tabla.'), ...lineas],
      tablaDeSalida([texto('Una frase larga antes de la tabla.'), ...lineas]),
      sinDestino,
    );
    expect(html).toContain('<span class="sl" data-clase="texto">Una frase larga antes de la tabla.\n</span>');
    expect(html.match(/data-fila/gu)).toHaveLength(2);
  });
});

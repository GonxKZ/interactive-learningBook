import type { Bloque, Documento } from '#dominio/prosa/documento.ts';
import { describe, expect, it } from 'vitest';
import { extraerMdx } from './extraer-mdx.ts';

const mdx = (fuente: string): Documento => extraerMdx(fuente, { formato: 'mdx', nivelDePartida: 1 });
const md = (fuente: string): Documento => extraerMdx(fuente, { formato: 'md', nivelDePartida: 0 });

const textoDe = (bloque: Bloque): string => bloque.piezas.map((pieza) => pieza.texto).join('');

/** Los bloques en una forma fácil de comparar: clase, lo que se lee y, si los tiene, nivel y grupo. */
const resumen = (documento: Documento): string[] =>
  documento.bloques.map((bloque) =>
    [bloque.clase, bloque.nivel, bloque.grupo, textoDe(bloque)]
      .filter((parte) => parte !== undefined)
      .join(' | '),
  );

/** Cada pieza de prosa está escrita tal cual en su sitio del archivo. */
function comprobarPosiciones(fuente: string, documento: Documento): void {
  for (const bloque of documento.bloques) {
    for (const pieza of bloque.piezas.filter(({ clase }) => clase === 'texto')) {
      expect(fuente.slice(pieza.inicio, pieza.inicio + pieza.texto.length)).toBe(pieza.texto);
    }
  }
}

describe('párrafos y titulares', () => {
  it('lee los titulares con su nivel y el texto de los párrafos sin marcas', () => {
    const fuente =
      '## Un título\n\nTexto con **negrita**, *cursiva*, `código` y [un enlace](https://x.org).\n';
    const leido = mdx(fuente);
    expect(resumen(leido)).toEqual([
      'titulo | 2 | Un título',
      'parrafo | Texto con negrita, cursiva, código y un enlace.',
    ]);
    expect(leido.nivelDePartida).toBe(1);
    comprobarPosiciones(fuente, leido);
  });

  it('sabe qué párrafos presentan algo que no es un párrafo: un programa, una cita, una lista o un componente', () => {
    const fuente = [
      'Lo compila con',
      '```sh\ngcc a.c\n```',
      'Y lo cita así,',
      '{/* la cita es de 1978 */}',
      '> Una cita.',
      'Un párrafo normal.',
      'Otro párrafo normal.',
      'Los pasos son',
      '- uno\n- dos',
      'Y el componente',
      '<Codigo ejemplo="a/b" archivo="c.c" />',
      'El último.',
    ].join('\n\n');
    expect(
      mdx(fuente)
        .bloques.filter((bloque) => bloque.clase === 'parrafo')
        .map((bloque) => [textoDe(bloque), bloque.presenta === true]),
    ).toEqual([
      ['Lo compila con', true],
      ['Y lo cita así,', true],
      ['Un párrafo normal.', false],
      ['Otro párrafo normal.', false],
      ['Los pasos son', true],
      ['Y el componente', true],
      ['El último.', false],
    ]);
  });

  it('marca la negrita, la cursiva, el código y las fórmulas', () => {
    const [parrafo] = mdx('Con **fuerte *y* más**, `x = 1` y $a^2$.').bloques;
    expect(
      parrafo?.piezas.map(({ clase, texto, negrita, cursiva }) => [
        clase,
        texto,
        negrita ?? false,
        cursiva ?? false,
      ]),
    ).toEqual([
      ['texto', 'Con ', false, false],
      ['texto', 'fuerte ', true, false],
      ['texto', 'y', true, true],
      ['texto', ' más', true, false],
      ['texto', ', ', false, false],
      ['codigo', 'x = 1', false, false],
      ['texto', ' y ', false, false],
      ['formula', 'a^2', false, false],
      ['texto', '.', false, false],
    ]);
  });

  it('coloca cada pieza en su sitio aunque haya escapes y líneas partidas', () => {
    const fuente = 'Uno \\* dos\ny tres.\n\n- Un punto\n  que sigue.\n';
    const leido = mdx(fuente);
    expect(resumen(leido)).toEqual(['parrafo | Uno * dos\ny tres.', 'elemento | 1 | Un punto\nque sigue.']);
    comprobarPosiciones(fuente, leido);
    expect(leido.bloques[0]?.inicio).toBe(0);
    expect(leido.bloques[0]?.fin).toBe(18);
  });

  it('un salto de línea forzado se lee como salto de línea', () => {
    expect(resumen(mdx('Uno\\\ndos.'))).toEqual(['parrafo | Uno\ndos.']);
  });
});

describe('listas y tablas', () => {
  it('cada lista es un grupo, y las anidadas también', () => {
    expect(resumen(mdx('- uno\n- dos\n  - dentro\n\nPárrafo.\n\n1. otra\n'))).toEqual([
      'elemento | 1 | uno',
      'elemento | 1 | dos',
      'elemento | 2 | dentro',
      'parrafo | Párrafo.',
      'elemento | 3 | otra',
    ]);
  });

  it('cada celda de una tabla es un bloque y la fila de guiones no cuenta', () => {
    const fuente = '| Zona | Crece |\n|:-----|------:|\n| pila | `abajo` |\n';
    const leido = mdx(fuente);
    expect(resumen(leido)).toEqual([
      'celda | 1 | Zona',
      'celda | 1 | Crece',
      'celda | 1 | pila',
      'celda | 1 | abajo',
    ]);
    comprobarPosiciones(fuente, leido);
  });
});

describe('lo que no es prosa del autor', () => {
  it('se salta las citas, el código, las fórmulas en bloque y las importaciones', () => {
    const fuente = [
      "import X from './x.ts';",
      '> Una cita textual.',
      '```c\nint x;\n```',
      '$$\na^2\n$$',
      'Lo único que se revisa.',
    ].join('\n\n');
    expect(resumen(mdx(fuente))).toEqual(['parrafo | Lo único que se revisa.']);
  });

  it('una línea horizontal es un separador', () => {
    expect(resumen(mdx('Uno.\n\n---\n\nDos.'))).toEqual(['parrafo | Uno.', 'separador | ', 'parrafo | Dos.']);
  });
});

describe('componentes', () => {
  it('lee los atributos que se ven y el texto de dentro', () => {
    const fuente =
      '<Nota titulo="Ojo aquí">\n\nDentro de la nota.\n\n</Nota>\n\nUsa la <T id="tlb" adelanto="una memoria `diminuta`">TLB</T> y <Define id="pila">pila</Define>.';
    const leido = mdx(fuente);
    expect(resumen(leido)).toEqual([
      'titulo | Ojo aquí',
      'parrafo | Dentro de la nota.',
      'parrafo | Usa la TLB y pila.',
      'dato | una memoria diminuta',
    ]);
    comprobarPosiciones(fuente, leido);
    expect(leido.bloques[3]?.piezas.map(({ clase }) => clase)).toEqual(['texto', 'codigo']);
  });

  it('sabe qué palabras abren su ficha, con la negrita y la cursiva que lleven', () => {
    const { bloques } = mdx(
      'Un <T id="a">**marco** nuevo</T>, una <Define id="b">pila</Define> y <Epi>otro</Epi>.',
    );
    const enlazadas = bloques.flatMap(({ piezas }) => piezas).filter(({ enlazada }) => enlazada === true);
    expect(enlazadas.map(({ texto, negrita }) => [texto, negrita])).toEqual([
      ['marco', true],
      [' nuevo', undefined],
      ['pila', undefined],
    ]);
  });

  it('las opciones de una predicción son rótulos y su pregunta un dato suelto', () => {
    const fuente =
      '<Predice id="p" pregunta="¿Qué imprime `main`?">\n  <Opcion>Nada</Opcion>\n  <Opcion correcta salida={\'x\'}>Un cero</Opcion>\n  <Respuesta>Imprime un cero.</Respuesta>\n</Predice>';
    expect(resumen(mdx(fuente))).toEqual([
      'dato | ¿Qué imprime main?',
      'rotulo | Nada',
      'rotulo | Un cero',
      'parrafo | Imprime un cero.',
    ]);
  });

  it('se salta los componentes que no llevan prosa, también en medio de una frase', () => {
    const fuente =
      'Lo pierden <F id="05-x" en="§5" />. Mira:\n\n<Codigo ejemplo="a/b" archivo="c.c" />\n\n<Mito n="3">Texto del mito</Mito>';
    expect(resumen(mdx(fuente))).toEqual(['parrafo | Lo pierden . Mira:']);
  });
});

describe('excepciones escritas junto al texto', () => {
  it('un comentario suelto se aplica al bloque siguiente', () => {
    const fuente = '{/* prosa-permite triada: es una cita */}\n\n- uno\n- dos\n';
    const { comentarios } = mdx(fuente);
    expect(comentarios).toEqual([
      {
        texto: ' prosa-permite triada: es una cita ',
        inicio: 0,
        fin: 41,
        alcance: { inicio: 43, fin: 54 },
      },
    ]);
  });

  it('un comentario dentro de un párrafo se aplica a ese párrafo', () => {
    const fuente = 'Uno {/* prosa-permite x: y */} dos.';
    expect(mdx(fuente).comentarios[0]?.alcance).toEqual({ inicio: 0, fin: 35 });
  });

  it('el último comentario de un componente se aplica al componente', () => {
    const fuente = '<Nota titulo="A">\n\nTexto.\n\n{/* prosa-permite x: y */}\n\n</Nota>';
    expect(mdx(fuente).comentarios[0]?.alcance).toEqual({ inicio: 0, fin: fuente.length });
  });

  it('las expresiones que no son comentarios no cuentan', () => {
    expect(mdx('{1 + 1}\n\nTexto {x}.').comentarios).toEqual([]);
  });
});

describe('Markdown sin componentes', () => {
  it('lee el título propio y los comentarios de HTML', () => {
    const fuente = '# Guía\n\n<!-- prosa-permite triada: ejemplo -->\nRápido, seguro y fiable.\n';
    const leido = md(fuente);
    expect(resumen(leido)).toEqual(['titulo | 1 | Guía', 'parrafo | Rápido, seguro y fiable.']);
    expect(leido.nivelDePartida).toBe(0);
    expect(leido.comentarios.map(({ texto, alcance }) => [texto, alcance])).toEqual([
      [' prosa-permite triada: ejemplo ', { inicio: 47, fin: 71 }],
    ]);
  });

  it('se salta la cabecera de metadatos', () => {
    expect(resumen(md('---\ntitulo: Algo\n---\n\nTexto.'))).toEqual(['parrafo | Texto.']);
  });
});

import type { Bloque, Documento } from '#dominio/prosa/documento.ts';
import { describe, expect, it } from 'vitest';
import { extraerJson, extraerJsonl, extraerTextos, extraerTs, terminosDe } from './extraer-ts.ts';

const leer = (fuente: string): Documento => extraerTs(fuente, 'datos.ts');
const textoDe = (bloque: Bloque): string => bloque.piezas.map((pieza) => pieza.texto).join('');
const resumen = (documento: Documento): string[] =>
  documento.bloques.map((bloque) => `${bloque.clase} | ${textoDe(bloque)}`);

function comprobarPosiciones(fuente: string, documento: Documento): void {
  for (const bloque of documento.bloques) {
    for (const pieza of bloque.piezas.filter(({ clase }) => clase === 'texto')) {
      expect(fuente.slice(pieza.inicio, pieza.inicio + pieza.texto.length)).toBe(pieza.texto);
    }
  }
}

describe('datos escritos en TypeScript', () => {
  it('lee los campos que se ven en la página y deja los demás', () => {
    const fuente = [
      'export const pieza = {',
      "  id: 'pila-de-llamadas',",
      "  nombre: 'Pila de llamadas',",
      "  titulo: 'Dónde vive cada llamada',",
      '  queEs: "La zona donde cada llamada guarda lo suyo.",',
      '  porQue: `Sin ella no se podría volver.`,',
      "  ruta: 'contenido/v2/pila.mdx',",
      "  codigo: 'int x;',",
      "  cifras: [{ nombre: 'Tamaño', valor: '8 MiB' }],",
      '};',
    ].join('\n');
    const leido = leer(fuente);
    expect(resumen(leido)).toEqual([
      'rotulo | Pila de llamadas',
      'titulo | Dónde vive cada llamada',
      'dato | La zona donde cada llamada guarda lo suyo.',
      'dato | Sin ella no se podría volver.',
      'rotulo | Tamaño',
      'dato | 8 MiB',
    ]);
    comprobarPosiciones(fuente, leido);
  });

  it('lee cada texto de una lista, y las opciones solo si son una lista', () => {
    const fuente = [
      'const a = {',
      "  detalle: ['Primero.', 'Segundo.'] as const,",
      "  opciones: ['Sí', 'No'],",
      '};',
      "const b = { opciones: '-O2 -g' };",
    ].join('\n');
    expect(resumen(leer(fuente))).toEqual([
      'dato | Primero.',
      'dato | Segundo.',
      'rotulo | Sí',
      'rotulo | No',
    ]);
  });

  it('entiende el marcado de los datos y los escapes de la cadena', () => {
    const fuente = "const x = { explicacion: 'Usa `malloc` y **nunca** *free*, dijo L\\'Hôpital.' };";
    const leido = leer(fuente);
    const [bloque] = leido.bloques;
    expect(bloque === undefined ? '' : textoDe(bloque)).toBe("Usa malloc y nunca free, dijo L'Hôpital.");
    expect(
      bloque?.piezas.map(({ clase, negrita, cursiva }) => [clase, negrita ?? false, cursiva ?? false]),
    ).toEqual([
      ['texto', false, false],
      ['codigo', false, false],
      ['texto', false, false],
      ['texto', true, false],
      ['texto', false, false],
      ['texto', false, true],
      ['texto', false, false],
      ['texto', false, false],
    ]);
    comprobarPosiciones(fuente, leido);
  });

  it('lee lo que una lámina o un laboratorio dice que deja fuera y lo que reproduce', () => {
    const fuente = [
      'export const lamina = {',
      "  titulo: 'La línea de caché',",
      "  omite: ['No dibuja el TLB.', 'Dibuja una sola vía.'],",
      "  representa: ['El orden de las fases.'],",
      '};',
    ].join('\n');
    const leido = leer(fuente);
    expect(resumen(leido)).toEqual([
      'titulo | La línea de caché',
      'dato | No dibuja el TLB.',
      'dato | Dibuja una sola vía.',
      'dato | El orden de las fases.',
    ]);
    comprobarPosiciones(fuente, leido);
  });

  it('se salta las cadenas que no son de un campo', () => {
    expect(resumen(leer("const y = 'Suelta.';\nconst z = { codigo: `int ${y};` };"))).toEqual([]);
  });

  it('de una plantilla con huecos y de una condición lee todo lo que puede salir', () => {
    const fuente = [
      'const x = {',
      '  resumen: `Hay ${n} **zonas**.`,',
      "  porQue: n === 1 ? 'Es la única.' : `Son ${n}\\u202F000.`,",
      "  detalle: ['Uno.', n > 1 ? 'Otro.' : 'Nada.'],",
      "  opciones: n > 1 ? ['Sí', 'No'] : 'ninguna',",
      '};',
    ].join('\n');
    const leido = leer(fuente);
    expect(resumen(leido)).toEqual([
      'dato | Hay ${…} zonas.',
      'dato | Es la única.',
      'dato | Son ${…}\u202F000.',
      'dato | Uno.',
      'dato | Otro.',
      'dato | Nada.',
      'rotulo | Sí',
      'rotulo | No',
    ]);
    const huecos = leido.bloques.flatMap(({ piezas }) => piezas.filter(({ clase }) => clase === 'codigo'));
    expect(huecos.map(({ inicio }) => fuente.slice(inicio, inicio + 4))).toEqual(['${n}', '${n}']);
  });

  it('un comentario delante de un campo es una excepción para ese campo', () => {
    const fuente =
      "const x = {\n  // prosa-permite triada: es la definición de la norma\n  queEs: 'Rápido, seguro y fiable.',\n};";
    const { comentarios } = leer(fuente);
    const inicio = fuente.indexOf('queEs');
    expect(comentarios).toEqual([
      {
        texto: ' prosa-permite triada: es la definición de la norma',
        inicio: fuente.indexOf('//'),
        fin: fuente.indexOf('\n  queEs'),
        alcance: { inicio, fin: fuente.indexOf(',\n};') },
      },
    ]);
  });

  it('un comentario de bloque delante de un texto de una lista vale para ese texto', () => {
    const fuente = "const x = { detalle: [/* prosa-permite triada: cita */ 'Uno, dos y tres.', 'Otro.'] };";
    const [comentario] = leer(fuente).comentarios;
    expect(comentario?.texto).toBe(' prosa-permite triada: cita ');
    expect(comentario?.alcance).toEqual({ inicio: fuente.indexOf("'Uno"), fin: fuente.indexOf(", 'Otro") });
  });
});

describe('relatos de una lámina', () => {
  const enUnRelato = (...parrafos: string[]): string =>
    [
      'export const RELATOS = {',
      '  condensador: {',
      '    apartados: [',
      `      { titulo: 'Por dónde se le van', parrafos: [${parrafos.map((parrafo) => `'${parrafo}'`).join(', ')}] },`,
      '    ],',
      '  },',
      '};',
    ].join('\n');

  it('lee cada párrafo como un párrafo del libro, con el título de su apartado', () => {
    const fuente = enUnRelato('Se le van solos.', 'Y nadie lo toca.');
    const leido = leer(fuente);
    expect(resumen(leido)).toEqual([
      'titulo | Por dónde se le van',
      'parrafo | Se le van solos.',
      'parrafo | Y nadie lo toca.',
    ]);
    comprobarPosiciones(fuente, leido);
  });

  it('se queda con lo que se ve: ni el destino de un enlace ni la obra que se cita', () => {
    const fuente = enUnRelato(
      'Los reparte con la [línea de bit](linea-de-bit), [al leerlo](caso:leer).{rowhammer §2.4 y figura 2.5, pp. 3-14 del artículo} Llama a [`swapgs`](cambio) si es *dynamic*.',
    );
    const leido = leer(fuente);
    expect(resumen(leido).slice(1)).toEqual([
      'parrafo | Los reparte con la línea de bit, al leerlo. Llama a swapgs si es dynamic.',
    ]);
    comprobarPosiciones(fuente, leido);
    const piezas = leido.bloques[1]?.piezas ?? [];
    expect(piezas.filter(({ clase }) => clase === 'codigo').map(({ texto }) => texto)).toEqual(['swapgs']);
    expect(piezas.filter(({ cursiva }) => cursiva === true).map(({ texto }) => texto)).toEqual(['dynamic']);
    expect(fuente.slice(piezas.at(-1)?.inicio)).toMatch(/^\.'/u);
  });

  it('dice dónde está cada palabra aunque el código lleve dentro las marcas del relato', () => {
    const fuente = enUnRelato(
      'Con [`[x](y)` y `f(z)`](pieza), ‹la (otra)›.{obra §2 (nota)} Son 15\\u202F`000` y `{a}`.',
    );
    const piezas = leer(fuente).bloques[1]?.piezas ?? [];
    expect(piezas.map(({ texto }) => texto).join('')).toBe(
      'Con [x](y) y f(z), la (otra). Son 15\u202F000 y {a}.',
    );
    for (const { texto, inicio } of piezas) {
      // El espacio fino está escrito con un escape, que ocupa más de lo que se ve.
      const escrito = fuente.slice(inicio).replace('\\u202F', '\u202F');
      expect(escrito.slice(0, texto.length)).toBe(texto);
    }
  });

  it('lee también el párrafo que se escribe con una plantilla o con una función', () => {
    const fuente = [
      'const vaso = (n: number): Relato => ({',
      '  apartados: [{ parrafos: [`El vaso ${n} da a la [línea](linea-${n}).{obra p. ${n}} Y \\`${n}\\` es suyo.`] }],',
      '});',
    ].join('\n');
    expect(resumen(leer(fuente))).toEqual(['parrafo | El vaso ${…} da a la línea. Y ${…} es suyo.']);
  });

  it('un párrafo con una marca sin cerrar se lee entero', () => {
    expect(resumen(leer(enUnRelato('Queda [a medias.'))).slice(1)).toEqual(['parrafo | Queda [a medias.']);
  });
});

describe('textos de un laboratorio o de un instrumento', () => {
  const FUENTE = [
    "import type { Estado } from '#dominio/laboratorios/lab02/estado.ts';",
    'const cuenta = (n: number): string => `Quedan ${numero(n)} trozos de **${kib(n)}** libres`;',
    'function describir(orden: Orden): string {',
    "  if (orden.tipo === 'cargar') return 'El sistema carga el programa';",
    '  // prosa-permite resumen: lo dice así el lector',
    "  return 'En resumen, acaba';",
    '}',
    'const escena = {',
    "  id: 'sin-limite',",
    "  titulo: 'La máquina sin el límite',",
    '  explicacion: ({ limite }) => `El límite es ${limite}`,',
    "  valor: '4.096',",
    "  texto: 'extern int *p;\\nextern int *q;',",
    "  codigo: 'struct S { int n; }',",
    '};',
  ].join('\n');

  it('lee toda cadena que sea una frase o un número, y deja los identificadores, las rutas y el código', () => {
    const leido = extraerTextos(FUENTE, 'textos.ts');
    expect(resumen(leido).filter((texto) => !texto.includes('#dominio'))).toEqual([
      'dato | Quedan ${…} trozos de ${…} libres',
      'dato | El sistema carga el programa',
      'dato | En resumen, acaba',
      'titulo | La máquina sin el límite',
      'dato | El límite es ${…}',
      'dato | 4.096',
    ]);
    comprobarPosiciones(FUENTE, leido);
  });

  it('un hueco cuenta como código, está en su sitio y conserva la negrita que lo rodea', () => {
    const [bloque] = extraerTextos(FUENTE, 'textos.ts').bloques.filter((leido) =>
      textoDe(leido).includes('Quedan'),
    );
    const huecos = bloque?.piezas.filter(({ clase }) => clase === 'codigo') ?? [];
    expect(huecos.map(({ inicio }) => FUENTE.slice(inicio, inicio + 6))).toEqual(['${nume', '${kib(']);
    expect(huecos.map(({ negrita }) => negrita)).toEqual([undefined, true]);
  });

  it('un código que se abre antes de un hueco y se cierra después sigue siendo código', () => {
    const [bloque] = extraerTextos(
      'const x = `Llama a \\`free(${p}, 4.096)\\` y sale`;',
      'textos.ts',
    ).bloques;
    expect(bloque?.piezas.filter(({ clase }) => clase === 'texto').map(({ texto }) => texto)).toEqual([
      'Llama a ',
      ' y sale',
    ]);
  });

  it('un comentario delante de un campo o de un return vale para lo que hay dentro, y se lee una vez', () => {
    const { comentarios } = extraerTextos(FUENTE, 'textos.ts');
    expect(comentarios.map(({ texto }) => texto)).toEqual([' prosa-permite resumen: lo dice así el lector']);
    const enCampo = "const x = {\n  // prosa-permite resumen: así es\n  otro: () => 'En resumen, acaba',\n};";
    const [comentario, ...resto] = extraerTextos(enCampo, 'textos.ts').comentarios;
    expect(resto).toEqual([]);
    expect(enCampo.slice(comentario?.alcance.inicio, comentario?.alcance.fin)).toBe(
      "otro: () => 'En resumen, acaba'",
    );
  });
});

describe('manifiesto de un ejemplo, en JSON', () => {
  it('lee los títulos, las notas y las amenazas, y deja las órdenes y lo que imprime', () => {
    const fuente = JSON.stringify(
      {
        id: 'a/b',
        titulo: 'Uno de 200 000 bytes',
        pasos: [
          { titulo: 'Con GCC', orden: 'gcc -O2 a.c', espera: { salida: { contiene: ['Cabe destacar'] } } },
        ],
        medicion: { amenazas: ['La máquina estaba compartida.'] },
      },
      null,
      2,
    );
    const leido = extraerJson(fuente, 'manifiesto.json');
    expect(resumen(leido)).toEqual([
      'titulo | Uno de 200 000 bytes',
      'titulo | Con GCC',
      'dato | La máquina estaba compartida.',
    ]);
    comprobarPosiciones(fuente, leido);
  });

  it('dice que no es JSON', () => {
    expect(() => extraerJson('{ "titulo": ', 'manifiesto.json')).toThrow('El archivo no es JSON.');
  });
});

describe('fichas de las obras, una por línea en JSON', () => {
  it('lee lo que se ve de cada ficha, en su sitio del archivo, y se salta las líneas en blanco', () => {
    const fuente = [
      '{"id":"una-obra","resumen":"Usa `malloc` y dice \\"no\\".","porQueImporta":"Enseña a *leer*."}',
      '',
      '{"id": "otra-obra", "resumen": "Son dos páginas.", "porQueImporta": "Es corta."}',
      '',
    ].join('\n');
    const leido = extraerJsonl(fuente, '05.jsonl');
    expect(resumen(leido)).toEqual([
      'dato | Usa malloc y dice "no".',
      'dato | Enseña a leer.',
      'dato | Son dos páginas.',
      'dato | Es corta.',
    ]);
    comprobarPosiciones(fuente, leido);
    expect(leido.bloques.map(({ inicio, fin }) => fuente.slice(inicio, fin))).toEqual([
      '"Usa `malloc` y dice \\"no\\"."',
      '"Enseña a *leer*."',
      '"Son dos páginas."',
      '"Es corta."',
    ]);
  });

  it('dice en qué línea está lo que no es JSON', () => {
    const fuente = '{"id":"a","resumen":"Bien."}\n{"id":"b","resumen":"Falta la llave."\n';
    expect(() => extraerJsonl(fuente, '05.jsonl')).toThrow(
      expect.objectContaining({ message: 'La línea 2 no es JSON.', place: { offset: 29 } }),
    );
  });
});

describe('palabras de la ontología', () => {
  it('reúne el nombre, el nombre en inglés y las variantes de cada término, en minúsculas', () => {
    const fuente = [
      'export const cache = definirTermino({',
      "  id: 'cache',",
      "  nombre: 'Memoria caché',",
      "  ingles: 'cache',",
      "  variantes: ['caché', 'Cachés'],",
      "  definicion: 'Una copia pequeña y cercana.',",
      '});',
      "const otra = { nombre: 'No es un término' };",
    ].join('\n');
    expect(terminosDe(fuente, 'cache.ts')).toEqual(['memoria caché', 'cache', 'caché', 'cachés']);
  });
});

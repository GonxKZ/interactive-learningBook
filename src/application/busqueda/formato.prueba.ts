import { describe, expect, it } from 'vitest';
import { LIBRO } from './_pruebas/libro-pequeno.ts';
import { codificarNombrados, decodificarNombrados } from './formato.ts';
import type { Nombrado } from './nombrados.ts';

const cosa = (
  elemento: Nombrado['elemento'],
  titulo: string,
  contexto: string,
  datos: string[] = [],
): Nombrado => ({
  elemento,
  titulo,
  contexto,
  alias: [],
  datos,
  explica: [],
});

const veces = (texto: string, trozo: string): number => texto.split(trozo).length - 1;

describe('el índice de nombres de viaje', () => {
  it('se lee igual que se escribió', () => {
    expect(decodificarNombrados(codificarNombrados(LIBRO))).toEqual(LIBRO);
  });

  it('una lista vacía también', () => {
    expect(decodificarNombrados(codificarNombrados([]))).toEqual([]);
  });

  it('dice la clase una vez por cada tramo de elementos de la misma clase', () => {
    const terminos = LIBRO.filter(({ elemento }) => elemento.startsWith('termino:'));
    expect(terminos.length).toBeGreaterThan(1);
    expect(veces(codificarNombrados(terminos), 'termino')).toBe(1);
  });

  it('no escribe el identificador cuando sale del título, con tildes o sin ellas', () => {
    const lista = [
      cosa(
        'seccion:ambito-y-vida#la-palabra-y-el-objeto-al-que-señala',
        'La palabra y el objeto al que señala',
        '2·1',
      ),
      cosa('termino:comparticion-falsa', 'compartición falsa', 'Término, en inglés false sharing'),
      cosa('capitulo:ambito-y-vida', 'Ámbito y vida', 'Capítulo 2·1'),
    ];
    const codificado = codificarNombrados(lista);
    expect(codificado).not.toContain('la-palabra');
    expect(codificado).not.toContain('comparticion-falsa');
    expect(codificado).not.toContain('ambito-y-vida"');
    expect(decodificarNombrados(codificado)).toEqual(lista);
  });

  it('escribe una vez lo que comparten las piezas seguidas de una lámina', () => {
    const lista = [
      cosa('pieza:lam-tlb#entrada', 'Entrada', 'Pieza de «La TLB por dentro»'),
      cosa('pieza:lam-tlb#etiqueta', 'Etiqueta', 'Pieza de «La TLB por dentro»'),
      cosa('pieza:lam-tlb#marco', 'Número de marco', 'Pieza de «La TLB por dentro»'),
    ];
    const codificado = codificarNombrados(lista);
    expect(veces(codificado, 'lam-tlb')).toBe(1);
    expect(veces(codificado, 'Pieza de')).toBe(1);
    expect(decodificarNombrados(codificado)).toEqual(lista);
  });

  it('no repite los autores y el año de una obra si ya están en su contexto', () => {
    const lista = [
      cosa(
        'recurso:lamport-1978-time-clocks',
        'Time, Clocks, and the Ordering of Events',
        'Leslie Lamport, 1978',
        ['Leslie Lamport', '1978'],
      ),
    ];
    const codificado = codificarNombrados(lista);
    expect(veces(codificado, 'Leslie Lamport')).toBe(1);
    expect(decodificarNombrados(codificado)).toEqual(lista);
  });

  it('las columnas que no hacen falta no se escriben', () => {
    const codificado = codificarNombrados([cosa('termino:tlb', 'TLB', 'Término')]);
    for (const columna of ['antes', 'alias', 'datos', 'explica']) expect(codificado).not.toContain(columna);
  });

  it('un título con signos o cifras da el identificador que le pone Astro o el que se escribe a mano', () => {
    const lista = [
      cosa('seccion:c#c20-y-el-módulo-3', 'C++20 y el módulo 3', '3·1'),
      cosa('seccion:c#c20--el-módulo', '«C20 – el módulo»', '3·1'),
      cosa('termino:tabla-de-paginas-de-4-kib', '¿Tabla  de páginas (de 4 KiB)?', 'Término'),
    ];
    const codificado = codificarNombrados(lista);
    expect(codificado).not.toContain('c20');
    expect(codificado).not.toContain('tabla-de');
    expect(decodificarNombrados(codificado)).toEqual(lista);
  });

  it('dos obras con parte de los autores en común guardan cada una los suyos', () => {
    const lista = [
      cosa('recurso:a', 'A', 'Ana Ruiz, Luis Gil, 1978', ['Ana Ruiz', 'Eva Paz', '1978']),
      cosa('recurso:b', 'B', 'Ana Ruiz, 1980', ['Ana Ruiz', '1980', '1979']),
    ];
    expect(decodificarNombrados(codificarNombrados(lista))).toEqual(lista);
  });

  it('explicar algo que no está en el índice es un error de quien lo escribe', () => {
    const suelto: Nombrado = { ...cosa('capitulo:tlb', 'TLB', '2·8'), explica: ['termino:tlb'] };
    expect(() => codificarNombrados([suelto])).toThrow(
      'capitulo:tlb explica termino:tlb, que no está en el índice',
    );
  });

  it('un índice de otra versión se rechaza con un mensaje que dice qué pasa', () => {
    expect(() => decodificarNombrados('{"version":2,"grupos":[]}')).toThrow(
      'El índice de nombres es de la versión 2 y este buscador lee la 1',
    );
  });

  const grupo = (resto: string): string =>
    `{"version":1,"grupos":[{"clase":"termino","ids":["tlb"],"titulos":["TLB"],"contextos":["Término"]${resto}}]}`;

  it('el grupo que sirve de base a los casos rotos se lee bien', () => {
    expect(decodificarNombrados(grupo(''))).toEqual([cosa('termino:tlb', 'TLB', 'Término')]);
  });

  it.each([
    ['', 'no es JSON'],
    ['[]', 'no dice de qué versión es'],
    ['{"version":1}', 'no tiene grupos'],
    ['{"version":1,"grupos":[["termino"]]}', 'un grupo no es un objeto'],
    [grupo('').replace('"termino"', '"planeta"'), 'la clase "planeta" no existe'],
    [
      '{"version":1,"grupos":[{"clase":"termino","ids":["tlb"],"contextos":["T"]}]}',
      'falta la columna titulos',
    ],
    [grupo('').replace('["TLB"]', '[3]'), 'la columna titulos tiene entradas que no valen'],
    [grupo('').replace('["TLB"]', '["TLB","TLB"]'), 'a la columna ids le faltan entradas'],
    ['3', 'no dice de qué versión es'],
    ['null', 'no dice de qué versión es'],
    ['{}', 'no dice de qué versión es'],
    ['{"version":1,"grupos":[null]}', 'un grupo no es un objeto'],
    ['{"version":1,"grupos":[3]}', 'un grupo no es un objeto'],
    [grupo('').replace('["Término"]', '[]'), 'a la columna contextos le faltan entradas'],
    [grupo('').replace('["Término"]', '[3]'), 'la columna contextos tiene entradas que no valen'],
    [
      '{"version":1,"grupos":[{"clase":"termino","ids":["a"],"titulos":["A"]}]}',
      'falta la columna contextos',
    ],
    [
      '{"version":1,"grupos":[{"clase":"termino","titulos":["A"],"contextos":["T"]}]}',
      'falta la columna ids',
    ],
    [grupo(',"antes":[]'), 'a la columna antes le faltan entradas'],
    [grupo(',"alias":[]'), 'a la columna alias le faltan entradas'],
    [grupo(',"datos":[]'), 'a la columna datos le faltan entradas'],
    [grupo(',"explica":[]'), 'a la columna explica le faltan entradas'],
    [grupo('').replace('["tlb"]', '["tlb","dtlb"]'), 'a la columna ids le sobran entradas'],
    [grupo('').replace('["tlb"]', '[2]'), 'la columna ids tiene entradas que no valen'],
    [
      grupo('').replace('["Término"]', '[0]'),
      'el contexto en termino dice que repite el de antes, pero es el primero',
    ],
    [grupo(',"antes":[0]'), 'el padre en termino dice que repite el de antes, pero es el primero'],
    [grupo(',"alias":[["a",1]]'), 'la columna alias tiene entradas que no valen'],
    [grupo(',"datos":[1]'), 'la columna datos tiene entradas que no valen'],
    [grupo(',"explica":[[0.5]]'), 'la columna explica tiene entradas que no valen'],
    [grupo(',"explica":[[7]]'), 'termino:tlb explica la entrada 7, que no existe'],
  ])('un índice roto se rechaza diciendo por qué: %s', (texto, motivo) => {
    expect(() => decodificarNombrados(texto)).toThrow(`El índice de nombres está roto: ${motivo}`);
  });
});

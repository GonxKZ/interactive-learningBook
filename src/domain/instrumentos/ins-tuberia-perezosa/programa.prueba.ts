import { describe, expect, it } from 'vitest';
import { evaluar } from './expresion.ts';
import type { Valor } from './expresion.ts';
import { leer } from './programa.ts';
import type { Tuberia } from './programa.ts';

function leida(texto: string): Tuberia {
  const tuberia = leer(texto);
  if ('error' in tuberia) throw new Error(tuberia.error);
  return tuberia;
}
const queFalla = (texto: string): string => {
  const tuberia = leer(texto);
  return 'error' in tuberia ? tuberia.error : 'se entiende';
};
/** Lo que da una lambda con un elemento, puesta en un `map` o en un `filter`. */
function da(lambda: string, valor: Valor): Valor | boolean | null {
  const fuente = typeof valor === 'string' ? '"a"' : '1';
  const conMap = leer(`Stream.of(${fuente}).map(${lambda}).toList()`);
  const tuberia = 'error' in conMap ? leida(`Stream.of(${fuente}).filter(${lambda}).toList()`) : conMap;
  const [etapa] = tuberia.etapas;
  if (etapa === undefined || !('expresion' in etapa)) throw new Error('No hay lambda');
  return evaluar(etapa.expresion, valor);
}

describe('la fuente', () => {
  it('puede ser una lista, de números o de textos', () => {
    expect(leida('Stream.of(3, -1, 2).toList()').fuente).toMatchObject({
      tipo: 'lista',
      valores: [3, -1, 2],
    });
    expect(leida('List.of("sol", "re").stream().toList()').fuente).toMatchObject({
      tipo: 'lista',
      valores: ['sol', 're'],
      texto: 'List.of("sol", "re").stream()',
    });
  });

  it('un intervalo, con su final o sin él', () => {
    expect(leida('IntStream.range(1, 4).boxed().toList()').fuente).toMatchObject({ valores: [1, 2, 3] });
    expect(leida('IntStream.rangeClosed(1, 4).boxed().toList()').fuente).toMatchObject({
      valores: [1, 2, 3, 4],
    });
  });

  it('o una que no se acaba', () => {
    expect(leida('Stream.iterate(1, n -> n * 2).limit(3).toList()').fuente).toMatchObject({
      tipo: 'iterate',
      primero: 1,
    });
  });
});

describe('las operaciones', () => {
  it('guardan su texto como se ha escrito, en un renglón', () => {
    const { etapas, final } = leida(
      'Stream.of(3, 1)\n  .filter(n ->\n     n > 1)\n  .sorted()\n  .limit(2)\n  .findFirst();',
    );
    expect(etapas.map(({ op, texto }) => [op, texto])).toEqual([
      ['filter', '.filter(n -> n > 1)'],
      ['sorted', '.sorted()'],
      ['limit', '.limit(2)'],
    ]);
    expect(final).toMatchObject({ op: 'findFirst', texto: '.findFirst()' });
  });

  it('un segundo `sorted` no tiene nada que hacer si siguen ordenados', () => {
    const deOrdenar = (texto: string): readonly boolean[] =>
      leida(texto).etapas.flatMap((etapa) => (etapa.op === 'sorted' ? [etapa.yaLoEstan] : []));
    expect(deOrdenar('Stream.of(3, 1).sorted().filter(n -> n > 0).sorted().toList()')).toEqual([false, true]);
    expect(deOrdenar('Stream.of(3, 1).sorted().map(n -> -n).sorted().toList()')).toEqual([false, false]);
    expect(deOrdenar('IntStream.range(0, 3).sorted().boxed().toList()')).toEqual([true]);
  });
});

describe('un `IntStream` lleva `int`, y un `Stream`, objetos', () => {
  it('se pasa de uno a otro con `boxed` y con `mapToObj`', () => {
    const operaciones = (texto: string): readonly string[] => leida(texto).etapas.map(({ op }) => op);
    expect(operaciones('IntStream.range(1, 5).filter(n -> n > 2).boxed().toList()')).toEqual([
      'filter',
      'boxed',
    ]);
    expect(operaciones('IntStream.of(3, 1).mapToObj(n -> "a" + n).sorted().toList()')).toEqual([
      'mapToObj',
      'sorted',
    ]);
    expect(leida('IntStream.iterate(1, n -> n * 2).limit(4).boxed().toList()').fuente.tipo).toBe('iterate');
  });

  it('el `distinct` de un `IntStream` pierde de vista si estaban ordenados', () => {
    const deOrdenar = (texto: string): readonly boolean[] =>
      leida(texto).etapas.flatMap((etapa) => (etapa.op === 'sorted' ? [etapa.yaLoEstan] : []));
    expect(deOrdenar('IntStream.range(0, 3).distinct().sorted().boxed().toList()')).toEqual([false]);
    expect(deOrdenar('IntStream.range(0, 3).boxed().distinct().sorted().toList()')).toEqual([true]);
    expect(deOrdenar('IntStream.range(0, 3).mapToObj(n -> n).sorted().toList()')).toEqual([false]);
  });

  it.each([
    [
      'IntStream.range(1, 5).filter(n -> n > 2).toList()',
      'Un `IntStream` no tiene `toList`. Pon `.boxed()` delante.',
    ],
    ['Stream.of(1, 2).boxed().toList()', 'Un `Stream` no tiene `boxed`. Sus elementos ya son objetos.'],
    [
      'IntStream.range(0, 3).boxed().boxed().toList()',
      'Un `Stream` no tiene `boxed`. Sus elementos ya son objetos.',
    ],
    [
      'IntStream.range(0, 3).map(n -> "a" + n).boxed().toList()',
      'En un `IntStream`, `map` tiene que dar otro número. Para que dé un texto está `mapToObj`.',
    ],
    ['Stream.of(1).mapToObj(n -> "a" + n).toList()', 'Un `Stream` no tiene `mapToObj`. Aquí vale `map`.'],
    ['IntStream.of("do", "re").count()', 'En un `IntStream` solo van números.'],
    [
      'IntStream.of(3).reduce(0)',
      'Aquí no está `reduce`. En medio puede ir filter, map, mapToObj, boxed, sorted, distinct, limit, skip o takeWhile, y al final, findFirst, forEach, count o anyMatch.',
    ],
  ])('%j no compila', (texto, error) => {
    expect(queFalla(texto)).toBe(error);
  });
});

describe('las cuentas se hacen como en Java', () => {
  it.each([
    ['n -> n % 2 == 0', 4, true],
    ['n -> n % 2', -3, -1],
    ['n -> n / 2', -3, -1],
    ['n -> 1 + 2 * n - 4', 5, 7],
    ['n -> (1 + 2) * n', 5, 15],
    ['n -> n > 1 && n < 4 || n == 9', 9, true],
    ['n -> !(n > 1)', 3, false],
    ['n -> -n', 3, -3],
    ['n -> n + 1', 2_147_483_647, -2_147_483_648],
    ['n -> n * n', 65_536, 0],
    ['s -> s.length()', 'sol', 3],
    ['s -> s.length() == 2', 're', true],
    ['s -> s + "!"', 'do', 'do!'],
    ['n -> 10 / n', 0, null],
  ] as const)('%s, con %j, da %j', (lambda, valor, resultado) => {
    expect(da(lambda, valor)).toBe(resultado);
  });
});

describe('lo que no se entiende', () => {
  it.each([
    ['', 'Empieza por una fuente, como `Stream.of(3, 1, 2)`.'],
    ['filter(n -> n > 1)', 'Empieza por una fuente, como `Stream.of(3, 1, 2)`.'],
    [
      'Stream.of(3, 1)',
      'Falta la última operación, como `.toList()`. Sin ella solo se monta la tubería, y no se mueve nada.',
    ],
    [
      'Stream.of(3, 1).filter(n -> n > 1)',
      'Falta la última operación, como `.toList()`. Sin ella solo se monta la tubería, y no se mueve nada.',
    ],
    ['Stream.of().toList()', 'Pon algún elemento en la fuente.'],
    ['Stream.of(3, "do").toList()', 'En la fuente tienen que ser todos números o todos textos.'],
    ['Stream.of(1,2,3,4,5,6,7,8,9,10,11,12,13).toList()', 'En la fuente caben 12 elementos, y hay 13.'],
    [
      'Stream.of(3).reduce(0)',
      'Aquí no está `reduce`. En medio puede ir filter, map, sorted, distinct, limit, skip o takeWhile, y al final, toList, findFirst, forEach, count o anyMatch.',
    ],
    ['Stream.of(3).peek(n -> n).toList()', 'No hace falta `peek`. Aquí se ve pasar a cada elemento.'],
    [
      'Stream.of(3).toList().limit(2)',
      'Detrás de `.toList()` no va nada, porque ya no devuelve una tubería.',
    ],
    [
      'Stream.of(3).filter(n -> n + 1).toList()',
      'En `filter` hace falta una comparación, como `n -> n > 2`.',
    ],
    ['Stream.of(3).map(n -> n > 1).toList()', 'En `map` hace falta una cuenta, como `n -> n * 10`.'],
    ['Stream.of(3).filter(n -> x > 1).toList()', 'No se sabe qué es `x`. El elemento se llama `n`.'],
    ['Stream.of("do").filter(s -> s > 1).toList()', 'No se puede hacer `>` con un texto.'],
    ['Stream.of("do").filter(s -> s == "do").toList()', 'No se puede hacer `==` con un texto.'],
    ['Stream.of(3).filter(n -> n.length() > 1).toList()', 'Solo un texto tiene `length()`.'],
    ['Stream.of(3).filter(n > 1).toList()', 'Aquí va una función, como `n -> n > 2`.'],
    ['Stream.of(3).limit(-1).toList()', 'En `limit` va un número, de cero en adelante.'],
    ['Stream.of(3).limit(n).toList()', 'En `limit` va un número, de cero en adelante.'],
    ['Stream.of(3', 'Falta un paréntesis que cierre.'],
    ['Stream.of(3).toList() ¿', 'Aquí sobra `¿`.'],
    [
      'Stream.of(3).map(n -> n).map(n -> n).map(n -> n).map(n -> n).map(n -> n).map(n -> n).toList()',
      'En medio caben 5 operaciones, y hay 6.',
    ],
  ])('%j', (texto, error) => {
    expect(queFalla(texto)).toBe(error);
  });
});

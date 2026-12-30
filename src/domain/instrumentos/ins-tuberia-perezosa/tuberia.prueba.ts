import { describe, expect, it } from 'vitest';
import { arrancar, darPaso } from './tuberia.ts';
import type { Estado } from './tuberia.ts';

const PASOS = 300;
/** Todos los estados de una tubería, del primero al último. */
function historia(programa: string, pasos = PASOS): readonly Estado[] {
  const estados = [arrancar(programa)];
  for (let van = 0; van < pasos; van += 1) {
    const ahora = estados.at(-1);
    if (ahora === undefined || ahora.acabado) break;
    estados.push(darPaso(ahora).estado);
  }
  return estados;
}
const final = (programa: string): Estado => historia(programa).at(-1) ?? arrancar(programa);

/** Quién pasa por dónde: el elemento y la fila a la que llega en cada paso. */
const traza = (programa: string): readonly string[] =>
  historia(programa).flatMap((ahora, paso, todos) => {
    const antes = todos[paso - 1];
    return ahora.elementos.flatMap(({ id, en, valor }) => {
      const previa = antes?.elementos.find((uno) => uno.id === id);
      const sale = previa === undefined || (previa.como === 'espera' && ahora.va === id);
      return antes === undefined || (previa?.en === en && !sale) ? [] : [`${valor}→${en}`];
    });
  });

describe('cada elemento recorre la tubería entera antes de que entre otro', () => {
  it('y si uno se descarta, no llega más allá', () => {
    expect(traza('Stream.of(3, 2).filter(n -> n > 2).map(n -> n * 10).toList()')).toEqual([
      '3→0',
      '3→1',
      '30→2',
      '30→3',
      '2→0',
      '2→1',
    ]);
  });
});

describe('los resultados son los de Java', () => {
  it.each([
    ['Stream.of(5, 2, 8, 1).filter(n -> n % 2 == 0).map(n -> n * 10).toList()', '[20, 80]'],
    ['Stream.of(3, 1, 2).sorted().toList()', '[1, 2, 3]'],
    [
      'Stream.of("sol", "re", "mi", "do").filter(s -> s.length() == 2).sorted().limit(2).toList()',
      '[do, mi]',
    ],
    ['Stream.of(3, 1, 2).findFirst()', 'Optional[3]'],
    ['Stream.of(3, 1, 2).filter(n -> n > 5).findFirst()', 'Optional.empty'],
    ['Stream.of(1, 1, 2, 1).distinct().toList()', '[1, 2]'],
    ['Stream.of(1, 2, 3, 4).skip(1).limit(2).toList()', '[2, 3]'],
    ['Stream.of(1, 2, 3).limit(0).toList()', '[]'],
    ['Stream.of(1, 5, 2).takeWhile(n -> n < 4).toList()', '[1]'],
    ['Stream.of(1, 5, 2).anyMatch(n -> n > 4)', 'true'],
    ['Stream.of(1, 5, 2).filter(n -> n > 1).count()', '2'],
    ['Stream.iterate(1, n -> n * 2).limit(8).toList()', '[1, 2, 4, 8, 16, 32, 64, 128]'],
    ['Stream.iterate(1, n -> n + 1).takeWhile(n -> n < 4).limit(5).toList()', '[1, 2, 3]'],
    ['IntStream.of(4, 1, 3, 2).sorted().findFirst()', 'OptionalInt[1]'],
    ['IntStream.of(4, 1).filter(n -> n > 9).findFirst()', 'OptionalInt.empty'],
    ['IntStream.of(4, 1).boxed().findFirst()', 'Optional[4]'],
    ['IntStream.range(0, 3).mapToObj(n -> "a" + n).toList()', '[a0, a1, a2]'],
  ])('%s da %s', (programa, resultado) => {
    expect(final(programa).resultado).toBe(resultado);
  });

  it('`forEach` los va escribiendo y no devuelve nada', () => {
    expect(final('Stream.of(3, 1).forEach(System.out::println)')).toMatchObject({
      salida: [3, 1],
      resultado: 'nada',
    });
  });
});

describe('al ordenar, los guardados se cruzan dentro de su fila', () => {
  const columnas = (estado: Estado | undefined): readonly (readonly number[])[] =>
    (estado?.elementos ?? []).map((elemento) => elemento.columnas);

  it('se reparten en orden las columnas que ocupaban, y las de arriba no cambian', () => {
    const estados = historia('Stream.of(4, 1, 3, 2).sorted().toList()');
    const ordena = estados.findIndex(({ bucle }) => bucle === 1);
    expect(columnas(estados[ordena - 1])).toEqual([
      [1, 1],
      [2, 2],
      [3, 3],
      [4, 4],
    ]);
    expect(columnas(estados[ordena])).toEqual([
      [1, 4],
      [2, 1],
      [3, 3],
      [4, 2],
    ]);
    // Desde ahí bajan por la columna nueva.
    expect(columnas(estados.at(-1))).toEqual([
      [1, 4, 4],
      [2, 1, 1],
      [3, 3, 3],
      [4, 2, 2],
    ]);
  });

  it('el que se ha descartado antes no entra en el reparto', () => {
    const { elementos } = final('Stream.of(4, 9, 3, 1).filter(n -> n < 9).sorted().toList()');
    expect(elementos.map((elemento) => [elemento.valor, elemento.columnas.at(-1)])).toEqual([
      [4, 4],
      [9, 2],
      [3, 3],
      [1, 1],
    ]);
  });

  it('si ya venían ordenados no se mueve ninguno', () => {
    const { elementos } = final('IntStream.range(3, 6).sorted().boxed().toList()');
    expect(elementos.map((elemento) => elemento.columnas)).toEqual([
      [1, 1, 1, 1],
      [2, 2, 2, 2],
      [3, 3, 3, 3],
    ]);
  });
});

describe('cuándo se para', () => {
  const pedidos = (programa: string): number =>
    final(programa).elementos.filter(({ como }) => como !== 'espera').length;

  it('no se piden más elementos de los que hacen falta', () => {
    expect(pedidos('Stream.of(5, 2, 8, 1, 4).filter(n -> n % 2 == 0).limit(2).toList()')).toBe(3);
    expect(pedidos('Stream.of(5, 2, 8, 1, 4).findFirst()')).toBe(1);
    expect(pedidos('Stream.of(5, 2, 8, 1, 4).limit(0).toList()')).toBe(0);
    expect(pedidos('Stream.iterate(1, n -> n + 1).limit(6).filter(n -> n % 2 == 0).toList()')).toBe(6);
    expect(pedidos('Stream.iterate(1, n -> n + 1).filter(n -> n % 2 == 0).limit(6).toList()')).toBe(12);
  });

  it('`sorted` los quiere todos, aunque detrás baste con uno', () => {
    const { elementos } = final('Stream.of(3, 1, 2).sorted().map(n -> n * 10).findFirst()');
    expect(elementos.map(({ id, en, como, valor }) => [id, en, como, valor])).toEqual([
      [1, 1, 'guardado', 3],
      [2, 3, 'llega', 10],
      [3, 1, 'guardado', 2],
    ]);
  });

  it('lo que hay delante de `sorted` sí puede parar a la fuente', () => {
    const { elementos, resultado } = final('Stream.of(3, 1, 2).limit(2).sorted().toList()');
    expect(elementos.map(({ como }) => como)).toEqual(['llega', 'llega', 'espera']);
    expect(resultado).toBe('[1, 3]');
  });

  it('si no sobran, se piden para siempre', () => {
    const estados = historia('Stream.iterate(1, n -> n + 1).filter(n -> n < 4).limit(5).toList()');
    expect(estados).toHaveLength(PASOS + 1);
    expect(estados.at(-1)).toMatchObject({ acabado: false, salida: [1, 2, 3] });
  });

  it('`count` no mira a nadie si ya sabe cuántos van a salir', () => {
    for (const programa of [
      'Stream.of(3, 1, 2).map(n -> n * 2).sorted().count()',
      'Stream.of(3, 1, 2).skip(1).limit(5).count()',
      'IntStream.of(3, 1, 2).boxed().count()',
      'IntStream.of(3, 1, 2).mapToObj(n -> "a" + n).count()',
    ]) {
      const { elementos } = final(programa);
      expect(elementos.every(({ como }) => como === 'espera')).toBe(true);
      expect(historia(programa)).toHaveLength(2);
    }
    expect(final('Stream.of(3, 1, 2).map(n -> n * 2).sorted().count()').resultado).toBe('3');
    expect(final('Stream.of(3, 1, 2).skip(1).limit(5).count()').resultado).toBe('2');
  });
});

it('una división por cero la para', () => {
  expect(final('Stream.of(2, 0, 1).map(n -> 10 / n).toList()')).toMatchObject({
    acabado: true,
    resultado: null,
    fallo: 'ArithmeticException: / by zero',
  });
});

it('un programa que no se entiende no llega a empezar', () => {
  expect(arrancar('nada').acabado).toBe(true);
});

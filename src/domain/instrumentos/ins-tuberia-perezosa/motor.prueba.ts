import { describe, expect, it } from 'vitest';
import type { PiezaViva } from '../../laboratorios/nucleo/motor.ts';
import { mesaDeLaTuberia } from './instrumento.ts';
import { motor } from './motor.ts';
import type { Estado } from './motor.ts';
import { cuentaDe } from './piezas.ts';
import { tuberiaDe } from './tuberia.ts';

function relato(programa: string): {
  readonly textos: readonly string[];
  readonly estados: readonly Estado[];
} {
  const estados = [motor.iniciar({ programa })];
  const textos: string[] = [];
  for (;;) {
    const ahora = estados.at(-1);
    const accion = ahora === undefined ? null : motor.siguiente(ahora);
    if (ahora === undefined || accion === null || textos.length > 100) return { textos, estados };
    const { estado, sucesos } = motor.reducir(ahora, accion);
    estados.push(estado);
    textos.push(...sucesos.map((suceso) => motor.narrar(suceso).texto));
  }
}
const final = (programa: string): Estado => {
  const suyo = relato(programa).estados.at(-1);
  if (suyo === undefined) throw new Error('No hay final');
  return suyo;
};
function pieza(estado: Estado, id: string): PiezaViva {
  const suya = motor.examinar(estado, id);
  if (suya === null) throw new Error(`No hay ninguna pieza ${id}`);
  return suya;
}

describe('cada paso se cuenta', () => {
  it('con un filtro, una cuenta y un límite', () => {
    expect(
      relato('Stream.of(5, 2, 8).filter(n -> n % 2 == 0).map(n -> n * 10).limit(1).toList()').textos,
    ).toEqual([
      '`toList` pide un elemento, y la fuente da el 5.',
      '`filter` descarta el 5. Lo que hay detrás no se entera.',
      '`toList` pide otro, y la fuente da el 2.',
      '`filter` deja pasar el 2.',
      '`map` cambia el 2 por el 20.',
      '`limit` deja pasar el 20, y ya no quiere más.',
      'El 20 llega a `toList`.',
      '`limit` ya tiene bastante, así que no se pide otro. `toList` devuelve `[20]`.',
    ]);
  });

  it('con `sorted` en medio', () => {
    expect(relato('Stream.of(3, 1).sorted().findFirst()').textos).toEqual([
      '`findFirst` pide un elemento, y la fuente da el 3.',
      '`sorted` se guarda el 3, porque puede venir otro que vaya antes.',
      '`findFirst` pide otro, y la fuente da el 1.',
      '`sorted` se guarda el 1, porque puede venir otro que vaya antes.',
      'La fuente no tiene más. `sorted` ordena los 2 que ha guardado y empieza otro bucle desde ahí.',
      '`findFirst` pide un elemento, y `sorted` da el 1.',
      'El 1 llega a `findFirst`.',
      '`findFirst` ya tiene bastante, así que no se pide otro. `findFirst` devuelve `Optional[1]`.',
    ]);
  });

  it('al pasar de `int` a objetos', () => {
    expect(relato('IntStream.of(3).boxed().findFirst()').textos[1]).toBe(
      '`boxed` mete el 3 en un objeto `Integer` y lo pasa.',
    );
    expect(relato('IntStream.of(3).mapToObj(n -> "a" + n).toList()').textos[1]).toBe(
      '`mapToObj` cambia el 3 por «a3».',
    );
  });

  it('cuando no hace falta mirar', () => {
    expect(relato('Stream.of(3, 1).map(n -> n * 2).count()').textos).toEqual([
      'La fuente sabe cuántos tiene, y ninguna operación cambia cuántos salen. `count` devuelve `2` sin pedir ninguno.',
    ]);
  });

  it('cuando algo falla', () => {
    expect(relato('Stream.of(0).map(n -> 1 / n).toList()').textos.at(-1)).toBe(
      '`map` divide por cero con el 0. Sale una excepción y se acaba todo.',
    );
  });

  it('con las demás operaciones', () => {
    const { textos } = relato(
      'Stream.of(1, 1, 2, 9).skip(1).distinct().takeWhile(n -> n < 5).sorted().sorted().forEach(System.out::println)',
    );
    expect(textos).toContain('`skip` descarta el 1, que es de los primeros.');
    expect(textos).toContain('`distinct` deja pasar el 1 y lo apunta.');
    expect(textos).toContain('`takeWhile` descarta el 9, y desde ahora no deja pasar a nadie.');
    expect(textos).toContain('`sorted` deja pasar el 1, porque ya vienen ordenados.');
    expect(textos.at(-1)).toBe('`sorted` no tiene más. `forEach` no devuelve nada.');
    const repetido = relato('Stream.of(1, 1).distinct().toList()').textos;
    expect(repetido).toContain('`distinct` descarta el 1, que ya había pasado.');
  });

  it('al acabar no hay nada que hacer', () => {
    const acabada = final('Stream.of(1).toList()');
    const [suceso] = motor.reducir(acabada, { tipo: 'seguir' }).sucesos;
    expect(suceso === undefined ? null : motor.narrar(suceso).texto).toBe(
      'La tubería ya se ha recorrido, y no se puede recorrer dos veces. Monta otra.',
    );
  });
});

describe('las piezas', () => {
  const DOS = 'Stream.of(5, 2, 8, 1).filter(n -> n % 2 == 0).map(n -> n * 10).limit(2).toList()';

  it('cada fila dice lo que ha hecho', () => {
    const estado = final(DOS);
    expect(['fila-0', 'fila-1', 'fila-2', 'fila-3', 'fila-4'].map((id) => pieza(estado, id).valor)).toEqual([
      'ha dado 3 de 4',
      'han pasado 2 de 3',
      'ha cambiado 2',
      'han pasado 2, y no quiere más',
      '`[20, 80]`',
    ]);
    expect(pieza(estado, 'fila-1').nombre).toBe('`.filter(n -> n % 2 == 0)`');
  });

  it('un elemento lleva su número desde que está en la fuente, y cambia de fila', () => {
    const { estados } = relato(DOS);
    expect(estados.map((estado) => pieza(estado, 'elemento-2').padre)).toEqual([
      'fila-0',
      'fila-0',
      'fila-0',
      'fila-0',
      'fila-1',
      'fila-2',
      'fila-3',
      'fila-4',
      'fila-4',
      'fila-4',
      'fila-4',
      'fila-4',
      'fila-4',
      'fila-4',
    ]);
    const suyo = pieza(final(DOS), 'elemento-2');
    expect([suyo.nombre, suyo.valor]).toEqual(['El elemento 2', '20']);
    expect(pieza(final(DOS), 'elemento-1').valor).toBe('5, descartado');
    expect(pieza(final(DOS), 'elemento-4').valor).toBe('1, sin pedir');
  });

  it('en su rótulo lo dice con dos números', () => {
    const cuentas = (programa: string): readonly string[] => {
      const estado = final(programa);
      const tuberia = tuberiaDe(programa);
      return tuberia === null ? [] : motor.piezas(estado).map((_, fila) => cuentaDe(estado, tuberia, fila));
    };
    expect(cuentas(DOS)).toEqual(['3 de 4', '2 de 3', '2', '2 de 2', '[20, 80]']);
    expect(cuentas('Stream.iterate(1, n -> n + 1).limit(2).sorted().sorted().findFirst()')).toEqual([
      '2',
      '2 de 2',
      'guarda 1',
      '1 de 1',
      'Optional[1]',
    ]);
    expect(cuentas('Stream.of(0).map(n -> 1 / n).toList()').at(-1)).toBe('excepción');
  });

  it('`sorted` guarda', () => {
    const [, , , , ordenado] = relato('Stream.of(3, 1).sorted().toList()').estados;
    if (ordenado === undefined) throw new Error('Son más pasos');
    expect(pieza(ordenado, 'fila-1').valor).toBe('guarda 2');
    expect(pieza(ordenado, 'elemento-1').valor).toBe('3, guardado');
  });
});

describe('las escenas', () => {
  it.each(mesaDeLaTuberia.escenarios.map((escena) => [escena.id, escena] as const))(
    '%s acaba dentro de su horizonte',
    (_, { configuracion, horizonte, comparar }) => {
      for (const una of [configuracion, ...(comparar === undefined ? [] : [comparar.configuracion])])
        expect(relato(una.programa).textos.length).toBeLessThanOrEqual(horizonte);
    },
  );
});

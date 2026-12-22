import { describe, expect, it } from 'vitest';
import type { Decisor, Programa } from './decisores.ts';
import { contrariaDe, decidir, ejecutar, juzgar, PACIENCIA } from './decisores.ts';

const limite = (pasos: number): Decisor => ({ tipo: 'limite', pasos });
const cuenta = (hasta: number): Programa => ({ tipo: 'cuenta', hasta });

describe('lo que de verdad hace cada programa', () => {
  it('contar hasta n se para, un paso después de llegar', () => {
    expect(ejecutar(cuenta(3), 100)).toEqual({ tipo: 'se-para', pasos: 4 });
    expect(ejecutar(cuenta(3), 3)).toEqual({ tipo: 'sigue', repite: false });
  });

  it('dar vueltas no se para y se repite; contar sin fin no se para ni se repite', () => {
    expect(ejecutar({ tipo: 'da-vueltas' }, 100)).toEqual({ tipo: 'sigue', repite: true, pasos: 2 });
    expect(ejecutar({ tipo: 'cuenta-sin-fin' }, 100)).toEqual({ tipo: 'sigue', repite: false });
  });

  it.each([
    [10, 12],
    [100, 102],
    [1000, 1002],
    [10_000, 10_002],
  ])('la contraria del decisor de %d pasos se para en %d, como en el programa en C', (pasos, tarda) => {
    expect(ejecutar(contrariaDe(limite(pasos)), PACIENCIA)).toEqual({ tipo: 'se-para', pasos: tarda });
  });

  it('la contraria de quien siempre dice que sí da vueltas, y la de quien siempre dice que no se para', () => {
    expect(ejecutar(contrariaDe({ tipo: 'siempre-si' }), 100)).toEqual({
      tipo: 'sigue',
      repite: true,
      pasos: 4,
    });
    expect(ejecutar(contrariaDe({ tipo: 'siempre-no' }), 100)).toEqual({ tipo: 'se-para', pasos: 3 });
  });
});

describe('con los pasos contados', () => {
  const sigue = { tipo: 'sigue', repite: false };
  const seRepiteEn = (pasos: number) => ({ tipo: 'sigue', repite: true, pasos });
  const seParaEn = (pasos: number) => ({ tipo: 'se-para', pasos });

  it.each<readonly [string, Programa, readonly object[]]>([
    // Preguntar es un paso, contestar es otro, y con dos vueltas se ve que está como antes.
    [
      'la de quien dice que sí',
      contrariaDe({ tipo: 'siempre-si' }),
      [sigue, sigue, sigue, sigue, seRepiteEn(4), seRepiteEn(4)],
    ],
    // Pregunta, oye la respuesta y se para.
    [
      'la de quien dice que no',
      contrariaDe({ tipo: 'siempre-no' }),
      [sigue, sigue, sigue, seParaEn(3), seParaEn(3)],
    ],
    // Pregunta, espera los dos pasos del decisor y se para.
    [
      'la de quien espera dos',
      contrariaDe(limite(2)),
      [sigue, sigue, sigue, sigue, seParaEn(4), seParaEn(4)],
    ],
    ['dar vueltas', { tipo: 'da-vueltas' }, [sigue, sigue, seRepiteEn(2), seRepiteEn(2)]],
    ['contar hasta uno', cuenta(1), [sigue, sigue, seParaEn(2), seParaEn(2)]],
  ])('%s, vista con 0 pasos, con 1, con 2…', (_, programa, esperados) => {
    expect(esperados.map((__, quedan) => ejecutar(programa, quedan))).toEqual(esperados);
  });

  it('nadie contesta sin gastar al menos un paso', () => {
    const contestaciones = ([{ tipo: 'siempre-si' }, { tipo: 'siempre-no' }] as const).map((decisor) =>
      [0, 1].map((quedan) => decidir(decisor, { tipo: 'da-vueltas' }, quedan)?.pasos ?? null),
    );
    expect(contestaciones).toEqual([
      [null, 1],
      [null, 1],
    ]);
  });

  it('el del límite no contesta que no hasta que se le acaba', () => {
    expect([1, 2, 3].map((quedan) => decidir(limite(2), { tipo: 'da-vueltas' }, quedan))).toEqual([
      null,
      { respuesta: 'no-se-para', pasos: 2 },
      { respuesta: 'no-se-para', pasos: 2 },
    ]);
  });

  it('el de las repeticiones se entera en el paso en el que se repite', () => {
    const cuando = (programa: Programa) =>
      [1, 2, 3, 4, 5].map((quedan) => decidir({ tipo: 'repeticion' }, programa, quedan)?.pasos ?? null);
    expect(cuando({ tipo: 'da-vueltas' })).toEqual([null, 2, 2, 2, 2]);
    expect(cuando(contrariaDe({ tipo: 'siempre-si' }))).toEqual([null, null, null, 4, 4]);
  });
});

describe('lo que contesta cada decisor', () => {
  it('el del límite se cansa al llegar a él', () => {
    expect(decidir(limite(10), cuenta(9), 100)).toEqual({ respuesta: 'se-para', pasos: 10 });
    expect(decidir(limite(10), cuenta(10), 100)).toEqual({ respuesta: 'no-se-para', pasos: 10 });
  });

  it('el de las repeticiones acierta con las vueltas y no contesta si nada se repite', () => {
    expect(decidir({ tipo: 'repeticion' }, { tipo: 'da-vueltas' }, 100)?.respuesta).toBe('no-se-para');
    expect(decidir({ tipo: 'repeticion' }, cuenta(5), 100)).toEqual({ respuesta: 'se-para', pasos: 6 });
    expect(decidir({ tipo: 'repeticion' }, { tipo: 'cuenta-sin-fin' }, 100)).toBeNull();
  });
});

describe('el juicio', () => {
  it('cada decisor falla con su contraria', () => {
    const decisores: readonly Decisor[] = [
      { tipo: 'siempre-si' },
      { tipo: 'siempre-no' },
      limite(1000),
      { tipo: 'repeticion' },
    ];
    expect(decisores.map((decisor) => juzgar(decisor, contrariaDe(decisor)).veredicto)).toEqual([
      'falla',
      'falla',
      'falla',
      'no-contesta',
    ]);
  });

  it('uno con más paciencia acierta con la contraria de otro, y al revés falla', () => {
    expect(juzgar(limite(1000), contrariaDe(limite(100))).veredicto).toBe('acierta');
    expect(juzgar(limite(100), contrariaDe(limite(1000))).veredicto).toBe('falla');
  });

  it('para engañar al de los mil pasos basta con contar hasta mil', () => {
    expect(juzgar(limite(1000), cuenta(999)).veredicto).toBe('acierta');
    expect(juzgar(limite(1000), cuenta(1000)).veredicto).toBe('falla');
    expect(juzgar(limite(100_000), cuenta(100_000)).veredicto).toBe('falla');
  });

  it('el del límite acierta con lo que no se para, porque contesta que no de puro cansancio', () => {
    expect(juzgar(limite(10), { tipo: 'cuenta-sin-fin' }).veredicto).toBe('acierta');
  });
});

import { fc, test } from '@fast-check/vitest';
import { describe, expect } from 'vitest';
import type { Decisor, Programa } from './decisores.ts';
import { contrariaDe, decidir, ejecutar, juzgar } from './decisores.ts';

/**
 * La contraria del que busca repeticiones gasta toda la paciencia que haya, porque nadie llega a contestar.
 * Con dos mil pasos se ve lo mismo que con un millón.
 */
const PACIENCIA_CORTA = 2000;

const decisores: fc.Arbitrary<Decisor> = fc.oneof(
  fc.constant<Decisor>({ tipo: 'siempre-si' }),
  fc.constant<Decisor>({ tipo: 'siempre-no' }),
  fc.constant<Decisor>({ tipo: 'repeticion' }),
  fc.integer({ min: 1, max: 500 }).map((pasos): Decisor => ({ tipo: 'limite', pasos })),
);
const programas: fc.Arbitrary<Programa> = fc.oneof(
  fc.integer({ min: 0, max: 600 }).map((hasta): Programa => ({ tipo: 'cuenta', hasta })),
  fc.constant<Programa>({ tipo: 'da-vueltas' }),
  fc.constant<Programa>({ tipo: 'cuenta-sin-fin' }),
  decisores.map(contrariaDe),
);

describe('leyes de los decisores', () => {
  test.prop([decisores])('ninguno acierta con su contraria', (decisor) => {
    expect(juzgar(decisor, contrariaDe(decisor), PACIENCIA_CORTA).veredicto).not.toBe('acierta');
  });

  test.prop([programas, fc.nat(800), fc.nat(800)])(
    'con más pasos se ve lo mismo o más, y nunca otra cosa',
    (programa, pocos, mas) => {
      const antes = ejecutar(programa, Math.min(pocos, mas));
      const despues = ejecutar(programa, Math.max(pocos, mas));
      if (antes.tipo === 'se-para') expect(despues).toEqual(antes);
      if (antes.tipo === 'sigue' && antes.repite) expect(despues).toEqual(antes);
    },
  );

  test.prop([programas, fc.nat(800)])('nadie gasta más pasos de los que tiene', (programa, quedan) => {
    const resultado = ejecutar(programa, quedan);
    if (resultado.tipo === 'se-para') expect(resultado.pasos).toBeLessThanOrEqual(quedan);
  });

  test.prop([programas, decisores, fc.nat(800)])(
    'un decisor que contesta contesta siempre lo mismo',
    (p, d, quedan) => {
      const respuesta = decidir(d, p, quedan);
      if (respuesta !== null) expect(decidir(d, p, quedan + 500)).toEqual(respuesta);
    },
  );

  test.prop([programas])('cuando el de las repeticiones contesta, acierta', (programa) => {
    expect(juzgar({ tipo: 'repeticion' }, programa, PACIENCIA_CORTA).veredicto).not.toBe('falla');
  });
});

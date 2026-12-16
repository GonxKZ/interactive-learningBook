import { fc, test } from '@fast-check/vitest';
import { describe, expect } from 'vitest';
import { duracion, DURACION_MAXIMA, energia, evaluar } from './resorte.ts';

const numero = (min: number, max: number) => fc.double({ min, max, noNaN: true });
const resortes = fc.record({
  masa: numero(0.2, 5),
  rigidez: numero(20, 900),
  amortiguamiento: numero(4, 90),
});
const estados = fc.record({ distancia: numero(-500, 500), velocidad: numero(-3000, 3000) });
const tiempos = numero(0, 2);

describe('leyes del resorte', () => {
  test.prop([resortes, estados])('en el instante cero está donde se soltó', (resorte, inicial) => {
    const { distancia, velocidad } = evaluar(resorte, inicial, 0);
    expect(distancia).toBeCloseTo(inicial.distancia, 6);
    expect(velocidad).toBeCloseTo(inicial.velocidad, 4);
  });

  test.prop([resortes, estados, tiempos, tiempos])(
    'interrumpir y seguir hacia el mismo objetivo no cambia la trayectoria',
    (resorte, inicial, antes, despues) => {
      const seguido = evaluar(resorte, inicial, antes + despues);
      const interrumpido = evaluar(resorte, evaluar(resorte, inicial, antes), despues);
      const escala = 1 + Math.abs(inicial.distancia) + Math.abs(inicial.velocidad);
      expect(Math.abs(seguido.distancia - interrumpido.distancia) / escala).toBeLessThan(1e-6);
      expect(Math.abs(seguido.velocidad - interrumpido.velocidad) / escala).toBeLessThan(1e-4);
    },
  );

  test.prop([resortes, estados, tiempos, tiempos])(
    'la energía nunca aumenta',
    (resorte, inicial, t, despues) => {
      const antes = energia(resorte, evaluar(resorte, inicial, t));
      expect(energia(resorte, evaluar(resorte, inicial, t + despues))).toBeLessThanOrEqual(
        antes * (1 + 1e-9) + 1e-9,
      );
    },
  );

  test.prop([resortes, estados, numero(0.1, 2)])(
    'después de su duración no vuelve a alejarse más que el umbral',
    (resorte, inicial, umbral) => {
      const total = duracion(resorte, inicial, umbral);
      fc.pre(total < DURACION_MAXIMA);
      for (const extra of [0, 0.05, 0.3, 1]) {
        expect(Math.abs(evaluar(resorte, inicial, total + extra).distancia)).toBeLessThanOrEqual(
          umbral * 1.001,
        );
      }
    },
  );
});

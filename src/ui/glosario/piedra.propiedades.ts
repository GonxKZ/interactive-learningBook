import { fc, test } from '@fast-check/vitest';
import { describe, expect } from 'vitest';
import { tallar } from './piedra.ts';

const numeros = (trazo: string): readonly number[] => (trazo.match(/-?\d+(?:\.\d+)?/gu) ?? []).map(Number);

describe('una piedra tallada', () => {
  test.prop([fc.integer({ min: 40, max: 340 }), fc.integer({ min: 30, max: 60 }), fc.nat()])(
    'no se sale de su sitio, ni el contorno ni una raya, y es igual cada vez',
    (ancho, alto, semilla) => {
      const { contorno, rayas } = tallar(ancho, alto, semilla);
      expect(tallar(ancho, alto, semilla)).toEqual({ contorno, rayas });
      const pares = numeros(contorno);
      expect(pares.length % 2).toBe(0);
      pares.forEach((valor, i) => {
        expect(valor).toBeGreaterThanOrEqual(0);
        expect(valor).toBeLessThanOrEqual(i % 2 === 0 ? ancho : alto);
      });
      for (const raya of rayas.split('M').slice(1)) {
        const [x = NaN, y = NaN, dx = NaN, dy = NaN] = numeros(raya.replace('l', ' '));
        expect(Math.min(x, x + dx, y, y + dy)).toBeGreaterThan(1);
        expect(Math.max(x, x + dx)).toBeLessThan(ancho - 1);
        expect(Math.max(y, y + dy)).toBeLessThan(alto - 1);
      }
    },
  );
});

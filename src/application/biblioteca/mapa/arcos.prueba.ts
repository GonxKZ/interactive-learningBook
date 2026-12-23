import { fc, test } from '@fast-check/vitest';
import { describe, expect, it } from 'vitest';
import { trazarArco } from './arcos.ts';

const numeros = (trazo: string): readonly number[] => (trazo.match(/-?[\d.]+/gu) ?? []).map(Number);

describe('las curvas entre obras', () => {
  it('sale de una, llega a la otra y se abre hacia su lado según los años que salta', () => {
    expect(trazarArco({ x: 0, y: 88.5 }, { x: -2, y: 78.5 }, 'derecha', 70)).toBe(
      'M0 88.5C11 88.5 11 78.5 -2 78.5',
    );
    expect(trazarArco({ x: 0, y: 88.5 }, { x: -2, y: 78.5 }, 'izquierda', 70)).toBe(
      'M0 88.5C-13 88.5 -13 78.5 -2 78.5',
    );
  });

  it('sin apertura mínima, la de dos años vecinos apenas sale y la de un mismo año no sale', () => {
    const pegada = { minimo: 0, porFila: 0.3 };
    expect(trazarArco({ x: 4, y: 10.5 }, { x: 1, y: 9.5 }, 'derecha', 70, pegada)).toBe(
      'M4 10.5C4.3 10.5 4.3 9.5 1 9.5',
    );
    expect(trazarArco({ x: 4, y: 10.5 }, { x: -6, y: 10.5 }, 'izquierda', 70, pegada)).toBe(
      'M4 10.5C-6 10.5 -6 10.5 -6 10.5',
    );
  });

  it('nunca pasa del borde del mapa', () => {
    expect(trazarArco({ x: 0, y: 90 }, { x: 0, y: 0 }, 'derecha', 40)).toBe('M0 90C40 90 40 0 0 0');
    expect(trazarArco({ x: 0, y: 90 }, { x: 0, y: 0 }, 'izquierda', 40)).toBe('M0 90C-40 90 -40 0 0 0');
  });

  const punto = fc.record({ x: fc.integer({ min: -40, max: 40 }), y: fc.integer({ min: 0, max: 90 }) });
  test.prop([punto, punto, fc.constantFrom('izquierda' as const, 'derecha' as const)])(
    'los puntos de control quedan entre los extremos y el borde, y a la altura de los extremos',
    (desde, hacia, lado) => {
      const [x0, y0, c1, d1, c2, d2, x3, y3] = numeros(trazarArco(desde, hacia, lado, 45));
      expect([x0, y0, x3, y3]).toEqual([desde.x, desde.y, hacia.x, hacia.y]);
      expect([d1, d2]).toEqual([desde.y, hacia.y]);
      expect(c1).toBe(c2);
      const signo = lado === 'derecha' ? 1 : -1;
      expect(signo * (c1 ?? 0)).toBeLessThanOrEqual(45);
      expect(signo * (c1 ?? 0)).toBeGreaterThan(Math.max(signo * desde.x, signo * hacia.x));
    },
  );
});

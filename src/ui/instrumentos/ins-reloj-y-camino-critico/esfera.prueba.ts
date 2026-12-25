import { describe, expect, it } from 'vitest';
import { arco, rayas } from './esfera.ts';

describe('los arcos de la esfera', () => {
  it('empiezan arriba y van hacia la derecha', () => {
    expect(arco({ desde: 0, hasta: 2 }, 8, 10)).toBe('M0 -10A10 10 0 0 1 10 0');
    expect(arco({ desde: 2, hasta: 8 }, 8, 10)).toBe('M10 0A10 10 0 1 1 0 -10');
  });

  it('una vuelta entera se dibuja en dos mitades', () => {
    expect(arco({ desde: 0, hasta: 8 }, 8, 10)).toBe('M0 -10A10 10 0 0 1 0 10A10 10 0 0 1 0 -10');
  });

  it('las rayas van de un radio al otro, repartidas y con las dos de los extremos', () => {
    const trazo = rayas({ desde: 6, hasta: 9 }, 8, [10, 20], 3);
    expect(trazo.match(/M/gu)).toHaveLength(10);
    expect(trazo.startsWith('M-10 0L-20 0')).toBe(true);
    expect(trazo).toContain('M0 -10L0 -20');
  });
});

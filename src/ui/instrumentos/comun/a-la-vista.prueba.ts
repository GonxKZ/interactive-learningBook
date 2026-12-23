import { describe, expect, it } from 'vitest';
import { deslizarHasta } from './a-la-vista.ts';

describe('deslizar un trozo hasta lo que ha cambiado', () => {
  const trozo = { arriba: 100, alto: 200 };

  it.each([
    ['si ya se ve, no se mueve', { desde: 120, hasta: 300 }, 100],
    ['si queda por arriba, sube hasta donde empieza', { desde: 40, hasta: 60 }, 40],
    ['si queda por abajo, baja lo justo', { desde: 290, hasta: 330 }, 130],
    ['si no cabe entero, se ve el principio', { desde: 150, hasta: 600 }, 150],
  ])('%s', (_, cosa, esperado) => {
    expect(deslizarHasta(trozo, cosa)).toBe(esperado);
  });
});

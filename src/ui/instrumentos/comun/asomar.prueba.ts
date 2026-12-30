import { fc, test } from '@fast-check/vitest';
import { describe, expect, it } from 'vitest';
import { desplazamiento } from './asomar.ts';

const alto = fc.integer({ min: 0, max: 2000 });

describe('desplazar una lista para que se vea algo', () => {
  it('no se mueve si ya se ve', () => {
    expect(desplazamiento(100, 200, { desde: 120, hasta: 140 })).toBe(100);
    expect(desplazamiento(100, 200, { desde: 100, hasta: 300 })).toBe(100);
  });

  it('baja o sube lo justo', () => {
    expect(desplazamiento(0, 200, { desde: 240, hasta: 260 })).toBe(60);
    expect(desplazamiento(100, 200, { desde: 40, hasta: 60 })).toBe(40);
  });

  it('cuenta con la cabecera que tapa lo de arriba', () => {
    expect(desplazamiento(100, 200, { desde: 110, hasta: 130 }, 24)).toBe(86);
    expect(desplazamiento(50, 200, { desde: 10, hasta: 30 }, 24)).toBe(0);
  });

  it('de algo más largo que el sitio enseña el principio', () => {
    expect(desplazamiento(0, 200, { desde: 240, hasta: 640 })).toBe(240);
    expect(desplazamiento(900, 200, { desde: 240, hasta: 640 })).toBe(240);
  });

  test.prop([alto, fc.integer({ min: 60, max: 400 }), alto, fc.integer({ min: 1, max: 30 })])(
    'después de moverse se ve entero, y otra vez ya no se mueve',
    (ahora, visible, desde, mide) => {
      const tramo = { desde, hasta: desde + mide };
      const queda = desplazamiento(ahora, visible, tramo, 24);
      expect(queda).toBeLessThanOrEqual(desde);
      expect(queda + visible).toBeGreaterThanOrEqual(desde + mide);
      expect(desplazamiento(queda, visible, tramo, 24)).toBe(queda);
    },
  );
});

import { fc, test } from '@fast-check/vitest';
import { describe, expect } from 'vitest';
import { sitioDeLaNota } from './sitio-de-la-nota.ts';
import type { Punto } from './disposicion.ts';

const LIENZO = { izquierda: 0, derecha: 320, arriba: 0, abajo: 540 };
const punto = fc.record({ x: fc.integer({ min: 0, max: 320 }), y: fc.integer({ min: 0, max: 540 }) });
const alto = (ancho: number): number => 18_000 / ancho;

describe('la nota, esté donde esté la obra y pase por donde pase el hilo', () => {
  test.prop([punto, fc.array(punto, { maxLength: 60 })])(
    'no se sale, no pisa su obra y no tapa más que puesta encima o debajo',
    (obra, evitar) => {
      const nota = sitioDeLaNota({
        punto: obra,
        evitar,
        lienzo: LIENZO,
        ancho: 300,
        minimo: 130,
        aire: 12,
        alto,
      });
      const tapa = (x: number, y: number, ancho: number): number =>
        evitar.filter((p: Punto) => p.x >= x && p.x <= x + ancho && p.y >= y && p.y <= y + alto(ancho))
          .length;
      expect(nota.x).toBeGreaterThanOrEqual(0);
      expect(nota.x + nota.ancho).toBeLessThanOrEqual(320);
      expect(nota.y).toBeGreaterThanOrEqual(0);
      expect(nota.y + alto(nota.ancho)).toBeLessThanOrEqual(540);
      const dentro =
        obra.x > nota.x &&
        obra.x < nota.x + nota.ancho &&
        obra.y > nota.y &&
        obra.y < nota.y + alto(nota.ancho);
      expect(dentro).toBe(false);
      const x = Math.max(0, Math.min(20, obra.x - 150));
      for (const y of [obra.y - 12 - 60, obra.y + 12]) {
        if (y < 0 || y + 60 > 540) continue;
        expect(tapa(nota.x, nota.y, nota.ancho)).toBeLessThanOrEqual(tapa(x, y, 300));
      }
    },
  );
});

import { fc, test } from '@fast-check/vitest';
import { describe, expect } from 'vitest';
import type { IdCuerpo } from './bucle.ts';
import { darVuelta, empezar } from './bucle.ts';
import { cortarSuelo } from './suelo.ts';

const medidas = fc.integer({ min: 1, max: 400 });

describe('leyes del suelo', () => {
  test.prop([medidas, medidas, fc.constantFrom<IdCuerpo>('resto', 'restas'), fc.nat(30)])(
    'lo cortado y lo que queda suman siempre el suelo entero, sin salirse',
    (a, b, cuerpo, vueltas) => {
      let ejecucion = empezar({
        a,
        b,
        cuerpo,
        guarda: cuerpo === 'resto' ? 'b-distinto-de-cero' : 'a-distinto-de-b',
      });
      for (let i = 0; i < vueltas; i += 1) ejecucion = darVuelta(ejecucion);
      const suelo = cortarSuelo(ejecucion);
      if (suelo === null) throw new Error('debería haber suelo');
      const cortado = suelo.cortes.reduce((total, { lado, cuantos }) => total + cuantos * lado * lado, 0);
      const queda = suelo.queda === null ? 0 : suelo.queda.ancho * suelo.queda.alto;
      expect(cortado + queda).toBe(a * b);
      for (const { x, y, lado, cuantos, hacia } of suelo.cortes) {
        if (cuantos === 0) continue;
        expect(x + (hacia === 'derecha' ? cuantos * lado : lado)).toBeLessThanOrEqual(a);
        expect(y + (hacia === 'abajo' ? cuantos * lado : lado)).toBeLessThanOrEqual(b);
      }
    },
  );
});

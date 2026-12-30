import { fc, test } from '@fast-check/vitest';
import { expect } from 'vitest';
import { probarAccionesDelLector } from '#aplicacion/laboratorio/_pruebas/arnes.ts';
import { UNIDADES } from './estado.ts';
import type { Accion, Configuracion } from './estado.ts';
import { mesaDeUnidades } from './instrumento.ts';
import { loQueSale, MILISEGUNDOS } from './reglas.ts';

probarAccionesDelLector(mesaDeUnidades, fc.constant<Accion>({ tipo: 'probar' }));

const tiempos: fc.Arbitrary<Configuracion> = fc.record({
  cuenta: fc.integer({ min: -100_000, max: 100_000 }),
  de: fc.constantFrom(...UNIDADES),
  a: fc.constantFrom(...UNIDADES),
});

test.prop([tiempos])('ninguna se aleja una raya entera, y cada una va hacia su lado', (tiempo) => {
  const [cast, floor, round, ceil] = (['cast', 'floor', 'round', 'ceil'] as const).map(
    (manera) => loQueSale(manera, tiempo) ?? Number.NaN,
  );
  // En milisegundos, para no comparar decimales.
  const total = tiempo.cuenta * MILISEGUNDOS[tiempo.de];
  const cada = MILISEGUNDOS[tiempo.a];
  const seAleja = (cuenta = Number.NaN): number => cuenta * cada - total;
  expect(seAleja(floor)).toBeLessThanOrEqual(0);
  expect(seAleja(ceil)).toBeGreaterThanOrEqual(0);
  expect(seAleja(ceil) - seAleja(floor)).toBe(total % cada === 0 ? 0 : cada);
  expect(Math.abs((cast ?? Number.NaN) * cada)).toBeLessThanOrEqual(Math.abs(total));
  expect([floor, ceil]).toContain(cast);
  expect(Math.abs(seAleja(round))).toBe(Math.min(Math.abs(seAleja(floor)), Math.abs(seAleja(ceil))));
});

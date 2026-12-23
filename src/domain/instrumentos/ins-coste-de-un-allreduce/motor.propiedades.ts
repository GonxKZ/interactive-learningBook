import { fc, test } from '@fast-check/vitest';
import { expect } from 'vitest';
import { probarAccionesDelLector } from '#aplicacion/laboratorio/_pruebas/arnes.ts';
import { cruceDe, sumaDe, tiempoDe } from './cuenta.ts';
import type { Conexion, Reparto } from './cuenta.ts';
import { mesaDelAllreduce } from './instrumento.ts';
import { motor, tiempoGastado, todas } from './motor.ts';

probarAccionesDelLector(mesaDelAllreduce, fc.constant({ tipo: 'ronda' }));

const reparto: fc.Arbitrary<Reparto> = fc.record({
  manera: fc.constantFrom('anillo', 'arbol', 'todas-a-la-0'),
  tarjetas: fc.constantFrom(2, 4, 8),
});
const conexion: fc.Arbitrary<Conexion> = fc.record({
  latencia: fc.integer({ min: 0, max: 100 }),
  caudal: fc.integer({ min: 1, max: 900 }),
});
const bytes = fc.integer({ min: 1, max: 2 ** 30 });

test.prop([reparto, conexion, bytes])(
  'de cualquier manera acaban todas con la suma, y tarda lo que dice la fórmula',
  (suyo, enlace, cuantos) => {
    let estado = motor.iniciar({ ...suyo, ...enlace, bytes: cuantos, conOtrosTamanos: false, regla: null });
    while (motor.siguiente(estado) !== null) ({ estado } = motor.reducir(estado, { tipo: 'ronda' }));
    expect(estado.tarjetas.flat().every((sumadas) => sumadas === todas(suyo.tarjetas))).toBe(true);
    expect(tiempoGastado(estado)).toEqual(tiempoDe(suyo, enlace, cuantos));
  },
);

test.prop([fc.constantFrom<2 | 4 | 8>(2, 4, 8), conexion, bytes])(
  'el árbol nunca tarda más que pasando todo por la 0',
  (tarjetas, enlace, cuantos) => {
    const tarda = (manera: Reparto['manera']): number =>
      sumaDe(tiempoDe({ manera, tarjetas }, enlace, cuantos));
    expect(tarda('arbol')).toBeLessThanOrEqual(tarda('todas-a-la-0') * (1 + 1e-12));
  },
);

test.prop([fc.constantFrom<2 | 4 | 8>(2, 4, 8), bytes])(
  'en el anillo ninguna manda más de dos vectores, por muchas que sean',
  (tarjetas, cuantos) => {
    const { pasar } = tiempoDe({ manera: 'anillo', tarjetas }, { latencia: 0, caudal: 0.001 }, cuantos);
    expect(pasar).toBeLessThan(2 * cuantos);
  },
);

test.prop([fc.constantFrom<2 | 4 | 8>(2, 4, 8), conexion, bytes])(
  'el anillo gana al árbol justo a partir del cruce',
  (tarjetas, enlace, cuantos) => {
    const tarda = (manera: Reparto['manera']): number =>
      sumaDe(tiempoDe({ manera, tarjetas }, enlace, cuantos));
    const cruce = cruceDe(tarjetas, enlace);
    if (cuantos > cruce * 1.001) expect(tarda('anillo')).toBeLessThan(tarda('arbol'));
    if (cuantos < cruce * 0.999) expect(tarda('arbol')).toBeLessThan(tarda('anillo'));
  },
);

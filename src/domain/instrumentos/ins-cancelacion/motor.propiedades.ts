import { fc, test } from '@fast-check/vitest';
import { expect } from 'vitest';
import { probarAccionesDelLector } from '#aplicacion/laboratorio/_pruebas/arnes.ts';
import { redondearDecimal } from '../../numeros/decimal.ts';
import { deClave, multiplicar, racional, restar } from '../../numeros/racional.ts';
import { mesaDeLaCancelacion } from './instrumento.ts';
import { motor } from './motor.ts';
import type { Accion } from './motor.ts';

const centesimas = fc.integer({ min: -99_999, max: 99_999 });
const enTexto = (valor: number): string => (valor / 100).toFixed(2);

const accion: fc.Arbitrary<Accion> = fc.oneof(
  { weight: 5, arbitrary: fc.constant<Accion>({ tipo: 'avanzar' }) },
  {
    weight: 1,
    arbitrary: fc.integer({ min: 0, max: 9 }).map((cuantas): Accion => ({ tipo: 'cifras', cuantas })),
  },
  {
    weight: 2,
    arbitrary: fc
      .tuple(
        fc.constantFrom('a', 'b', 'c'),
        fc.oneof(centesimas.map(enTexto), fc.constantFrom('', 'patata', '0', '1e30', '1/3')),
      )
      .map(([dato, texto]): Accion => ({ tipo: 'escribir', dato, texto })),
  },
);

probarAccionesDelLector(mesaDeLaCancelacion, accion, { historias: 60 });

test.prop([centesimas, centesimas, centesimas, fc.integer({ min: 2, max: 7 })])(
  'da lo mismo que hacer las cuatro operaciones a mano',
  (a, b, c, cifras) => {
    const guardar = (valor: ReturnType<typeof racional>) => redondearDecimal(valor, cifras);
    const [da, db, dc] = [a, b, c].map((valor) => guardar(racional(BigInt(valor), 100n)));
    if (da === undefined || db === undefined || dc === undefined) throw new Error('Son tres');
    let estado = motor.iniciar({ a: enTexto(a), b: enTexto(b), c: enTexto(c), cifras });
    for (let toca = motor.siguiente(estado); toca !== null; toca = motor.siguiente(estado))
      estado = motor.reducir(estado, toca).estado;
    const cuadrado = guardar(multiplicar(db, db));
    const producto = guardar(multiplicar(guardar(multiplicar(racional(4n), da)), dc));
    expect(deClave(estado.guardados.resta ?? '')).toEqual(guardar(restar(cuadrado, producto)));
  },
);

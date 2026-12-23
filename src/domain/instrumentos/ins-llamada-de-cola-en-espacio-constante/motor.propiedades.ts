import { fc, test } from '@fast-check/vitest';
import { expect } from 'vitest';
import { probarAccionesDelLector } from '#aplicacion/laboratorio/_pruebas/arnes.ts';
import { mesaDeLaCola } from './instrumento.ts';
import { CABEN, N_MAXIMA, motor } from './motor.ts';
import type { Accion, Estado } from './motor.ts';

const programa = fc.constantFrom('suma' as const, 'suma-y-sigue' as const, 'par-o-impar' as const);
const acciones: fc.Arbitrary<Accion> = fc.oneof(
  { weight: 6, arbitrary: fc.constant<Accion>({ tipo: 'sigue' }) },
  fc.record({ tipo: fc.constant('cambia-n' as const), n: fc.oneof(fc.integer(), fc.double()) }),
  fc.record({ tipo: fc.constant('cambia-el-programa' as const), programa }),
  fc.record({ tipo: fc.constant('cambia-la-regla' as const), reutiliza: fc.boolean() }),
);

probarAccionesDelLector(mesaDeLaCola, acciones);

const acabar = (inicial: Estado): Estado => {
  let estado = inicial;
  for (let accion = motor.siguiente(estado); accion !== null; accion = motor.siguiente(estado))
    estado = motor.reducir(estado, accion).estado;
  return estado;
};

test.prop([programa, fc.integer({ min: 0, max: N_MAXIMA }), fc.boolean()])(
  'el sitio que ocupa solo depende de si queda algo pendiente',
  (cual, n, reutiliza) => {
    const { maximo, fin } = acabar(motor.iniciar({ programa: cual, n, reutiliza }));
    const crece = cual === 'suma' || !reutiliza;
    expect(maximo).toBe(crece ? Math.min(n + 1, CABEN) : 1);
    expect(fin).toBe(crece && n + 1 > CABEN ? 'sin-sitio' : 'bien');
  },
);

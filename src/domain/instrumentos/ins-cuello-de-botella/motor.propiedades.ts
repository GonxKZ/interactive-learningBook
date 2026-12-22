import { fc, test } from '@fast-check/vitest';
import { expect } from 'vitest';
import { probarAccionesDelLector } from '#aplicacion/laboratorio/_pruebas/arnes.ts';
import { mesaDelCuelloDeBotella } from './instrumento.ts';
import { motor } from './motor.ts';
import type { Accion } from './motor.ts';

const lista = fc.array(fc.integer({ min: 1, max: 255 }), { minLength: 1, maxLength: 5 });

probarAccionesDelLector(
  mesaDelCuelloDeBotella,
  fc.oneof(
    fc.constant<Accion>({ tipo: 'turno' }),
    fc.record({
      tipo: fc.constant('lista' as const),
      lista: fc.array(fc.integer({ min: -1, max: 300 }), { maxLength: 7 }),
    }),
  ),
);

test.prop([lista, fc.constantFrom<1 | 2>(1, 2), fc.constantFrom('bucle' as const, 'seguido' as const)])(
  'cualquier lista sale bien sumada, salvo si el programa tiene que reescribirse y no puede',
  (numeros, tubos, programa) => {
    let estado = motor.iniciar({ programa, tubos, lista: numeros });
    for (let i = 0; i < 100 && motor.siguiente(estado) !== null; i += 1)
      ({ estado } = motor.reducir(estado, { tipo: 'turno' }));
    if (programa === 'bucle' && tubos === 2) return;
    expect(estado.maquina.fase).toBe('parada');
    expect(estado.maquina.memoria[9]).toBe(numeros.reduce((suma, numero) => suma + numero, 0) % 256);
  },
);

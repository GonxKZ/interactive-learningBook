import { fc, test } from '@fast-check/vitest';
import { expect } from 'vitest';
import { probarAccionesDelLector } from '#aplicacion/laboratorio/_pruebas/arnes.ts';
import { AUXILIARES, cadenaDe } from './corutina.ts';
import { mesaDeLasCorutinas } from './instrumento.ts';
import { motor } from './motor.ts';
import type { Accion } from './motor.ts';

const accion: fc.Arbitrary<Accion> = fc.oneof(
  { weight: 4, arbitrary: fc.constant<Accion>({ tipo: 'avanzar' }) },
  {
    weight: 1,
    arbitrary: fc
      .constantFrom(...AUXILIARES, 'productor', 'nadie')
      .map((funcion): Accion => ({ tipo: 'convertir', funcion })),
  },
);
probarAccionesDelLector(mesaDeLasCorutinas, accion);

test.prop([fc.integer({ min: 0, max: 5 }), fc.subarray([...AUXILIARES])])(
  'sin pila funciona justo cuando saben parar todas las de en medio, y con pila siempre',
  (auxiliares, corutinas) => {
    let estado = motor.iniciar({ auxiliares, corutinas });
    for (let toca = motor.siguiente(estado); toca !== null; toca = motor.siguiente(estado))
      estado = motor.reducir(estado, toca).estado;
    const todas = cadenaDe(estado)
      .slice(1)
      .every((funcion) => corutinas.some((una) => una === funcion));
    expect(estado.con.recibido).toEqual(['pan', 'queso']);
    expect(estado.sin.recibido).toEqual(todas ? ['pan', 'queso'] : []);
    expect(estado.sin.fallo === null).toBe(todas);
  },
);

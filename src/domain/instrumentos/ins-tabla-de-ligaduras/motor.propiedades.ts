import { fc, test } from '@fast-check/vitest';
import { expect } from 'vitest';
import { probarAccionesDelLector } from '#aplicacion/laboratorio/_pruebas/arnes.ts';
import { insTablaDeLigaduras } from './instrumento.ts';
import { ARGUMENTOS, REFERENCIAS } from './ligar.ts';
import { elegida, motor } from './motor.ts';
import type { Accion, Estado } from './motor.ts';

const tipo = fc.constantFrom('int', 'double');
const accion: fc.Arbitrary<Accion> = fc.oneof(
  fc.record({ tipo: fc.constant('caer') }),
  fc.record({ tipo: fc.constant('quitar-o-poner'), funcion: fc.constantFrom(...REFERENCIAS) }),
  fc.record({ tipo: fc.constant('cambiar-de-tipo'), a: tipo }),
);
probarAccionesDelLector(insTablaDeLigaduras, accion);

const hastaQueParen = (estado: Estado): Estado => {
  const siguiente = motor.siguiente(estado);
  return siguiente === null ? estado : hastaQueParen(motor.reducir(estado, siguiente).estado);
};
const puestas = fc.record({
  'int&': fc.boolean(),
  'int&&': fc.boolean(),
  'const int&&': fc.boolean(),
  'const int&': fc.boolean(),
});

test.prop([fc.record({ tipo, puestas }), fc.array(accion, { maxLength: 40 })])(
  'da igual en qué orden se quiten, se pongan y caigan: al final cada uno está en la que elegiría el compilador',
  (configuracion, acciones) => {
    const final = hastaQueParen(
      acciones.reduce((estado, una) => motor.reducir(estado, una).estado, motor.iniciar(configuracion)),
    );
    for (const uno of ARGUMENTOS) expect(final.bolas[uno].en).toBe(elegida(final, uno));
  },
);

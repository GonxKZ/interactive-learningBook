import { fc, test } from '@fast-check/vitest';
import { expect } from 'vitest';
import { probarAccionesDelLector } from '#aplicacion/laboratorio/_pruebas/arnes.ts';
import { mesaDeEstadosOHilo } from './instrumento.ts';
import { motor } from './motor.ts';

const byte = fc.constantFrom(...Array.from('0123456789abcxyz'), 'ñ', '', ' ');

probarAccionesDelLector(
  mesaDeEstadosOHilo,
  fc.oneof(
    fc.record({ tipo: fc.constant('llega' as const), conversacion: fc.integer({ min: -1, max: 3 }) }),
    fc.record({ tipo: fc.constant('escribe' as const), conversacion: fc.integer({ min: -1, max: 3 }), byte }),
  ),
);

/** Un mensaje que cumple el trato: entre una y nueve letras o cifras, con su número delante. */
const mensaje = fc.string({
  unit: fc.constantFrom(...Array.from('abcdefghijklmnopqrstuvwxyz0123456789')),
  minLength: 1,
  maxLength: 9,
});

test.prop([fc.array(mensaje, { maxLength: 6 })])(
  'si todos los mensajes cumplen el trato, las dos versiones entregan justo lo que se escribió',
  (escritos) => {
    let estado = motor.iniciar({ llegan: [escritos.map((texto) => `${texto.length}${texto}`).join('')] });
    for (let accion = motor.siguiente(estado); accion !== null; accion = motor.siguiente(estado)) {
      estado = motor.reducir(estado, accion).estado;
    }
    expect(estado.conversaciones[0]?.maquina.entregados).toEqual(escritos);
    expect(estado.conversaciones[0]?.hilo.entregados).toEqual(escritos);
  },
);

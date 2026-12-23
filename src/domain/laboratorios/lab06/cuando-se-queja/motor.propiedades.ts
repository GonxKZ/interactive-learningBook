/** Lo que cumple la mesa haga lo que haga el lector, además del contrato que comprueba el arnés. */
import { fc, test } from '@fast-check/vitest';
import { describe, expect } from 'vitest';
import { probarAccionesDelLector } from '#aplicacion/laboratorio/_pruebas/arnes.ts';
import { mesa } from './mesa.ts';
import { motor } from './motor.ts';
import type { Accion } from './sucesos.ts';
import { PETICIONES, TIPOS } from './tipos.ts';
import type { Configuracion } from './tipos.ts';

const pide = fc.constantFrom(...PETICIONES);
const tipo = fc.constantFrom(...TIPOS);

const acciones: fc.Arbitrary<Accion> = fc.oneof(
  { arbitrary: fc.constant({ tipo: 'paso' } as const), weight: 4 },
  { arbitrary: fc.constant({ tipo: 'momento' } as const), weight: 2 },
  { arbitrary: fc.record({ tipo: fc.constant('pedir' as const), pide }), weight: 1 },
  {
    arbitrary: fc.record({ tipo: fc.constant('usar' as const), con: tipo, empatan: fc.boolean() }),
    weight: 1,
  },
);

probarAccionesDelLector(mesa, acciones);

const terminar = (configuracion: Configuracion, previas: readonly Accion[] = []) => {
  let estado = motor.iniciar(configuracion);
  for (const accion of previas) ({ estado } = motor.reducir(estado, accion));
  for (let accion = motor.siguiente(estado); accion !== null; accion = motor.siguiente(estado)) {
    ({ estado } = motor.reducir(estado, accion));
  }
  return estado;
};

describe('se llegue como se llegue', () => {
  const configuracion = fc.record({ pide, tipo, empatan: fc.boolean() });

  test.prop([configuracion, fc.array(acciones, { maxLength: 25 })])(
    'el final solo depende de lo que hay preparado, no de lo que se cambió por el camino',
    (partida, previas) => {
      const final = terminar(partida, previas);
      expect(final).toEqual(terminar(final.configuracion));
    },
  );

  test.prop([configuracion])('pedir más no cambia cuándo se quejan los conceptos', (partida) => {
    const orden = ['compilar', 'usar', 'ejecutar'];
    const cuando = (una: Configuracion['pide']) =>
      terminar({ ...partida, pide: una }).franjas.conceptos.quejas[0]?.momento ?? 'nunca';
    const [antes, ahora] = [cuando(partida.pide), cuando('las-dos')].map((uno) => orden.indexOf(uno));
    expect(ahora).toBe(antes);
  });
});

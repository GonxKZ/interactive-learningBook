import { fc, test } from '@fast-check/vitest';
import { describe, expect } from 'vitest';
import { probarAccionesDelLector } from '#aplicacion/laboratorio/_pruebas/arnes.ts';
import { huecosDe, sinSalir, tarda } from './estado.ts';
import type { Cliente } from './estado.ts';
import { mesaDeLaOmision } from './instrumento.ts';
import { motor } from './motor.ts';
import type { Accion, Configuracion } from './motor.ts';

probarAccionesDelLector(
  mesaDeLaOmision,
  fc.oneof(
    { weight: 6, arbitrary: fc.constant<Accion>({ tipo: 'seguir' }) },
    { weight: 1, arbitrary: fc.constant<Accion>({ tipo: 'parar' }) },
  ),
);

function acabar(cliente: Cliente, resto: Omit<Configuracion, 'cliente'>) {
  let estado = motor.iniciar({ cliente, ...resto });
  for (let accion = motor.siguiente(estado); accion !== null; accion = motor.siguiente(estado))
    ({ estado } = motor.reducir(estado, accion));
  return estado;
}

const servidores = fc.record({
  cada: fc.integer({ min: 1, max: 30 }),
  servicio: fc.integer({ min: 1, max: 40 }),
  parada: fc.integer({ min: 0, max: 250 }),
  dura: fc.constant(300),
});

describe('con cualquier servidor', () => {
  test.prop([servidores])('contar desde la hora que tocaba da lo mismo que pedir a su hora', (servidor) => {
    expect(acabar('corrige', servidor).peticiones.map(tarda)).toEqual(
      acabar('a-su-hora', servidor).peticiones.map(tarda),
    );
  });

  test.prop([servidores, fc.constantFrom<Cliente>('espera', 'a-su-hora', 'corrige')])(
    'al acabar, cada una de las que tocaban ha salido o se cuenta entre las que no',
    (servidor, cliente) => {
      const { peticiones, ...resto } = acabar(cliente, servidor);
      expect(peticiones.length + sinSalir({ peticiones, ...resto })).toBe(huecosDe(resto.configuracion));
    },
  );

  test.prop([servidores])(
    'el que espera nunca hace más peticiones, y a los otros no les falta ninguna',
    (servidor) => {
      const aSuHora = acabar('a-su-hora', servidor);
      expect(acabar('espera', servidor).peticiones.length).toBeLessThanOrEqual(aSuHora.peticiones.length);
      expect(sinSalir(aSuHora)).toBe(0);
    },
  );
});

import { fc, test } from '@fast-check/vitest';
import { describe, expect } from 'vitest';
import { probarAccionesDelLector } from '#aplicacion/laboratorio/_pruebas/arnes.ts';
import { INTENTOS } from './estado.ts';
import type { Accion, Configuracion, Paquete } from './estado.ts';
import { mesaDeLosReintentos, motor } from './instrumento.ts';

const paquetes: fc.Arbitrary<Paquete> = fc.record({
  clase: fc.constantFrom('peticion', 'respuesta'),
  intento: fc.integer({ min: 0, max: INTENTOS.maximo + 1 }),
});
const acciones: fc.Arbitrary<Accion> = fc.oneof(
  fc.constant<Accion>({ tipo: 'pide' }),
  paquetes.map((paquete): Accion => ({ tipo: 'llega', paquete })),
  paquetes.map((paquete): Accion => ({ tipo: 'se-pierde', paquete })),
  fc.constant<Accion>({ tipo: 'devuelve' }),
  fc.constant<Accion>({ tipo: 'olvida' }),
);
probarAccionesDelLector(mesaDeLosReintentos, acciones);

const reglas: fc.Arbitrary<Configuracion> = fc.record({
  conIdentificador: fc.boolean(),
  intentos: fc.integer({ min: INTENTOS.minimo, max: INTENTOS.maximo }),
  sePierden: fc.boolean(),
  seArrepiente: fc.boolean(),
  olvida: fc.boolean(),
  guion: fc.constant([]),
});

describe('con cualquier red', () => {
  test.prop([reglas, fc.array(acciones, { maxLength: 40 })])(
    'no se vende más de una por petición, y con el identificador guardado, una en total',
    (configuracion, elegidas) => {
      const { entradas, pedidas } = elegidas.reduce(
        (estado, accion) => motor.reducir(estado, accion).estado,
        motor.iniciar(configuracion),
      );
      expect(entradas.length).toBeLessThanOrEqual(pedidas);
      if (configuracion.conIdentificador && !configuracion.olvida)
        expect(entradas.length).toBeLessThanOrEqual(1);
    },
  );

  test.prop([reglas, fc.array(acciones, { maxLength: 40 })])(
    'Ana no sabe de ninguna entrada que la tienda no haya vendido',
    (configuracion, elegidas) => {
      const { entradas, sabe } = elegidas.reduce(
        (estado, accion) => motor.reducir(estado, accion).estado,
        motor.iniciar(configuracion),
      );
      const vendidas = entradas.map(({ butaca }) => butaca);
      for (const { butaca } of sabe) expect(vendidas).toContain(butaca);
    },
  );
});

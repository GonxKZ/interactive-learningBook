/** Cuántas historias prueba el arnés: las que se piden para todo el proyecto, las de la mesa o cien. */
import { fc } from '@fast-check/vitest';
import { beforeAll, describe, expect, it, vi } from 'vitest';
import type { Mesa } from '#dominio/laboratorios/nucleo/motor.ts';
import type { Decision } from '../revision.ts';
import { probarAccionesDelLector, probarMesa } from './arnes.ts';
import { mesaDeCuenta } from './cuenta.ts';

const visto = vi.hoisted(() => ({ historias: 0 }));

vi.mock(import('../revision.ts'), async (importar) => {
  const suyo = await importar();
  return {
    ...suyo,
    revisarRecorrido: <Configuracion, Estado, Accion, Suceso>(
      mesa: Mesa<Configuracion, Estado, Accion, Suceso>,
      escena: number,
      lista: readonly Decision<Accion>[],
    ) => {
      visto.historias += 1;
      return suyo.revisarRecorrido(mesa, escena, lista);
    },
  };
});

const acciones = fc.record({ hilo: fc.integer({ min: -2, max: 5 }) });

describe.each([
  { pedidas: 7, deLaMesa: undefined, son: 7 },
  { pedidas: 7, deLaMesa: 3, son: 7 },
  { pedidas: undefined, deLaMesa: 3, son: 3 },
  { pedidas: undefined, deLaMesa: undefined, son: 100 },
])('si se piden $pedidas y la mesa dice $deLaMesa', ({ pedidas, deLaMesa, son }) => {
  const opciones = deLaMesa === undefined ? {} : { historias: deLaMesa };
  describe.each([
    { quien: 'probarMesa', registrar: () => probarMesa(mesaDeCuenta, opciones) },
    {
      quien: 'probarAccionesDelLector',
      registrar: () => probarAccionesDelLector(mesaDeCuenta, acciones, opciones),
    },
  ])('$quien', ({ registrar }) => {
    beforeAll(() => {
      visto.historias = 0;
    });

    const deAntes = fc.readConfigureGlobal();
    fc.resetConfigureGlobal();
    fc.configureGlobal({
      ...(deAntes.seed === undefined ? {} : { seed: deAntes.seed }),
      ...(pedidas === undefined ? {} : { numRuns: pedidas }),
    });
    registrar();
    fc.configureGlobal(deAntes);

    // Cuenta lo que han hecho las pruebas que acaba de registrar el arnés: a solas, con `-t`, no ve ninguna.
    it(`prueba ${son}`, () => {
      expect(visto.historias).toBe(son);
    });
  });
});

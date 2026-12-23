import { fc, test } from '@fast-check/vitest';
import { describe, expect } from 'vitest';
import { probarAccionesDelLector } from '#aplicacion/laboratorio/_pruebas/arnes.ts';
import { CABECERA, componerExpresion } from '../../../../../pruebas/lab05/categorias/generador.ts';
import { escribirPrograma } from '../../../../../pruebas/lab05/categorias/programas-al-azar.ts';
import { mesaDeCategorias } from './mesa.ts';
import type { Accion, Configuracion } from './modelo.ts';
import { motorDeCategorias as motor } from './motor.ts';

const accion: fc.Arbitrary<Accion> = fc.oneof(
  fc.constant<Accion>({ tipo: 'seguir' }),
  fc.constant<Accion>({ tipo: 'terminar' }),
  fc.record({
    tipo: fc.constant('elegir'),
    pieza: fc
      .tuple(fc.constantFrom('nodo', 'referencia', 'objeto', 'nada'), fc.nat(60))
      .map(([nombre, numero]) => `${nombre}-${numero}`),
  }),
);

probarAccionesDelLector(mesaDeCategorias, accion);

/** Una expresión o un programa cualquiera, compile o no. */
const configuracion: fc.Arbitrary<Configuracion> = fc.oneof(
  fc.nat(1_000_000).map((semilla) => ({
    actividad: 'clasificar' as const,
    cabecera: CABECERA,
    expresion: componerExpresion(semilla),
  })),
  fc
    .tuple(fc.nat(1_000_000), fc.constantFrom('cpp23', 'cpp23-sin-elidir', 'cpp14-sin-elidir'))
    .map(([semilla, modo]) => ({
      actividad: 'ejecutar' as const,
      lineas: escribirPrograma(semilla),
      modo,
    })),
);

describe('con cualquier expresión y cualquier programa', () => {
  test.prop([configuracion])(
    'ir paso a paso y de un golpe acaban igual, y ningún invariante exigible se rompe',
    (una) => {
      const partida = motor.iniciar(una);
      let estado = partida;
      for (let paso = motor.siguiente(estado); paso !== null; paso = motor.siguiente(estado)) {
        const { estado: despues, sucesos } = motor.reducir(estado, paso);
        expect(sucesos).toHaveLength(1);
        expect(sucesos[0]?.clase).toBe('hecho');
        expect(despues).not.toEqual(estado);
        estado = despues;
        for (const { nombre, seCumple, exigible } of motor.invariantes) {
          const exigido = exigible === undefined || exigible(estado);
          expect([nombre, !exigido || seCumple(estado)]).toEqual([nombre, true]);
        }
      }
      if (estado !== partida) expect(motor.reducir(partida, { tipo: 'terminar' }).estado).toEqual(estado);
      expect(motor.reducir(estado, { tipo: 'terminar' })).toEqual({
        estado,
        sucesos: [expect.objectContaining({ clase: 'rechazo', piezas: [] })],
      });
    },
  );
});

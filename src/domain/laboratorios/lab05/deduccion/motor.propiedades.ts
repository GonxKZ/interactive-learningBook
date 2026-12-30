import { fc, test } from '@fast-check/vitest';
import { describe, expect } from 'vitest';
import type { IdPieza } from '#dominio/compartido/identificadores.ts';
import type { PiezaViva } from '#dominio/laboratorios/nucleo/motor.ts';
import { probarAccionesDelLector } from '#aplicacion/laboratorio/_pruebas/arnes.ts';
import { COMUN, escribirCaso } from '../../../../../pruebas/lab05/deduccion/generador.ts';
import { mesaDeDeduccion } from './mesa.ts';
import type { Accion, Configuracion, Estado } from './modelo.ts';
import { motorDeDeduccion as motor } from './motor.ts';

const numero = fc.integer({ min: 1, max: 4 });
const pieza = fc.oneof(
  fc.constantFrom('linea', 'eleccion', 'construccion', 'expresion', 'variable', 'tabla', 'nada'),
  fc.tuple(fc.constantFrom('molde', 'funcion'), numero).map((partes) => partes.join('-')),
  fc
    .tuple(fc.constantFrom('pareja', 'hueco', 'condicion', 'llegada', 'casilla'), numero, numero)
    .map((partes) => partes.join('-')),
  fc.tuple(fc.constant('capa'), numero, numero, numero).map((partes) => partes.join('-')),
);
const accion: fc.Arbitrary<Accion> = fc.oneof(
  fc.constant<Accion>({ tipo: 'seguir' }),
  fc.constant<Accion>({ tipo: 'terminar' }),
  fc.record({ tipo: fc.constant('elegir'), pieza }),
);

probarAccionesDelLector(mesaDeDeduccion, accion);

/** Una línea cualquiera, compile o no, o la tabla de un tipo cualquiera. */
const DE_SIEMPRE = COMUN.split('\n').filter((linea) => !linea.startsWith('#'));
const configuracion: fc.Arbitrary<Configuracion> = fc.oneof(
  {
    weight: 6,
    arbitrary: fc.nat(1_000_000).map((semilla) => {
      const { cabecera, linea } = escribirCaso(semilla);
      return { actividad: 'encajar' as const, cabecera: [...DE_SIEMPRE, ...cabecera].join('\n'), linea };
    }),
  },
  {
    weight: 1,
    arbitrary: fc
      .constantFrom('int', 'const S', 'int[3]', 'int (*)(char)', 'void', 'int &&', 'nada')
      .map((tipo) => ({ actividad: 'colapsar' as const, tipo })),
  },
);

/** Todas las piezas, cada una detrás de la que la lleva dentro. */
function todas(estado: Estado): readonly PiezaViva[] {
  const bajar = (id: IdPieza): readonly PiezaViva[] => {
    const una = motor.examinar(estado, id);
    return una === null ? [] : [una, ...una.partes.flatMap(bajar)];
  };
  return motor.piezas(estado).flatMap(bajar);
}

describe('con cualquier línea', () => {
  test.prop([configuracion])(
    'ir paso a paso y de un golpe acaban igual, y ningún invariante se rompe por el camino',
    (una) => {
      const partida = motor.iniciar(una);
      let estado = partida;
      for (let paso = motor.siguiente(estado); paso !== null; paso = motor.siguiente(estado)) {
        const { estado: despues, sucesos } = motor.reducir(estado, paso);
        expect(sucesos).toHaveLength(1);
        expect(sucesos[0]?.clase).toBe('hecho');
        expect(despues).not.toEqual(estado);
        estado = despues;
        for (const { nombre, seCumple } of motor.invariantes)
          expect([nombre, seCumple(estado)]).toEqual([nombre, true]);
      }
      expect(motor.reducir(partida, { tipo: 'terminar' }).estado).toEqual(estado);
      expect(motor.reducir(estado, { tipo: 'terminar' })).toEqual({
        estado,
        sucesos: [expect.objectContaining({ clase: 'rechazo', piezas: [] })],
      });
    },
  );

  test.prop([fc.nat(1_000_000), fc.infiniteStream(fc.nat(30))])(
    'empezando por la pareja que se quiera, se llega al mismo sitio',
    (semilla, azar) => {
      const { cabecera, linea } = escribirCaso(semilla);
      const inicio = motor.iniciar({
        actividad: 'encajar',
        cabecera: [...DE_SIEMPRE, ...cabecera].join('\n'),
        linea,
      });
      const derecho = motor.reducir(inicio, { tipo: 'terminar' }).estado;
      let estado = inicio;
      for (let paso = 0; paso < 200 && motor.siguiente(estado) !== null; paso += 1) {
        const piezas = todas(estado);
        const cual = piezas[(azar.next().value ?? 0) % piezas.length]?.id ?? 'linea';
        const { estado: elegido } = motor.reducir(estado, { tipo: 'elegir', pieza: cual });
        estado = elegido === estado ? motor.reducir(estado, { tipo: 'seguir' }).estado : elegido;
        for (const { nombre, seCumple } of motor.invariantes)
          expect([nombre, seCumple(estado)]).toEqual([nombre, true]);
      }
      expect(todas(estado)).toEqual(todas(derecho));
    },
  );
});

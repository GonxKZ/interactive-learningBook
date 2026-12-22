import { fc, test } from '@fast-check/vitest';
import { describe, expect } from 'vitest';
import { probarAccionesDelLector } from '#aplicacion/laboratorio/_pruebas/arnes.ts';
import { generar } from '../../../../../pruebas/lab05/declaraciones/generador.ts';
import type { CapaElegida } from '../comun/escritura.ts';
import { mesaDeDeclaraciones } from './mesa.ts';
import { BASES } from './modelo.ts';
import type { Accion, Configuracion } from './modelo.ts';
import { motorDeDeclaraciones as motor } from './motor.ts';

const capa: fc.Arbitrary<CapaElegida> = fc.oneof(
  fc.record({
    clase: fc.constant('puntero'),
    cv: fc.constantFrom<('const' | 'volatile')[][]>([], ['const']),
  }),
  fc.record({ clase: fc.constant('referencia'), valor: fc.constantFrom('lvalue', 'rvalue') }),
  fc.record({ clase: fc.constant('miembro'), de: fc.constant('S') }),
  fc.record({ clase: fc.constant('array'), limite: fc.integer({ min: 1, max: 9 }) }),
  fc.record({
    clase: fc.constant('funcion'),
    parametros: fc.constantFrom<string[][]>([], ['int'], ['int', 'char']),
  }),
);

const accion: fc.Arbitrary<Accion> = fc.oneof(
  fc.constant<Accion>({ tipo: 'seguir' }),
  fc.constant<Accion>({ tipo: 'terminar' }),
  fc.record({ tipo: fc.constant('anadir'), capa }),
  fc.record({ tipo: fc.constant('poner-base'), base: fc.constantFrom(...BASES, 'cosa') }),
  fc.record({
    tipo: fc.constant('elegir'),
    pieza: fc
      .tuple(fc.constantFrom('nodo', 'objeto', 'pieza', 'base', 'nombre'), fc.nat(20))
      .map(([nombre, numero]) => (nombre.length > 4 && nombre !== 'nombre' ? `${nombre}-${numero}` : nombre)),
  }),
);

probarAccionesDelLector(mesaDeDeclaraciones, accion);

/** Una declaración cualquiera, en cualquiera de las actividades que parten de un texto. */
const configuracion: fc.Arbitrary<Configuracion> = fc
  .tuple(
    fc.nat(1_000_000),
    fc.constantFrom('cpp', 'c'),
    fc.constantFrom('analizar', 'leer', 'quitar', 'asignar'),
  )
  .map(([semilla, lenguaje, actividad]) => {
    const texto = generar(semilla, 1, lenguaje)[0]?.texto ?? '';
    return actividad === 'leer'
      ? { actividad, texto, lenguaje, recetas: false }
      : { actividad, texto, lenguaje };
  });

describe('con una declaración cualquiera', () => {
  test.prop([configuracion])(
    'ir paso a paso y de un golpe acaban igual, y ningún invariante se rompe',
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
      if (estado !== partida) expect(motor.reducir(partida, { tipo: 'terminar' }).estado).toEqual(estado);
      expect(motor.reducir(estado, { tipo: 'terminar' })).toEqual({
        estado,
        sucesos: [expect.objectContaining({ clase: 'rechazo', piezas: [] })],
      });
    },
  );
});

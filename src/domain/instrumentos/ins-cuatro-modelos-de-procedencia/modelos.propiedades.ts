import { fc, test } from '@fast-check/vitest';
import { describe, expect } from 'vitest';
import { DIRECCION, MODELOS, TAMANO, ejecutar } from './modelos.ts';
import { duenos } from './motor.ts';
import { ENTEROS, MAXIMO_DE_LINEAS, PUNTEROS, escribirInstruccion, leerPrograma } from './programa.ts';
import type { Instruccion } from './programa.ts';

const puntero = fc.constantFrom(...PUNTEROS);
const entero = fc.constantFrom(...ENTEROS);
const numero = fc.oneof(fc.integer({ min: -8, max: 8 }), fc.constantFrom(0x1000, 0x1004, 0x1008));

const sinEnteros: fc.Arbitrary<Instruccion> = fc.oneof(
  fc.record({
    clase: fc.constant('toma' as const),
    en: puntero,
    de: fc.constantFrom('x' as const, 'y' as const),
  }),
  fc.record({
    clase: fc.constant('avanza' as const),
    en: puntero,
    de: puntero,
    pasos: fc.integer({ min: -2, max: 2 }),
  }),
  fc.record({ clase: fc.constant('escribe' as const), por: puntero, valor: fc.integer({ min: 0, max: 99 }) }),
  fc.record({ clase: fc.constant('lee' as const), por: puntero }),
);
const conEnteros: fc.Arbitrary<Instruccion> = fc.oneof(
  sinEnteros,
  fc.record({ clase: fc.constant('a-entero' as const), en: entero, de: puntero }),
  fc.record({ clase: fc.constant('a-puntero' as const), en: puntero, de: entero }),
  fc.record({ clase: fc.constant('pone' as const), en: entero, numero }),
  fc.record({
    clase: fc.constant('calcula' as const),
    en: entero,
    izquierda: entero,
    operador: fc.constantFrom('+' as const, '-' as const, '^' as const, '&' as const, '|' as const),
    derecha: fc.oneof(entero, numero),
  }),
);
const programa = (instruccion: fc.Arbitrary<Instruccion>) =>
  // Los punteros empiezan con valor, para que casi todos los programas lleguen lejos.
  fc
    .array(instruccion, { minLength: 1, maxLength: 8 })
    .map((resto): readonly Instruccion[] => [
      { clase: 'toma', en: 'p', de: 'x' },
      { clase: 'toma', en: 'q', de: 'y' },
      { clase: 'a-entero', en: 'a', de: 'p' },
      ...resto,
    ]);

describe('los cuatro modelos, con programas al azar', () => {
  test.prop([programa(conEnteros)])(
    'si un modelo con procedencia da por bueno un programa, el de direcciones da lo mismo',
    (instrucciones) => {
      const concreto = ejecutar('concreto', instrucciones);
      for (const modelo of MODELOS) {
        const otro = ejecutar(modelo, instrucciones);
        if (otro.falta !== null) continue;
        expect([concreto.falta, concreto.memoria, concreto.leido]).toEqual([null, otro.memoria, otro.leido]);
      }
    },
  );

  test.prop([programa(sinEnteros)])(
    'sin pasar por enteros, los tres modelos con procedencia dicen lo mismo',
    (instrucciones) => {
      const veredicto = (modelo: 'por-los-enteros' | 'pnvi-simple' | 'pnvi-ae-udi') => {
        const { falta, memoria, paso } = ejecutar(modelo, instrucciones);
        return { falta, memoria, paso };
      };
      expect(veredicto('pnvi-simple')).toEqual(veredicto('por-los-enteros'));
      expect(veredicto('pnvi-ae-udi')).toEqual(veredicto('por-los-enteros'));
    },
  );

  test.prop([programa(conEnteros)])(
    'si dicen que una dirección cae fuera, no está dentro de ninguna memoria de la que pueda ser',
    (instrucciones) => {
      for (const modelo of MODELOS) {
        const estado = ejecutar(modelo, instrucciones);
        if (estado.falta?.clase !== 'fuera') continue;
        const { nombre } = estado.falta;
        const valor = Object.entries(estado.punteros).find(([puntero]) => puntero === nombre)?.[1];
        if (valor === undefined) throw new Error(`${nombre} no tiene valor`);
        const dentro = duenos(estado, valor.procedencia).filter(
          (variable) =>
            valor.direccion >= DIRECCION[variable] && valor.direccion < DIRECCION[variable] + TAMANO,
        );
        expect(dentro).toEqual([]);
      }
    },
  );

  test.prop([programa(conEnteros)])('lo expuesto no se deja de exponer', (instrucciones) => {
    let antes: readonly string[] = [];
    for (let hasta = 1; hasta <= instrucciones.length; hasta += 1) {
      const { expuestas } = ejecutar('pnvi-ae-udi', instrucciones.slice(0, hasta));
      expect(expuestas).toEqual(expect.arrayContaining([...antes]));
      antes = expuestas;
    }
  });

  test.prop([programa(conEnteros)])('un programa se escribe y se vuelve a leer igual', (largo) => {
    const instrucciones = largo.slice(0, MAXIMO_DE_LINEAS);
    expect(leerPrograma(instrucciones.map(escribirInstruccion).join('\n'))).toEqual({ instrucciones });
  });
});

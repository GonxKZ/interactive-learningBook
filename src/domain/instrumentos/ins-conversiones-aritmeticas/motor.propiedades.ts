import { fc, test } from '@fast-check/vitest';
import { describe, expect } from 'vitest';
import { probarAccionesDelLector } from '#aplicacion/laboratorio/_pruebas/arnes.ts';
import { comparar } from '../../numeros/racional.ts';
import { insConversionesAritmeticas } from './instrumento.ts';
import { OPERACIONES, TIPOS } from './mezcla.ts';
import { motor, NOMBRES } from './motor.ts';
import type { Accion, Configuracion, Estado } from './motor.ts';

const tipo = fc.constantFrom(...TIPOS);
const accion: fc.Arbitrary<Accion> = fc.oneof(
  fc.constant({ tipo: 'seguir' as const }),
  fc.record({ tipo: fc.constant('declarar' as const), nombre: fc.constantFrom(...NOMBRES), como: tipo }),
);
probarAccionesDelLector(insConversionesAritmeticas, accion);

const numero = fc.oneof(
  fc.integer().map(String),
  fc.bigInt({ min: -(2n ** 63n), max: 2n ** 64n - 1n }).map(String),
  fc.constantFrom('−1', '0', '0,5', '16777217', '9007199254740993', '1e300'),
);
const variable = fc.record({ tipo, numero });
const configuracion: fc.Arbitrary<Configuracion> = fc.record({
  plataforma: fc.constantFrom('linux', 'windows'),
  operacion: fc.constantFrom(...OPERACIONES),
  a: variable,
  b: variable,
});

const hastaElFinal = (inicio: Estado): Estado => {
  const siguiente = motor.siguiente(inicio);
  return siguiente === null ? inicio : hastaElFinal(motor.reducir(inicio, siguiente).estado);
};

describe('cualquier cuenta', () => {
  test.prop([configuracion])(
    'acaba en cuatro pasos, con los dos en el tipo común y cumpliendo todo',
    (suya) => {
      const final = hastaElFinal(motor.iniciar(suya));
      expect(final.a.tipo).toBe(final.mezcla?.comun);
      expect(final.b.tipo).toBe(final.mezcla?.comun);
      expect(final.resultado).not.toBeNull();
      for (const { seCumple } of motor.invariantes) expect(seCumple(final)).toBe(true);
    },
  );

  test.prop([configuracion])('no depende de cuál va delante, salvo la resta y la comparación', (suya) => {
    const alReves = { ...suya, a: suya.b, b: suya.a };
    const [una, otra] = [hastaElFinal(motor.iniciar(suya)), hastaElFinal(motor.iniciar(alReves))];
    expect(otra.mezcla).toEqual(una.mezcla);
    if (suya.operacion !== '-' && suya.operacion !== '<') expect(otra.resultado).toEqual(una.resultado);
  });

  test.prop([configuracion])(
    'entre enteros, solo cambia de valor un negativo que pierde el signo',
    (suya) => {
      const inicio = motor.iniciar(suya);
      const final = hastaElFinal(inicio);
      for (const nombre of NOMBRES) {
        const [antes, despues] = [inicio[nombre].valor, final[nombre].valor];
        const enteros = final.mezcla?.comun !== 'float' && final.mezcla?.comun !== 'double';
        if (enteros && antes.n >= 0n) expect(comparar(antes, despues)).toBe(0);
      }
    },
  );
});

import { fc, test } from '@fast-check/vitest';
import { expect } from 'vitest';
import { compilar, escribirSentencia, interpretar, MAXIMO_DE_SENTENCIAS, REGISTROS } from './programa.ts';
import type { Sentencia } from './programa.ts';

const registro = fc.constantFrom(...REGISTROS);
const byte = fc.integer({ min: 0, max: 255 });

export const sentencia: fc.Arbitrary<Sentencia> = fc.oneof(
  fc.record({ tipo: fc.constant('escribir' as const), registro, valor: byte }),
  fc.record({ tipo: fc.constantFrom('poner-bits' as const, 'quitar-bits' as const), registro, bits: byte }),
  fc.record({ tipo: fc.constantFrom('leer' as const, 'tirar' as const), registro }),
  fc.record({ tipo: fc.constant('esperar' as const), registro, bits: byte }),
);
const programa = fc.array(sentencia, { minLength: 1, maxLength: MAXIMO_DE_SENTENCIAS });

test.prop([programa])('lo que se escribe se vuelve a entender igual', (sentencias) => {
  expect(interpretar(sentencias.map(escribirSentencia).join('\n'))).toEqual({ programa: sentencias });
});

test.prop([fc.string()])('cualquier texto se entiende o se explica', (texto) => {
  const leido = interpretar(texto);
  expect('error' in leido ? leido.error.length : leido.programa.length).toBeGreaterThan(0);
});

test.prop([programa])('sin volatile nunca salen más accesos que con él', (sentencias) => {
  const cuantos = (conVolatile: boolean) =>
    compilar(sentencias, conVolatile).filter(({ hace }) => hace !== 'decidir').length;
  expect(cuantos(false)).toBeLessThanOrEqual(cuantos(true));
});

test.prop([programa])('las órdenes siguen el orden de las sentencias', (sentencias) => {
  for (const conVolatile of [true, false]) {
    const lugares = compilar(sentencias, conVolatile).map(({ sentencia: lugar }) => lugar);
    expect(lugares).toEqual(lugares.toSorted((a, b) => a - b));
  }
});

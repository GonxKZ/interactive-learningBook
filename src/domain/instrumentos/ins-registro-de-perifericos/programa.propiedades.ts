import { fc, test } from '@fast-check/vitest';
import { expect } from 'vitest';
import { programa } from './_pruebas/arbitrarias.ts';
import { compilar, escribirSentencia, interpretar } from './programa.ts';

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

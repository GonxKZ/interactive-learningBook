import { fc, test } from '@fast-check/vitest';
import { expect } from 'vitest';
import { casos } from '#dominio/compartido/_pruebas/casos.ts';
import { ensamblar } from './ensamblador.ts';
import { OPERACIONES, bancosDe, codificar, redondeoDe, sintaxisDe, textoDe } from './instrucciones.ts';
import type { Instruccion, Operacion } from './instrucciones.ts';

const registro = fc.integer({ min: 0, max: 31 });
const par = (minimo: number, maximo: number) =>
  fc.integer({ min: minimo / 2, max: maximo / 2 }).map((mitad) => mitad * 2);

function inmediatoDe(operacion: Operacion): fc.Arbitrary<number> {
  switch (sintaxisDe(operacion)) {
    case 'rd, rs1, inmediato':
      return ['slli', 'srli', 'srai'].includes(operacion)
        ? fc.integer({ min: 0, max: 31 })
        : fc.integer({ min: -2048, max: 2047 });
    case 'rd, inmediato(rs1)':
    case 'rs2, inmediato(rs1)':
      return fc.integer({ min: -2048, max: 2047 });
    case 'rs1, rs2, destino':
      return par(-4096, 4094);
    case 'rd, destino':
      return par(-(2 ** 20), 2 ** 20 - 2);
    case 'rd, superior':
      return fc.integer({ min: 0, max: 0xfffff });
    case 'rd, rs1, rs2':
    case 'rd, rs1':
      return fc.constant(0);
  }
}

const modoDe = (operacion: Operacion): fc.Arbitrary<number> => {
  const redondeo = redondeoDe(operacion);
  if (redondeo === 'no') return fc.constant(0);
  return fc.constantFrom(...(redondeo === 'todos' ? [0, 1, 2, 3, 4, 7] : [0, 7]));
};

const instruccion: fc.Arbitrary<Instruccion> = fc.constantFrom(...OPERACIONES).chain((operacion) => {
  const [bancoRd, banco1, banco2] = bancosDe(operacion);
  return fc.record({
    operacion: fc.constant(operacion),
    rd: bancoRd === null ? fc.constant(0) : registro,
    rs1: banco1 === null ? fc.constant(0) : registro,
    rs2: banco2 === null ? fc.constant(0) : registro,
    inmediato: inmediatoDe(operacion),
    redondeo: modoDe(operacion),
  });
});

test.prop([instruccion], { numRuns: casos(2000) })(
  'escribir una instrucción y volver a ensamblarla da la misma',
  (dada) => {
    const ensamblado = ensamblar(textoDe(dada));
    expect(ensamblado.correcto && ensamblado.programa.instrucciones[0]?.instruccion).toEqual(dada);
    expect(ensamblado.correcto && ensamblado.programa.instrucciones[0]?.palabra).toBe(codificar(dada));
  },
);

test.prop([instruccion])('cada palabra lleva el código de operación en sus siete bits de abajo', (dada) => {
  const palabra = codificar(dada);
  expect(palabra).toBeGreaterThanOrEqual(0);
  expect(palabra).toBeLessThan(2 ** 32);
  expect(palabra & 0b11).toBe(0b11);
});

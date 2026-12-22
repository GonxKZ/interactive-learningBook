import { fc, test } from '@fast-check/vitest';
import { describe, expect } from 'vitest';
import { ETAPAS, dibujar } from './diagrama.ts';
import type { Fila } from './diagrama.ts';
import {
  REGISTROS,
  calculaLoMismo,
  escribirInstruccion,
  leerInstruccion,
  registrosQueLee,
} from './programa.ts';
import type { Instruccion } from './programa.ts';

const registro = fc.constantFrom(...REGISTROS);
const pequeno = fc.integer({ min: -3, max: 3 }).map((veces) => veces * 4);
const instruccion: fc.Arbitrary<Instruccion> = fc.oneof(
  fc.record({
    operacion: fc.constantFrom('add', 'sub', 'xor'),
    rd: registro,
    rs1: registro,
    rs2: registro,
    inmediato: fc.constant(0),
  }),
  fc.record({
    operacion: fc.constantFrom('addi', 'lw'),
    rd: registro,
    rs1: registro,
    rs2: fc.constant(null),
    inmediato: pequeno,
  }),
  fc.record({
    operacion: fc.constant('sw'),
    rd: fc.constant(null),
    rs1: registro,
    rs2: registro,
    inmediato: pequeno,
  }),
);
const programa = fc.array(instruccion, { minLength: 1, maxLength: 10 });

const seguidos = (filas: readonly Fila[], cumplen: (antes: Fila, despues: Fila) => boolean): boolean =>
  filas.every((fila, indice) => {
    const anterior = filas[indice - 1];
    return anterior === undefined || cumplen(anterior, fila);
  });

describe('cualquier programa', () => {
  test.prop([instruccion])('se escribe y se vuelve a leer igual', (una) => {
    expect(leerInstruccion(escribirInstruccion(una))).toEqual(una);
  });

  test.prop([programa, fc.boolean()])(
    'ocupa cada etapa con una sola instrucción a la vez',
    (lineas, atajos) => {
      const { filas } = dibujar(lineas, atajos);
      expect(
        seguidos(filas, (antes, despues) =>
          ETAPAS.every((etapa) => antes.tramos[etapa][1] < despues.tramos[etapa][0]),
        ),
      ).toBe(true);
    },
  );

  test.prop([programa, fc.boolean()])('pasa de una etapa a la siguiente sin huecos', (lineas, atajos) => {
    for (const { tramos } of dibujar(lineas, atajos).filas) {
      expect(tramos.ID[0]).toBe(tramos.IF[1] + 1);
      expect(tramos.EX[0]).toBe(tramos.ID[1] + 1);
      expect(tramos.MEM[0]).toBe(tramos.EX[1] + 1);
      expect(tramos.WB[0]).toBe(tramos.MEM[1] + 1);
    }
  });

  test.prop([programa, fc.boolean()])('pierde justo los ciclos que alguien espera', (lineas, atajos) => {
    const { filas, burbujas, ciclos } = dibujar(lineas, atajos);
    expect(burbujas).toBe(filas.reduce((suma, { espera }) => suma + (espera?.ciclos ?? 0), 0));
    expect(ciclos).toBe(lineas.length + 4 + burbujas);
  });

  test.prop([programa])('nunca tarda más por tener atajos', (lineas) => {
    expect(dibujar(lineas, true).ciclos).toBeLessThanOrEqual(dibujar(lineas, false).ciclos);
  });

  test.prop([programa])('sin atajos, nadie los usa', (lineas) => {
    const usos = dibujar(lineas, false).filas.flatMap(({ usa }) => usa);
    expect(usos.every(({ atajo }) => atajo === null)).toBe(true);
  });
});

const seEstorban = (una: Instruccion, otra: Instruccion): boolean =>
  (una.rd !== null && una.rd !== 'zero' && (registrosQueLee(otra).includes(una.rd) || otra.rd === una.rd)) ||
  (otra.rd !== null && registrosQueLee(una).includes(otra.rd)) ||
  // Con letras no se sabe si dos direcciones con bases distintas son la misma: no se cambian de orden.
  (una.operacion === 'sw' && (otra.operacion === 'sw' || otra.operacion === 'lw')) ||
  (una.operacion === 'lw' && otra.operacion === 'sw');

describe('cambiar de orden dos vecinas', () => {
  test.prop([programa, instruccion, instruccion, programa])(
    'no cambia el resultado si ninguna toca lo que usa la otra',
    (antes, una, otra, despues) => {
      fc.pre(!seEstorban(una, otra));
      const original = [...antes, una, otra, ...despues];
      const cambiado = [...antes, otra, una, ...despues];
      expect(calculaLoMismo(original, cambiado, REGISTROS)).toBe(true);
    },
  );
});

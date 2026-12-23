import { describe, expect, it } from 'vitest';
import { bitDe } from '../../circuitos/conduccion.ts';
import { redDe } from '../ins-mesa-de-puertas/circuito.ts';
import { calcular, NAND_DE_UNA_CIFRA } from './alu.ts';
import type { Bit, Operacion } from './alu.ts';
import { circuitoDe, examinarDentro } from './circuito.ts';

const BITS: readonly Bit[] = [0, 1];
const OPERACIONES: readonly Operacion[] = ['suma', 'y', 'pasa'];
/** Las cifras que ve la segunda columna al sumar dos números de dos cifras: así salen las ocho combinaciones. */
const cifrasPosibles = (operacion: Operacion) =>
  BITS.flatMap((a) =>
    BITS.flatMap((b) =>
      BITS.flatMap((llega) => {
        const cifra = calcular(operacion, a * 2 + llega, b * 2 + llega).cifras[1];
        return cifra === undefined ? [] : [cifra];
      }),
    ),
  );

describe.each(OPERACIONES)('con el multiplexor en %s', (operacion) => {
  const cifras = cifrasPosibles(operacion);

  it('se prueban las ocho combinaciones de entradas', () => {
    expect(new Set(cifras.map(({ entran }) => JSON.stringify(entran))).size).toBe(8);
  });

  it('el circuito de puertas saca lo mismo que la cuenta, puerta a puerta', () => {
    for (const { entran, puertas, sale, acarreo } of cifras) {
      const estado = circuitoDe(entran, operacion);
      const { nodoDe } = redDe(estado);
      const leer = (terminal: string) => bitDe(estado.lecturas[nodoDe[terminal] ?? '']);
      expect(leer('sale')).toBe(sale);
      expect(leer('lleva')).toBe(acarreo);
      for (const { id } of NAND_DE_UNA_CIFRA) expect(leer(`${id}/s`), id).toBe(puertas[id]);
    }
  });
});

describe('examinarDentro', () => {
  const circuito = circuitoDe({ a: 1, b: 1, llega: 0 }, 'suma');

  it('da la ficha de un transistor con la ruta entera', () => {
    expect(examinarDentro(circuito, 'alu/cifra-0', 'n1/p1')).toMatchObject({
      id: 'alu/cifra-0/n1/p1',
      padre: 'alu/cifra-0/n1',
    });
  });

  it('lo que está suelto en la cifra cuelga de ella', () => {
    expect(examinarDentro(circuito, 'alu/cifra-0', 'elige')?.padre).toBe('alu/cifra-0');
  });

  it('no se inventa piezas', () => {
    expect(examinarDentro(circuito, 'alu/cifra-0', 'n8')).toBeNull();
  });
});

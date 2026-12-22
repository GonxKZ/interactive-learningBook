import { conSigno, de, juntar, trozo } from './bits.ts';

/** Leer una instrucción de RISC-V. RV64IMAC: enteros, multiplicación, atómicas y comprimidas. */

/** Una instrucción ya leída: qué hace y con qué, venga de cuatro bytes o de dos. */
export interface Leido {
  readonly op: string;
  readonly rd: number;
  readonly rs1: number;
  readonly rs2: number;
  readonly inmediato: number;
}

const CON_REGISTRO: Readonly<Record<string, readonly string[]>> = {
  '51-0': 'add sll slt sltu xor srl or and'.split(' '),
  '51-1': 'mul mulh mulhsu mulhu div divu rem remu'.split(' '),
  '51-32': ['sub', '', '', '', '', 'sra', '', ''],
  '59-0': ['addw', 'sllw', '', '', '', 'srlw', '', ''],
  '59-1': ['mulw', '', '', '', 'divw', 'divuw', 'remw', 'remuw'],
  '59-32': ['subw', '', '', '', '', 'sraw', '', ''],
};
const CON_INMEDIATO = 'addi slli slti sltiu xori srli ori andi'.split(' ');
export const CARGAS = 'lb lh lw ld lbu lhu lwu'.split(' ');
export const ESCRITURAS = 'sb sh sw sd'.split(' ');
const SALTOS = ['beq', 'bne', '', '', 'blt', 'bge', 'bltu', 'bgeu'];
const ATOMICAS: Readonly<Record<number, string>> = {
  0: 'amoadd',
  1: 'amoswap',
  2: 'lr',
  3: 'sc',
  4: 'amoxor',
  8: 'amoor',
  12: 'amoand',
  16: 'amomin',
  20: 'amomax',
  24: 'amominu',
  28: 'amomaxu',
};

const nada = { rd: 0, rs1: 0, rs2: 0, inmediato: 0 };

function desplazamientoFijo(palabra: number, funct3: number, enDoble: boolean): string {
  const arriba = trozo(palabra, 31, enDoble ? 26 : 25) * (enDoble ? 2 : 1);
  if (funct3 === 1 && arriba === 0) return 'slli';
  if (funct3 === 5 && arriba === 0) return 'srli';
  if (funct3 === 5 && arriba === 32) return 'srai';
  return '';
}

/** Las de cuatro bytes. */
export function leerLarga(palabra: number): Leido | null {
  const codigo = trozo(palabra, 6, 0);
  const rd = trozo(palabra, 11, 7);
  const funct3 = trozo(palabra, 14, 12);
  const rs1 = trozo(palabra, 19, 15);
  const rs2 = trozo(palabra, 24, 20);
  const funct7 = trozo(palabra, 31, 25);
  const deI = conSigno(trozo(palabra, 31, 20), 12);
  const hallada = (op: string, resto: Partial<Leido>): Leido | null =>
    op === '' ? null : { op, ...nada, ...resto };

  switch (codigo) {
    case 0x33:
    case 0x3b:
      return hallada(de(CON_REGISTRO[`${codigo}-${funct7}`] ?? [], funct3), { rd, rs1, rs2 });
    case 0x13:
      if (funct3 === 1 || funct3 === 5) {
        return hallada(desplazamientoFijo(palabra, funct3, true), {
          rd,
          rs1,
          inmediato: trozo(palabra, 25, 20),
        });
      }
      return hallada(de(CON_INMEDIATO, funct3), { rd, rs1, inmediato: deI });
    case 0x1b:
      if (funct3 === 0) return { op: 'addiw', ...nada, rd, rs1, inmediato: deI };
      return hallada(desplazamientoFijo(palabra, funct3, false).replace(/(?<=.)$/u, 'w'), {
        rd,
        rs1,
        inmediato: rs2,
      });
    case 0x03:
      return hallada(de(CARGAS, funct3), { rd, rs1, inmediato: deI });
    case 0x23:
      return hallada(de(ESCRITURAS, funct3), {
        rs1,
        rs2,
        inmediato: conSigno(
          juntar(palabra, [
            [31, 25, 5],
            [11, 7, 0],
          ]),
          12,
        ),
      });
    case 0x63:
      return hallada(de(SALTOS, funct3), {
        rs1,
        rs2,
        inmediato: conSigno(
          juntar(palabra, [
            [31, 31, 12],
            [7, 7, 11],
            [30, 25, 5],
            [11, 8, 1],
          ]),
          13,
        ),
      });
    case 0x6f:
      return {
        op: 'jal',
        ...nada,
        rd,
        inmediato: conSigno(
          juntar(palabra, [
            [31, 31, 20],
            [19, 12, 12],
            [20, 20, 11],
            [30, 21, 1],
          ]),
          21,
        ),
      };
    case 0x67:
      return hallada(funct3 === 0 ? 'jalr' : '', { rd, rs1, inmediato: deI });
    case 0x37:
      return { op: 'lui', ...nada, rd, inmediato: trozo(palabra, 31, 12) };
    case 0x17:
      return { op: 'auipc', ...nada, rd, inmediato: trozo(palabra, 31, 12) };
    case 0x73:
      if (palabra === 0x73) return { op: 'ecall', ...nada };
      return palabra === 0x100073 ? { op: 'ebreak', ...nada } : null;
    case 0x0f:
      if (palabra === 0x0ff0000f) return { op: 'fence', ...nada };
      if (palabra === 0x0330000f) return { op: 'fence rw, rw', ...nada };
      return palabra === 0x100f ? { op: 'fence.i', ...nada } : null;
    case 0x2f: {
      const nombre = ATOMICAS[trozo(palabra, 31, 27)];
      if (nombre === undefined || (funct3 !== 2 && funct3 !== 3) || (nombre === 'lr' && rs2 !== 0))
        return null;
      const orden = de(['', '.rl', '.aq', '.aqrl'], trozo(palabra, 26, 25));
      return { op: `${nombre}.${funct3 === 2 ? 'w' : 'd'}${orden}`, ...nada, rd, rs1, rs2 };
    }
    default:
      return null;
  }
}

/**
 * Las que no cambian nada, porque escriben en `zero` o desplazan cero bits. El manual las reserva para
 * dar pistas al procesador, y ni siquiera tienen un nombre corriente.
 */
function esPista(palabra: number, familia: number, rd: number, pequeno: number): boolean {
  if (familia === 8) return (rd === 0) !== (pequeno === 0);
  if (familia === 12) return trozo(palabra, 11, 10) < 2 && pequeno === 0;
  if (familia === 16) return rd === 0 || pequeno === 0;
  if (familia === 20) return rd === 0 && trozo(palabra, 6, 2) !== 0;
  return rd === 0 && (familia === 10 || familia === 11);
}

/** Las de dos bytes. Cada una es la forma corta de una de cuatro. */
export function leerCorta(palabra: number): Leido | null {
  const funct3 = trozo(palabra, 15, 13);
  const rd = trozo(palabra, 11, 7);
  const rs2 = trozo(palabra, 6, 2);
  const corto1 = trozo(palabra, 9, 7) + 8;
  const corto2 = trozo(palabra, 4, 2) + 8;
  const pequeno = juntar(palabra, [
    [12, 12, 5],
    [6, 2, 0],
  ]);
  const conSuSigno = conSigno(pequeno, 6);
  const deW = juntar(palabra, [
    [5, 5, 6],
    [12, 10, 3],
    [6, 6, 2],
  ]);
  const deD = juntar(palabra, [
    [6, 5, 6],
    [12, 10, 3],
  ]);
  const familia = trozo(palabra, 1, 0) * 8 + funct3;
  const cual = trozo(palabra, 11, 10);
  if (esPista(palabra, familia, rd, pequeno)) return null;

  switch (familia) {
    case 0: {
      const inmediato = juntar(palabra, [
        [10, 7, 6],
        [12, 11, 4],
        [5, 5, 3],
        [6, 6, 2],
      ]);
      return inmediato === 0 ? null : { op: 'addi', ...nada, rd: corto2, rs1: 2, inmediato };
    }
    case 2:
      return { op: 'lw', ...nada, rd: corto2, rs1: corto1, inmediato: deW };
    case 3:
      return { op: 'ld', ...nada, rd: corto2, rs1: corto1, inmediato: deD };
    case 6:
      return { op: 'sw', ...nada, rs1: corto1, rs2: corto2, inmediato: deW };
    case 7:
      return { op: 'sd', ...nada, rs1: corto1, rs2: corto2, inmediato: deD };
    case 8:
      return { op: 'addi', ...nada, rd, rs1: rd, inmediato: conSuSigno };
    case 9:
      return rd === 0 ? null : { op: 'addiw', ...nada, rd, rs1: rd, inmediato: conSuSigno };
    case 10:
      return { op: 'addi', ...nada, rd, inmediato: conSuSigno };
    case 11: {
      if (rd === 2) {
        const inmediato = conSigno(
          juntar(palabra, [
            [12, 12, 9],
            [4, 3, 7],
            [5, 5, 6],
            [2, 2, 5],
            [6, 6, 4],
          ]),
          10,
        );
        return inmediato === 0 ? null : { op: 'addi', ...nada, rd, rs1: 2, inmediato };
      }
      return pequeno === 0
        ? null
        : { op: 'lui', ...nada, rd, inmediato: conSuSigno < 0 ? conSuSigno + 2 ** 20 : conSuSigno };
    }
    case 12: {
      if (cual === 2) return { op: 'andi', ...nada, rd: corto1, rs1: corto1, inmediato: conSuSigno };
      if (cual < 2)
        return { op: cual === 0 ? 'srli' : 'srai', ...nada, rd: corto1, rs1: corto1, inmediato: pequeno };
      const op = de(
        ['sub', 'xor', 'or', 'and', 'subw', 'addw', '', ''],
        trozo(palabra, 12, 12) * 4 + trozo(palabra, 6, 5),
      );
      return op === '' ? null : { op, rd: corto1, rs1: corto1, rs2: corto2, inmediato: 0 };
    }
    case 13:
      return {
        op: 'jal',
        ...nada,
        inmediato: conSigno(
          juntar(palabra, [
            [12, 12, 11],
            [8, 8, 10],
            [10, 9, 8],
            [6, 6, 7],
            [7, 7, 6],
            [2, 2, 5],
            [11, 11, 4],
            [5, 3, 1],
          ]),
          12,
        ),
      };
    case 14:
    case 15:
      return {
        op: funct3 === 6 ? 'beq' : 'bne',
        ...nada,
        rs1: corto1,
        inmediato: conSigno(
          juntar(palabra, [
            [12, 12, 8],
            [6, 5, 6],
            [2, 2, 5],
            [11, 10, 3],
            [4, 3, 1],
          ]),
          9,
        ),
      };
    case 16:
      return { op: 'slli', ...nada, rd, rs1: rd, inmediato: pequeno };
    case 18:
      return rd === 0
        ? null
        : {
            op: 'lw',
            ...nada,
            rd,
            rs1: 2,
            inmediato: juntar(palabra, [
              [3, 2, 6],
              [12, 12, 5],
              [6, 4, 2],
            ]),
          };
    case 19:
      return rd === 0
        ? null
        : {
            op: 'ld',
            ...nada,
            rd,
            rs1: 2,
            inmediato: juntar(palabra, [
              [4, 2, 6],
              [12, 12, 5],
              [6, 5, 3],
            ]),
          };
    case 20: {
      const enlaza = trozo(palabra, 12, 12);
      if (rs2 !== 0) {
        return enlaza === 0
          ? { op: 'addi', ...nada, rd, rs1: rs2 }
          : { op: 'add', rd, rs1: rd, rs2, inmediato: 0 };
      }
      if (rd === 0) return enlaza === 0 ? null : { op: 'ebreak', ...nada };
      return { op: 'jalr', ...nada, rd: enlaza, rs1: rd };
    }
    case 22:
      return {
        op: 'sw',
        ...nada,
        rs1: 2,
        rs2,
        inmediato: juntar(palabra, [
          [8, 7, 6],
          [12, 9, 2],
        ]),
      };
    case 23:
      return {
        op: 'sd',
        ...nada,
        rs1: 2,
        rs2,
        inmediato: juntar(palabra, [
          [9, 7, 6],
          [12, 10, 3],
        ]),
      };
    default:
      return null;
  }
}

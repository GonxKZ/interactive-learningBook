import { campo, trozo } from './bits.ts';
import { enFrase } from './frases.ts';
import { registro } from './riscv-escribir.ts';
import type { Leido } from './riscv-leer.ts';
import type { Campo } from './tipos.ts';

/** Qué bits de una instrucción de RISC-V son de cada cosa. */

const DESTINO = 'Registro de destino';
const PRIMERO = 'Primer registro que lee';
const SEGUNDO = 'Segundo registro que lee';
const INMEDIATO = 'Inmediato';

export function camposLargos(
  bytes: readonly number[],
  palabra: number,
  { op, inmediato }: Leido,
): readonly Campo[] {
  const codigo = trozo(palabra, 6, 0);
  const uno = campo.bind(null, bytes);
  const opcode = uno(
    'opcode',
    'Código de operación',
    [[6, 0]],
    'La familia de la instrucción. Los dos últimos bits, 11, dicen que mide cuatro bytes.',
  );
  const rd = uno(
    'rd',
    DESTINO,
    [[11, 7]],
    `El ${trozo(palabra, 11, 7)} es ${registro(trozo(palabra, 11, 7))}.`,
  );
  const rs1 = uno(
    'rs1',
    PRIMERO,
    [[19, 15]],
    `El ${trozo(palabra, 19, 15)} es ${registro(trozo(palabra, 19, 15))}.`,
  );
  const rs2 = uno(
    'rs2',
    SEGUNDO,
    [[24, 20]],
    `El ${trozo(palabra, 24, 20)} es ${registro(trozo(palabra, 24, 20))}.`,
  );
  const funct3 = uno('funct3', 'Más código de operación', [[14, 12]], `Dentro de la familia, elige ${op}.`);
  const funct7 = uno(
    'funct7',
    'Más código de operación',
    [[31, 25]],
    'Distingue operaciones que comparten los otros códigos, como la suma y la resta.',
  );
  const vale = `Vale ${enFrase(inmediato)}.`;
  switch (codigo) {
    case 0x33:
    case 0x3b:
      return [funct7, rs2, rs1, funct3, rd, opcode];
    case 0x2f:
      return [
        uno('funct5', 'Más código de operación', [[31, 27]], 'Qué operación atómica es.'),
        uno(
          'orden',
          'Orden de memoria',
          [[26, 25]],
          'Los bits aq y rl: qué accesos de antes y de después no pueden cambiar de lado.',
        ),
        rs2,
        rs1,
        uno('tamano', 'Tamaño', [[14, 12]], `Toca ${trozo(palabra, 14, 12) === 2 ? 4 : 8} bytes.`),
        rd,
        opcode,
      ];
    case 0x23:
      return [
        uno(
          'inmediato',
          INMEDIATO,
          [
            [31, 25],
            [11, 7],
          ],
          vale,
        ),
        rs2,
        rs1,
        funct3,
        opcode,
      ];
    case 0x63:
      return [
        uno(
          'inmediato',
          INMEDIATO,
          [
            [31, 31],
            [7, 7],
            [30, 25],
            [11, 8],
          ],
          `${vale} Es la distancia del salto en bytes, y el bit 0 no se guarda porque siempre es 0.`,
        ),
        rs2,
        rs1,
        funct3,
        opcode,
      ];
    case 0x6f:
      return [
        uno(
          'inmediato',
          INMEDIATO,
          [
            [31, 31],
            [19, 12],
            [20, 20],
            [30, 21],
          ],
          `${vale} Es la distancia del salto en bytes, y el bit 0 no se guarda porque siempre es 0.`,
        ),
        rd,
        opcode,
      ];
    case 0x37:
    case 0x17:
      return [uno('inmediato', INMEDIATO, [[31, 12]], vale), rd, opcode];
    case 0x13:
    case 0x1b:
      if (/^s[lr][la]i/u.test(op)) {
        const bajo = codigo === 0x13 ? 26 : 25;
        return [
          uno(
            'funct7',
            'Más código de operación',
            [[31, bajo]],
            'Distingue el desplazamiento con signo del que rellena con ceros.',
          ),
          uno('inmediato', 'Cuántos bits', [[bajo - 1, 20]], vale),
          rs1,
          funct3,
          rd,
          opcode,
        ];
      }
      break;
    default:
  }
  return [
    uno(
      'inmediato',
      INMEDIATO,
      [[31, 20]],
      codigo === 0x73 || codigo === 0x0f ? 'Completa el código de operación.' : vale,
    ),
    rs1,
    funct3,
    rd,
    opcode,
  ];
}

/** En las comprimidas, qué bits son de cada cosa depende del formato. */
export function camposCortos(
  bytes: readonly number[],
  palabra: number,
  { op, inmediato }: Leido,
): readonly Campo[] {
  const uno = campo.bind(null, bytes);
  const op2 = uno(
    'opcode',
    'Código de operación',
    [[1, 0]],
    'No es 11, así que la instrucción mide dos bytes.',
  );
  const funct3 = uno(
    'funct3',
    'Más código de operación',
    [[15, 13]],
    `Con los dos bits del final, elige ${op}.`,
  );
  const vale = `Vale ${enFrase(inmediato)}.`;
  const entero = (id: string, nombre: string, alto: number, bajo: number): Campo =>
    uno(
      id,
      nombre,
      [[alto, bajo]],
      `El ${trozo(palabra, alto, bajo)} es ${registro(trozo(palabra, alto, bajo))}.`,
    );
  const corto = (id: string, nombre: string, alto: number, bajo: number): Campo =>
    uno(
      id,
      nombre,
      [[alto, bajo]],
      `Con tres bits solo se llega a ocho registros, de s0 a a5. El ${trozo(palabra, alto, bajo)} es ${registro(trozo(palabra, alto, bajo) + 8)}.`,
    );
  const caso = trozo(palabra, 1, 0) * 8 + trozo(palabra, 15, 13);
  const AMBOS = 'Registro que lee y de destino';
  switch (caso) {
    case 0:
      return [funct3, uno('inmediato', INMEDIATO, [[12, 5]], vale), corto('rd', DESTINO, 4, 2), op2];
    case 2:
    case 3:
      return [
        funct3,
        uno(
          'inmediato',
          INMEDIATO,
          [
            [12, 10],
            [6, 5],
          ],
          vale,
        ),
        corto('rs1', PRIMERO, 9, 7),
        corto('rd', DESTINO, 4, 2),
        op2,
      ];
    case 6:
    case 7:
      return [
        funct3,
        uno(
          'inmediato',
          INMEDIATO,
          [
            [12, 10],
            [6, 5],
          ],
          vale,
        ),
        corto('rs1', PRIMERO, 9, 7),
        corto('rs2', SEGUNDO, 4, 2),
        op2,
      ];
    case 12:
      if (trozo(palabra, 11, 10) === 3) {
        return [
          funct3,
          uno(
            'funct6',
            'Más código de operación',
            [
              [12, 10],
              [6, 5],
            ],
            'Elige entre las cuentas con dos registros.',
          ),
          corto('rd', AMBOS, 9, 7),
          corto('rs2', SEGUNDO, 4, 2),
          op2,
        ];
      }
      return [
        funct3,
        uno(
          'inmediato',
          INMEDIATO,
          [
            [12, 12],
            [6, 2],
          ],
          vale,
        ),
        uno('funct2', 'Más código de operación', [[11, 10]], 'Elige entre desplazar y hacer la Y lógica.'),
        corto('rd', AMBOS, 9, 7),
        op2,
      ];
    case 13:
      return [
        funct3,
        uno(
          'inmediato',
          INMEDIATO,
          [[12, 2]],
          `${vale} Es la distancia del salto en bytes, con los bits revueltos.`,
        ),
        op2,
      ];
    case 14:
    case 15:
      return [
        funct3,
        uno(
          'inmediato',
          INMEDIATO,
          [
            [12, 10],
            [6, 2],
          ],
          `${vale} Es la distancia del salto en bytes, con los bits revueltos.`,
        ),
        corto('rs1', PRIMERO, 9, 7),
        op2,
      ];
    case 20:
      return [
        funct3,
        uno(
          'funct4',
          'Más código de operación',
          [[12, 12]],
          'Distingue copiar de sumar, y saltar de llamar.',
        ),
        entero('rd', op === 'jalr' ? PRIMERO : op === 'add' ? AMBOS : DESTINO, 11, 7),
        entero('rs2', SEGUNDO, 6, 2),
        op2,
      ];
    case 22:
    case 23:
      return [funct3, uno('inmediato', INMEDIATO, [[12, 7]], vale), entero('rs2', SEGUNDO, 6, 2), op2];
    default:
      return [
        funct3,
        uno(
          'inmediato',
          INMEDIATO,
          [
            [12, 12],
            [6, 2],
          ],
          vale,
        ),
        entero('rd', caso === 10 || caso === 11 || caso > 16 ? DESTINO : AMBOS, 11, 7),
        op2,
      ];
  }
}

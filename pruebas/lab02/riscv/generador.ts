/**
 * Programas de RISC-V al azar, con semilla, para contrastar el intérprete del laboratorio 2.
 *
 * Cada programa mezcla todas las instrucciones del subconjunto y sus pseudoinstrucciones con
 * bifurcaciones hacia delante, bucles con contador, llamadas a funciones, saltos indirectos, valores de
 * coma flotante especiales (NaN, infinitos, subnormales, ceros con signo) y, de vez en cuando, un fallo
 * al final: un acceso desalineado o fuera de la memoria, o un salto adonde no hay código. Siempre
 * termina, porque los bucles tienen contador y los saltos solo van hacia delante.
 */
import { crearAzar, tirarEntero } from '#dominio/azar/azar.ts';
import type { Azar } from '#dominio/azar/azar.ts';

export interface Caso {
  readonly fuente: string;
  /** Las primeras palabras de la memoria de datos, que empieza en 0x2000. */
  readonly datos: readonly number[];
}

/** Bytes de la memoria de datos de cada caso: de 0x2000 a 0x3000, con la pila arriba. */
export const BYTES_DE_DATOS = 4096;

/** Instrucciones que se ejecutan como mucho en cada caso. */
export const LIMITE_DE_PASOS = 20_000;

class Dados {
  private azar: Azar;

  constructor(semilla: number) {
    this.azar = crearAzar(semilla);
  }

  entero(minimo: number, maximo: number): number {
    const { valor, azar } = tirarEntero(this.azar, minimo, maximo);
    this.azar = azar;
    return valor;
  }

  si(probabilidad: number): boolean {
    return this.entero(0, 9999) < probabilidad * 10_000;
  }

  de<T>(lista: readonly [T, ...T[]]): T {
    return lista[this.entero(0, lista.length - 1)] ?? lista[0];
  }

  palabra(): number {
    return this.entero(0, 0xffff) * 0x10000 + this.entero(0, 0xffff);
  }
}

const DESTINOS = [
  't0',
  't1',
  't2',
  's0',
  's1',
  'a0',
  'a1',
  'a2',
  'a3',
  'a4',
  'a5',
  'a6',
  'a7',
  's2',
  's3',
  's4',
  's5',
  's6',
  's7',
  's8',
  's9',
  't3',
  't4',
  't5',
  't6',
] as const;
const FUENTES = [...DESTINOS, 'zero', 'sp', 's10'] as const;
const FLOTANTES = [
  'ft0',
  'ft1',
  'ft2',
  'ft3',
  'ft4',
  'ft5',
  'ft6',
  'ft7',
  'fs0',
  'fs1',
  'fa0',
  'fa1',
  'fa2',
  'fa3',
  'fa4',
  'fa5',
  'fa6',
  'fa7',
  'fs2',
  'fs3',
  'fs4',
  'fs5',
  'fs6',
  'fs7',
  'fs8',
  'fs9',
  'fs10',
  'fs11',
  'ft8',
  'ft9',
  'ft10',
  'ft11',
  'f0',
  'f31',
] as const;

/** Bits de coma flotante que conviene probar: ceros, infinitos, NaN, subnormales y bordes. */
const ESPECIALES = [
  0x00000000, 0x80000000, 0x7f800000, 0xff800000, 0x7fc00000, 0x7f800001, 0xffc00001, 0x00000001, 0x807fffff,
  0x00800000, 0x7f7fffff, 0x3f800000, 0x40490fdb, 0x4b800000, 0x4f000000, 0xcf000000, 0x4f800000, 0x3f000000,
  0x3fc00000, 0x40200000, 0xbfc00000, 0x4effffff, 0xcf000001, 0x3eaaaaab,
] as const;

const ENTEROS_ESPECIALES = [
  0, 1, -1, 2047, -2048, 2048, 4095, 4096, 0x7fffffff, -0x80000000, 0x80000000, 0xfffff800, 0x12345678,
  0x2000, 0xffffffff, 31, 32, 33,
] as const;

const R_ENTERAS = [
  'add',
  'sub',
  'sll',
  'slt',
  'sltu',
  'xor',
  'srl',
  'sra',
  'or',
  'and',
  'mul',
  'mulh',
  'mulhsu',
  'mulhu',
  'div',
  'divu',
  'rem',
  'remu',
] as const;
const I_ENTERAS = ['addi', 'slti', 'sltiu', 'xori', 'ori', 'andi'] as const;
const DESPLAZAMIENTOS = ['slli', 'srli', 'srai'] as const;
const PSEUDO_ENTERAS = ['mv', 'not', 'neg', 'seqz', 'snez', 'sltz', 'sgtz'] as const;
const R_FLOTANTES = [
  'fadd.s',
  'fsub.s',
  'fmul.s',
  'fdiv.s',
  'fsgnj.s',
  'fsgnjn.s',
  'fsgnjx.s',
  'fmin.s',
  'fmax.s',
] as const;
const COMPARACIONES = ['feq.s', 'flt.s', 'fle.s'] as const;
const PSEUDO_FLOTANTES = ['fmv.s', 'fabs.s', 'fneg.s'] as const;
const MODOS = ['rne', 'rtz', 'rdn', 'rup', 'rmm', 'dyn'] as const;
const BIFURCACIONES = ['beq', 'bne', 'blt', 'bge', 'bltu', 'bgeu', 'bgt', 'ble', 'bgtu', 'bleu'] as const;
const BIFURCACIONES_CON_CERO = ['beqz', 'bnez', 'blez', 'bgez', 'bltz', 'bgtz'] as const;
const CARGAS = [
  ['lb', 1],
  ['lh', 2],
  ['lw', 4],
  ['lbu', 1],
  ['lhu', 2],
] as const;
const ALMACENAMIENTOS = [
  ['sb', 1],
  ['sh', 2],
  ['sw', 4],
] as const;

const numero = (dados: Dados, valor: number): string => {
  if (valor < 0 || !dados.si(0.4)) return String(valor);
  return `0x${valor.toString(16)}`;
};

/** Un desplazamiento alineado a `ancho` desde `s10`, que está al principio de los datos, o desde `sp`. */
function acceso(dados: Dados, ancho: number): string {
  if (dados.si(0.5)) return `${String(dados.entero(0, Math.floor(2044 / ancho)) * ancho)}(s10)`;
  return `${String(-dados.entero(1, Math.floor(2048 / ancho)) * ancho)}(sp)`;
}

/** Una instrucción o pseudoinstrucción que no cambia el flujo del programa. */
function sencilla(dados: Dados): string[] {
  const rd = dados.de(DESTINOS);
  const fuente = (): string => dados.de(FUENTES);
  const flotante = (): string => dados.de(FLOTANTES);
  switch (dados.entero(0, 15)) {
    case 0:
    case 1:
      return [`${dados.de(R_ENTERAS)} ${rd}, ${fuente()}, ${fuente()}`];
    case 2:
      return [`${dados.de(I_ENTERAS)} ${rd}, ${fuente()}, ${numero(dados, dados.entero(-2048, 2047))}`];
    case 3:
      return [`${dados.de(DESPLAZAMIENTOS)} ${rd}, ${fuente()}, ${String(dados.entero(0, 31))}`];
    case 4:
      return [`${dados.de(['lui', 'auipc'])} ${rd}, ${numero(dados, dados.entero(0, 0xfffff))}`];
    case 5: {
      const valor = dados.si(0.3)
        ? dados.de(ENTEROS_ESPECIALES)
        : dados.palabra() - (dados.si(0.5) ? 2 ** 31 : 0);
      return [`li ${rd}, ${numero(dados, valor)}`];
    }
    case 6:
      return [`${dados.de(PSEUDO_ENTERAS)} ${rd}, ${fuente()}`];
    case 7: {
      const [operacion, ancho] = dados.de<(typeof CARGAS)[number]>(CARGAS);
      return [`${operacion} ${rd}, ${acceso(dados, ancho)}`];
    }
    case 8: {
      const [operacion, ancho] = dados.de<(typeof ALMACENAMIENTOS)[number]>(ALMACENAMIENTOS);
      return [`${operacion} ${fuente()}, ${acceso(dados, ancho)}`];
    }
    case 9:
      return dados.si(0.5)
        ? [`flw ${flotante()}, ${acceso(dados, 4)}`]
        : [`fsw ${flotante()}, ${acceso(dados, 4)}`];
    case 10:
      return [`${dados.de(R_FLOTANTES)} ${flotante()}, ${flotante()}, ${flotante()}`];
    case 11:
      return dados.si(0.5)
        ? [`fsqrt.s ${flotante()}, ${flotante()}`]
        : [`${dados.de(PSEUDO_FLOTANTES)} ${flotante()}, ${flotante()}`];
    case 12:
      return [`${dados.de(COMPARACIONES)} ${rd}, ${flotante()}, ${flotante()}`];
    case 13: {
      const operacion = dados.de(['fcvt.w.s', 'fcvt.wu.s', 'fmv.x.w', 'fclass.s']);
      const modo = operacion.startsWith('fcvt') && dados.si(0.7) ? `, ${dados.de(MODOS)}` : '';
      return [`${operacion} ${rd}, ${flotante()}${modo}`];
    }
    case 14: {
      const operacion = dados.de(['fcvt.s.w', 'fcvt.s.wu', 'fmv.w.x']);
      const modo = operacion.startsWith('fcvt') && dados.si(0.3) ? `, ${dados.de(['rne', 'dyn'])}` : '';
      return [`${operacion} ${flotante()}, ${fuente()}${modo}`];
    }
    default: {
      const bits = dados.si(0.7) ? dados.de(ESPECIALES) : dados.palabra();
      return [`li ${rd}, ${numero(dados, bits)}`, `fmv.w.x ${flotante()}, ${rd}`];
    }
  }
}

const varias = (dados: Dados, minimo: number, maximo: number): string[] =>
  Array.from({ length: dados.entero(minimo, maximo) }, () => sencilla(dados)).flat();

/** Un fallo para terminar el programa: lo que hace la máquina con él también se contrasta. */
function fallo(dados: Dados): string[] {
  switch (dados.entero(0, 4)) {
    case 0:
      return [`lw a0, ${String(dados.entero(0, 500) * 4 + dados.de([1, 2, 3]))}(s10)`];
    case 1:
      return [`sh a0, ${String(dados.entero(0, 500) * 2 + 1)}(s10)`];
    case 2:
      return [`${dados.de(['lw', 'sw'])} a0, ${String(dados.entero(0, 400) * 4)}(sp)`];
    case 3:
      return ['auipc t0, 0', `addi t0, t0, ${String(dados.de([2, 6, 10]))}`, 'jalr ra, 0(t0)'];
    default:
      return [`li t0, ${numero(dados, dados.de([0, 0x3000, 0x800, dados.palabra()]))}`, 'jr t0'];
  }
}

export function generarCaso(semilla: number, indice: number): Caso {
  const dados = new Dados((semilla * 1_000_003 + indice) >>> 0);
  const etiqueta = (nombre: string): string => `c${String(indice)}_${nombre}`;
  const lineas: string[] = ['li s10, 0x2000'];
  for (let vuelta = dados.entero(2, 8); vuelta > 0; vuelta -= 1) {
    const rd = dados.de(DESTINOS);
    lineas.push(`li ${rd}, ${numero(dados, dados.palabra())}`, `fmv.w.x ${dados.de(FLOTANTES)}, ${rd}`);
  }
  const funciones: string[][] = [];
  for (let fragmento = dados.entero(8, 40); fragmento > 0; fragmento -= 1) {
    const salto = etiqueta(`L${String(fragmento)}`);
    switch (dados.entero(0, 9)) {
      case 0: {
        const condicion = dados.si(0.6)
          ? `${dados.de(BIFURCACIONES)} ${dados.de(FUENTES)}, ${dados.de(FUENTES)}`
          : `${dados.de(BIFURCACIONES_CON_CERO)} ${dados.de(FUENTES)}`;
        lineas.push(`${condicion}, ${salto}`, ...varias(dados, 1, 3), `${salto}:`);
        break;
      }
      case 1:
        lineas.push(
          `li s11, ${String(dados.entero(1, 5))}`,
          `${salto}:`,
          ...varias(dados, 1, 4),
          'addi s11, s11, -1',
          `bnez s11, ${salto}`,
        );
        break;
      case 2: {
        const funcion = etiqueta(`f${String(funciones.length)}`);
        lineas.push(dados.de([`call ${funcion}`, `jal ${funcion}`, `jal ra, ${funcion}`]));
        funciones.push([
          `${funcion}:`,
          ...varias(dados, 1, 3),
          dados.de(['ret', 'jr ra', 'jalr zero, 0(ra)']),
        ]);
        break;
      }
      case 3:
        lineas.push(
          'auipc t1, 0',
          'addi t1, t1, 12',
          dados.de(['jalr ra, 0(t1)', 'jalr t1', 'jr t1', 'jalr ra, t1, 0']),
        );
        break;
      case 4:
        lineas.push(dados.de([`j ${salto}`, `jal zero, ${salto}`]), ...varias(dados, 1, 2), `${salto}:`);
        break;
      default:
        lineas.push(...varias(dados, 1, 3));
    }
  }
  if (dados.si(0.06)) lineas.push(...fallo(dados));
  if (funciones.length > 0) lineas.push(`j ${etiqueta('fin')}`, ...funciones.flat(), `${etiqueta('fin')}:`);
  const datos = Array.from(
    { length: 256 },
    () => (dados.si(0.2) ? dados.de(ESPECIALES) : dados.palabra()) | 0,
  );
  return { fuente: lineas.map((linea) => (linea.endsWith(':') ? linea : `  ${linea}`)).join('\n'), datos };
}

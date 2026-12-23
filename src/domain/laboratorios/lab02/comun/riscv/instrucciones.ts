/**
 * El subconjunto de RISC-V que corre en las mesas del laboratorio 2: RV32I sin las instrucciones de
 * sistema, la multiplicación y la división de la extensión M y la coma flotante sencilla de la F sin
 * las operaciones fusionadas.
 *
 * Cada instrucción es un dato plano con sus campos ya leídos; `codificar` la convierte en la palabra de
 * 32 bits que guarda la memoria. Los formatos, los códigos de operación y los campos `funct3` y
 * `funct7` son los de riscv-2026-isa-spec: capítulo 2 (págs. 31-38), apartado 4.5 (págs. 68-70) y
 * apartado 6.1 (págs. 131-139).
 */
import { nombreDe } from './registros.ts';
import type { Banco } from './registros.ts';

export type Operacion =
  | 'lui'
  | 'auipc'
  | 'jal'
  | 'jalr'
  | 'beq'
  | 'bne'
  | 'blt'
  | 'bge'
  | 'bltu'
  | 'bgeu'
  | 'lb'
  | 'lh'
  | 'lw'
  | 'lbu'
  | 'lhu'
  | 'sb'
  | 'sh'
  | 'sw'
  | 'addi'
  | 'slti'
  | 'sltiu'
  | 'xori'
  | 'ori'
  | 'andi'
  | 'slli'
  | 'srli'
  | 'srai'
  | 'add'
  | 'sub'
  | 'sll'
  | 'slt'
  | 'sltu'
  | 'xor'
  | 'srl'
  | 'sra'
  | 'or'
  | 'and'
  | 'mul'
  | 'mulh'
  | 'mulhsu'
  | 'mulhu'
  | 'div'
  | 'divu'
  | 'rem'
  | 'remu'
  | 'flw'
  | 'fsw'
  | 'fadd.s'
  | 'fsub.s'
  | 'fmul.s'
  | 'fdiv.s'
  | 'fsqrt.s'
  | 'fsgnj.s'
  | 'fsgnjn.s'
  | 'fsgnjx.s'
  | 'fmin.s'
  | 'fmax.s'
  | 'fcvt.w.s'
  | 'fcvt.wu.s'
  | 'fcvt.s.w'
  | 'fcvt.s.wu'
  | 'fmv.x.w'
  | 'fmv.w.x'
  | 'feq.s'
  | 'flt.s'
  | 'fle.s'
  | 'fclass.s';

/**
 * Una instrucción con sus campos. Los registros van por número; el banco lo dice la operación. El
 * inmediato ya lleva el signo extendido; en un salto es la distancia en bytes desde la instrucción, y en
 * `lui` y `auipc`, los 20 bits de arriba. `redondeo` es el modo del campo `rm` en las operaciones de
 * coma flotante que lo tienen (7 es el dinámico); en las demás vale 0.
 */
export interface Instruccion {
  readonly operacion: Operacion;
  readonly rd: number;
  readonly rs1: number;
  readonly rs2: number;
  readonly inmediato: number;
  readonly redondeo: number;
}

/** Qué hace la instrucción, a grandes rasgos: decide por qué unidad pasa y cuánto tarda. */
export type Clase =
  | 'entera'
  | 'desplazamiento'
  | 'multiplicacion'
  | 'division'
  | 'carga'
  | 'almacenamiento'
  | 'bifurcacion'
  | 'salto'
  | 'flotante-suma'
  | 'flotante-producto'
  | 'flotante-division'
  | 'flotante-sencilla';

/** Cómo se escriben los operandos en el ensamblador. */
export type Sintaxis =
  | 'rd, rs1, rs2'
  | 'rd, rs1'
  | 'rd, rs1, inmediato'
  | 'rd, inmediato(rs1)'
  | 'rs2, inmediato(rs1)'
  | 'rs1, rs2, destino'
  | 'rd, superior'
  | 'rd, destino';

/** Si el campo `funct3` es un modo de redondeo, y cuáles admite el laboratorio. */
export type Redondeo = 'no' | 'al-par' | 'todos';

type Formato = 'R' | 'I' | 'S' | 'B' | 'U' | 'J';

interface Descripcion {
  readonly formato: Formato;
  readonly sintaxis: Sintaxis;
  readonly codigo: number;
  readonly funcion3: number;
  readonly funcion7: number;
  /** El valor fijo del campo `rs2` en las operaciones de un solo registro fuente. */
  readonly fijo: number;
  readonly bancos: readonly [Banco | null, Banco | null, Banco | null];
  readonly clase: Clase;
  readonly redondeo: Redondeo;
}

const LUI = 0b0110111;
const AUIPC = 0b0010111;
const JAL = 0b1101111;
const JALR = 0b1100111;
const BRANCH = 0b1100011;
const LOAD = 0b0000011;
const STORE = 0b0100011;
const OP_IMM = 0b0010011;
const OP = 0b0110011;
const LOAD_FP = 0b0000111;
const STORE_FP = 0b0100111;
const OP_FP = 0b1010011;

const XXX = ['x', 'x', 'x'] as const;
const XX_ = ['x', 'x', null] as const;
const FFF = ['f', 'f', 'f'] as const;
const FF_ = ['f', 'f', null] as const;

const base = (
  formato: Formato,
  sintaxis: Sintaxis,
  codigo: number,
  funcion3: number,
  bancos: Descripcion['bancos'],
  clase: Clase,
): Descripcion => ({
  formato,
  sintaxis,
  codigo,
  funcion3,
  funcion7: 0,
  fijo: 0,
  bancos,
  clase,
  redondeo: 'no',
});

const entera = (funcion3: number, funcion7 = 0, clase: Clase = 'entera'): Descripcion => ({
  ...base('R', 'rd, rs1, rs2', OP, funcion3, XXX, clase),
  funcion7,
});
const conInmediato = (funcion3: number, funcion7 = 0, clase: Clase = 'entera'): Descripcion => ({
  ...base('I', 'rd, rs1, inmediato', OP_IMM, funcion3, XX_, clase),
  funcion7,
});
const extensionM = (funcion3: number, clase: Clase): Descripcion => ({
  ...base('R', 'rd, rs1, rs2', OP, funcion3, XXX, clase),
  funcion7: 1,
});
const bifurcacion = (funcion3: number): Descripcion =>
  base('B', 'rs1, rs2, destino', BRANCH, funcion3, [null, 'x', 'x'], 'bifurcacion');
const carga = (funcion3: number): Descripcion =>
  base('I', 'rd, inmediato(rs1)', LOAD, funcion3, XX_, 'carga');
const almacenamiento = (funcion3: number): Descripcion =>
  base('S', 'rs2, inmediato(rs1)', STORE, funcion3, [null, 'x', 'x'], 'almacenamiento');
const flotante = (
  funcion7: number,
  funcion3: number,
  bancos: Descripcion['bancos'],
  clase: Clase,
  redondeo: Redondeo = 'no',
  fijo = 0,
): Descripcion => ({
  ...base('R', bancos[2] === null ? 'rd, rs1' : 'rd, rs1, rs2', OP_FP, funcion3, bancos, clase),
  funcion7,
  fijo,
  redondeo,
});

const DESCRIPCIONES: Readonly<Record<Operacion, Descripcion>> = {
  lui: base('U', 'rd, superior', LUI, 0, ['x', null, null], 'entera'),
  auipc: base('U', 'rd, superior', AUIPC, 0, ['x', null, null], 'entera'),
  jal: base('J', 'rd, destino', JAL, 0, ['x', null, null], 'salto'),
  jalr: base('I', 'rd, inmediato(rs1)', JALR, 0, XX_, 'salto'),
  beq: bifurcacion(0b000),
  bne: bifurcacion(0b001),
  blt: bifurcacion(0b100),
  bge: bifurcacion(0b101),
  bltu: bifurcacion(0b110),
  bgeu: bifurcacion(0b111),
  lb: carga(0b000),
  lh: carga(0b001),
  lw: carga(0b010),
  lbu: carga(0b100),
  lhu: carga(0b101),
  sb: almacenamiento(0b000),
  sh: almacenamiento(0b001),
  sw: almacenamiento(0b010),
  addi: conInmediato(0b000),
  slti: conInmediato(0b010),
  sltiu: conInmediato(0b011),
  xori: conInmediato(0b100),
  ori: conInmediato(0b110),
  andi: conInmediato(0b111),
  slli: conInmediato(0b001, 0, 'desplazamiento'),
  srli: conInmediato(0b101, 0, 'desplazamiento'),
  srai: conInmediato(0b101, 0b0100000, 'desplazamiento'),
  add: entera(0b000),
  sub: entera(0b000, 0b0100000),
  sll: entera(0b001, 0, 'desplazamiento'),
  slt: entera(0b010),
  sltu: entera(0b011),
  xor: entera(0b100),
  srl: entera(0b101, 0, 'desplazamiento'),
  sra: entera(0b101, 0b0100000, 'desplazamiento'),
  or: entera(0b110),
  and: entera(0b111),
  mul: extensionM(0b000, 'multiplicacion'),
  mulh: extensionM(0b001, 'multiplicacion'),
  mulhsu: extensionM(0b010, 'multiplicacion'),
  mulhu: extensionM(0b011, 'multiplicacion'),
  div: extensionM(0b100, 'division'),
  divu: extensionM(0b101, 'division'),
  rem: extensionM(0b110, 'division'),
  remu: extensionM(0b111, 'division'),
  flw: base('I', 'rd, inmediato(rs1)', LOAD_FP, 0b010, ['f', 'x', null], 'carga'),
  fsw: base('S', 'rs2, inmediato(rs1)', STORE_FP, 0b010, [null, 'x', 'f'], 'almacenamiento'),
  'fadd.s': flotante(0b0000000, 0, FFF, 'flotante-suma', 'al-par'),
  'fsub.s': flotante(0b0000100, 0, FFF, 'flotante-suma', 'al-par'),
  'fmul.s': flotante(0b0001000, 0, FFF, 'flotante-producto', 'al-par'),
  'fdiv.s': flotante(0b0001100, 0, FFF, 'flotante-division', 'al-par'),
  'fsqrt.s': flotante(0b0101100, 0, FF_, 'flotante-division', 'al-par'),
  'fsgnj.s': flotante(0b0010000, 0b000, FFF, 'flotante-sencilla'),
  'fsgnjn.s': flotante(0b0010000, 0b001, FFF, 'flotante-sencilla'),
  'fsgnjx.s': flotante(0b0010000, 0b010, FFF, 'flotante-sencilla'),
  'fmin.s': flotante(0b0010100, 0b000, FFF, 'flotante-sencilla'),
  'fmax.s': flotante(0b0010100, 0b001, FFF, 'flotante-sencilla'),
  'fcvt.w.s': flotante(0b1100000, 0, ['x', 'f', null], 'flotante-sencilla', 'todos', 0),
  'fcvt.wu.s': flotante(0b1100000, 0, ['x', 'f', null], 'flotante-sencilla', 'todos', 1),
  'fcvt.s.w': flotante(0b1101000, 0, ['f', 'x', null], 'flotante-sencilla', 'al-par', 0),
  'fcvt.s.wu': flotante(0b1101000, 0, ['f', 'x', null], 'flotante-sencilla', 'al-par', 1),
  'fmv.x.w': flotante(0b1110000, 0b000, ['x', 'f', null], 'flotante-sencilla'),
  'fmv.w.x': flotante(0b1111000, 0b000, ['f', 'x', null], 'flotante-sencilla'),
  'feq.s': flotante(0b1010000, 0b010, ['x', 'f', 'f'], 'flotante-sencilla'),
  'flt.s': flotante(0b1010000, 0b001, ['x', 'f', 'f'], 'flotante-sencilla'),
  'fle.s': flotante(0b1010000, 0b000, ['x', 'f', 'f'], 'flotante-sencilla'),
  'fclass.s': flotante(0b1110000, 0b001, ['x', 'f', null], 'flotante-sencilla'),
};

/** Todas las operaciones del subconjunto, en el orden de la tabla. */
export const OPERACIONES = Object.keys(DESCRIPCIONES).filter((clave): clave is Operacion =>
  Object.hasOwn(DESCRIPCIONES, clave),
);

export const esOperacion = (texto: string): texto is Operacion => Object.hasOwn(DESCRIPCIONES, texto);

export const sintaxisDe = (operacion: Operacion): Sintaxis => DESCRIPCIONES[operacion].sintaxis;
export const claseDe = (operacion: Operacion): Clase => DESCRIPCIONES[operacion].clase;
export const redondeoDe = (operacion: Operacion): Redondeo => DESCRIPCIONES[operacion].redondeo;
/** Los bancos de `rd`, `rs1` y `rs2`; `null` si la instrucción no usa ese campo. */
export const bancosDe = (operacion: Operacion): Descripcion['bancos'] => DESCRIPCIONES[operacion].bancos;

/** Un registro concreto de un banco. */
export interface Registro {
  readonly banco: Banco;
  readonly numero: number;
}

/** Los registros que lee la instrucción, en el orden `rs1`, `rs2`. Leer `x0` no depende de nadie. */
export function fuentesDe({ operacion, rs1, rs2 }: Instruccion): readonly Registro[] {
  const [, banco1, banco2] = DESCRIPCIONES[operacion].bancos;
  const fuentes: Registro[] = [];
  for (const [banco, numero] of [
    [banco1, rs1],
    [banco2, rs2],
  ] as const) {
    if (banco !== null && !(banco === 'x' && numero === 0)) fuentes.push({ banco, numero });
  }
  return fuentes;
}

/** El registro que escribe la instrucción; `null` si no escribe ninguno o si escribe en `x0`. */
export function destinoDe({ operacion, rd }: Instruccion): Registro | null {
  const [banco] = DESCRIPCIONES[operacion].bancos;
  if (banco === null || (banco === 'x' && rd === 0)) return null;
  return { banco, numero: rd };
}

const bits = (valor: number, desde: number, cuantos: number): number =>
  (valor >> desde) & ((1 << cuantos) - 1);

/** La palabra de 32 bits, sin signo, que guarda la memoria de instrucciones. */
export function codificar(instruccion: Instruccion): number {
  const { operacion, rd, rs1, rs2, inmediato } = instruccion;
  const { formato, codigo, funcion3, funcion7, fijo, bancos, redondeo } = DESCRIPCIONES[operacion];
  const f3 = redondeo === 'no' ? funcion3 : instruccion.redondeo;
  const comunes = (f3 << 12) | codigo;
  switch (formato) {
    case 'R':
      return (
        ((funcion7 << 25) | ((bancos[2] === null ? fijo : rs2) << 20) | (rs1 << 15) | (rd << 7) | comunes) >>>
        0
      );
    case 'I':
      return ((((funcion7 << 5) | bits(inmediato, 0, 12)) << 20) | (rs1 << 15) | (rd << 7) | comunes) >>> 0;
    case 'S':
      return (
        ((bits(inmediato, 5, 7) << 25) |
          (rs2 << 20) |
          (rs1 << 15) |
          (bits(inmediato, 0, 5) << 7) |
          comunes) >>>
        0
      );
    case 'B':
      return (
        ((bits(inmediato, 12, 1) << 31) |
          (bits(inmediato, 5, 6) << 25) |
          (rs2 << 20) |
          (rs1 << 15) |
          (bits(inmediato, 1, 4) << 8) |
          (bits(inmediato, 11, 1) << 7) |
          comunes) >>>
        0
      );
    case 'U':
      return ((bits(inmediato, 0, 20) << 12) | (rd << 7) | codigo) >>> 0;
    case 'J':
      return (
        ((bits(inmediato, 20, 1) << 31) |
          (bits(inmediato, 1, 10) << 21) |
          (bits(inmediato, 11, 1) << 20) |
          (bits(inmediato, 12, 8) << 12) |
          (rd << 7) |
          codigo) >>>
        0
      );
  }
}

/** Los nombres de los modos de redondeo, por su valor en el campo `rm`. */
export const MODOS_DE_REDONDEO: Readonly<Record<string, number>> = {
  rne: 0,
  rtz: 1,
  rdn: 2,
  rup: 3,
  rmm: 4,
  dyn: 7,
};

const nombreDelModo = (modo: number): string =>
  Object.keys(MODOS_DE_REDONDEO).find((nombre) => MODOS_DE_REDONDEO[nombre] === modo) ?? String(modo);

/** La instrucción tal como se escribe en ensamblador, con los nombres del convenio de llamada. */
export function textoDe(instruccion: Instruccion): string {
  const { operacion, rd, rs1, rs2, inmediato } = instruccion;
  const { sintaxis, bancos, redondeo } = DESCRIPCIONES[operacion];
  const [bancoRd, banco1, banco2] = bancos;
  const destino = nombreDe(bancoRd ?? 'x', rd);
  const fuente1 = nombreDe(banco1 ?? 'x', rs1);
  const fuente2 = nombreDe(banco2 ?? 'x', rs2);
  const modo =
    redondeo !== 'no' && instruccion.redondeo !== 7 ? `, ${nombreDelModo(instruccion.redondeo)}` : '';
  const operandos: Record<Sintaxis, string> = {
    'rd, rs1, rs2': `${destino}, ${fuente1}, ${fuente2}${modo}`,
    'rd, rs1': `${destino}, ${fuente1}${modo}`,
    'rd, rs1, inmediato': `${destino}, ${fuente1}, ${String(inmediato)}`,
    'rd, inmediato(rs1)': `${destino}, ${String(inmediato)}(${fuente1})`,
    'rs2, inmediato(rs1)': `${fuente2}, ${String(inmediato)}(${fuente1})`,
    'rs1, rs2, destino': `${fuente1}, ${fuente2}, ${String(inmediato)}`,
    'rd, superior': `${destino}, 0x${inmediato.toString(16)}`,
    'rd, destino': `${destino}, ${String(inmediato)}`,
  };
  return `${operacion} ${operandos[sintaxis]}`;
}

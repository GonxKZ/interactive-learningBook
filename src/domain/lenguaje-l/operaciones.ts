/**
 * Las operaciones de L sobre valores ya calculados. Todas las implementaciones de TypeScript usan estas, y las
 * demás se comparan con ellas.
 */
import type { OperadorBinario, OperadorUnario } from './ast.ts';
import { Fallo } from './fallos.ts';
import { bytesDeTexto } from './posicion.ts';
import { esPrimitivo, type NativaElegida, type TipoDeL } from './tipos.ts';
import {
  MAYOR_ENT,
  MENOR_ENT,
  escribirNum,
  type Valor,
  type ValorClausura,
  type ValorEstructura,
  type ValorNativo,
} from './valores.ts';

// Un valor con el tipo que el comprobador ya ha garantizado

const imposible = (esperado: string): never => {
  throw new TypeError(`El comprobador de tipos dejó pasar un valor que no es ${esperado}.`);
};
const ent = (valor: Valor | undefined): bigint => (typeof valor === 'bigint' ? valor : imposible('Ent'));
const num = (valor: Valor | undefined): number => (typeof valor === 'number' ? valor : imposible('Num'));
const texto = (valor: Valor | undefined): string => (typeof valor === 'string' ? valor : imposible('Texto'));
export const comoBool = (valor: Valor | undefined): boolean =>
  typeof valor === 'boolean' ? valor : imposible('Bool');
export const comoEnt = ent;
export const comoNum = num;
export const comoEstructura = (valor: Valor | undefined): ValorEstructura =>
  typeof valor === 'object' && valor?.clase === 'estructura' ? valor : imposible('una estructura');
export const comoFuncion = (valor: Valor | undefined): ValorClausura | ValorNativo =>
  typeof valor === 'object' && valor !== null && valor.clase !== 'estructura'
    ? valor
    : imposible('una función');

// Las cuentas con `Ent`

const cabe = (resultado: bigint): bigint => {
  if (resultado < MENOR_ENT || resultado > MAYOR_ENT) throw new Fallo('desbordamiento');
  return resultado;
};
const divisor = (valor: bigint): bigint => {
  if (valor === 0n) throw new Fallo('division-por-cero');
  return valor;
};

/** Trunca hacia cero. No le vale lo que se sale de rango ni `nan`. */
function aEnt(valor: number): bigint {
  // 2⁶³ es un `Num` exacto; el mayor `Ent` no lo es.
  if (!(valor >= -(2 ** 63) && valor < 2 ** 63)) throw new Fallo('conversion-invalida');
  return BigInt(Math.trunc(valor));
}

// Las cuentas con `Num`

/** `nan` si alguno lo es, y `-0.0` menor que `0.0`, como `minimum` de IEEE 754-2019. Es lo que hace `Math.min`. */
const menorNum = (a: number, b: number): number => Math.min(a, b);
const mayorNum = (a: number, b: number): number => Math.max(a, b);

/** Operaciones de dos operandos con su tipo ya elegido, con los nombres de las instrucciones de la máquina. */
export const OPERACIONES = {
  SUMA_E: (a, b) => cabe(ent(a) + ent(b)),
  RESTA_E: (a, b) => cabe(ent(a) - ent(b)),
  MUL_E: (a, b) => cabe(ent(a) * ent(b)),
  DIV_E: (a, b) => cabe(ent(a) / divisor(ent(b))),
  MOD_E: (a, b) => ent(a) % divisor(ent(b)),
  SUMA_N: (a, b) => num(a) + num(b),
  RESTA_N: (a, b) => num(a) - num(b),
  MUL_N: (a, b) => num(a) * num(b),
  DIV_N: (a, b) => num(a) / num(b),
  MOD_N: (a, b) => num(a) % num(b),
  UNE: (a, b) => texto(a) + texto(b),
  IGUAL_E: (a, b) => ent(a) === ent(b),
  MENOR_E: (a, b) => ent(a) < ent(b),
  MENOR_IG_E: (a, b) => ent(a) <= ent(b),
  MAYOR_E: (a, b) => ent(a) > ent(b),
  MAYOR_IG_E: (a, b) => ent(a) >= ent(b),
  IGUAL_N: (a, b) => num(a) === num(b),
  MENOR_N: (a, b) => num(a) < num(b),
  MENOR_IG_N: (a, b) => num(a) <= num(b),
  MAYOR_N: (a, b) => num(a) > num(b),
  MAYOR_IG_N: (a, b) => num(a) >= num(b),
  IGUAL_B: (a, b) => comoBool(a) === comoBool(b),
  IGUAL_T: (a, b) => texto(a) === texto(b),
} as const satisfies Readonly<Record<string, (a: Valor, b: Valor) => Valor>>;
export type OperacionBinaria = keyof typeof OPERACIONES;

export const OPERACIONES_DE_UNO = {
  NEG_E: (a) => cabe(-ent(a)),
  NEG_N: (a) => -num(a),
  NO: (a) => !comoBool(a),
} as const satisfies Readonly<Record<string, (a: Valor) => Valor>>;
export type OperacionUnaria = keyof typeof OPERACIONES_DE_UNO;

/** Los bytes de texto que se pueden mover con una unidad de presupuesto. */
export const BYTES_POR_UNIDAD = 64;
const unidades = (bytes: number): number => Math.floor(bytes / BYTES_POR_UNIDAD);

/** Los bytes del texto que menos ocupa. De uno mucho más largo que el otro no se mira más que el principio. */
function bytesDelCorto(a: string, b: string): number {
  // Un carácter de JavaScript ocupa entre uno y tres bytes, así que con esto basta para saber cuál es el corto.
  const hasta = 3 * Math.min(a.length, b.length);
  return Math.min(bytesDeTexto(a.slice(0, hasta)), bytesDeTexto(b.slice(0, hasta)));
}

/** Lo que gasta una operación, que es cero salvo si copia o compara textos. */
export function gastoDe(operacion: OperacionBinaria, a: Valor, b: Valor): number {
  if (operacion === 'UNE') return unidades(bytesDeTexto(texto(a)) + bytesDeTexto(texto(b)));
  if (operacion === 'IGUAL_T') return unidades(bytesDelCorto(texto(a), texto(b)));
  return 0;
}

type Aritmetica = Exclude<OperadorBinario, 'y' | 'o' | '++' | '==' | '!='>;
const CON_ENT: Readonly<Record<Aritmetica, OperacionBinaria>> = {
  '+': 'SUMA_E',
  '-': 'RESTA_E',
  '*': 'MUL_E',
  '/': 'DIV_E',
  '%': 'MOD_E',
  '<': 'MENOR_E',
  '<=': 'MENOR_IG_E',
  '>': 'MAYOR_E',
  '>=': 'MAYOR_IG_E',
};
const CON_NUM: Readonly<Record<Aritmetica, OperacionBinaria>> = {
  '+': 'SUMA_N',
  '-': 'RESTA_N',
  '*': 'MUL_N',
  '/': 'DIV_N',
  '%': 'MOD_N',
  '<': 'MENOR_N',
  '<=': 'MENOR_IG_N',
  '>': 'MAYOR_N',
  '>=': 'MAYOR_IG_N',
};

/** La operación que hace un operador con operandos de ese tipo. `y` y `o` no son operaciones: son saltos. */
export function operacionDe(
  operador: Exclude<OperadorBinario, 'y' | 'o'>,
  tipo: TipoDeL,
): { readonly operacion: OperacionBinaria; readonly niega: boolean } {
  if (operador === '++') return { operacion: 'UNE', niega: false };
  if (operador === '==' || operador === '!=') {
    const operacion = esPrimitivo(tipo, 'Ent')
      ? 'IGUAL_E'
      : esPrimitivo(tipo, 'Num')
        ? 'IGUAL_N'
        : esPrimitivo(tipo, 'Bool')
          ? 'IGUAL_B'
          : 'IGUAL_T';
    return { operacion, niega: operador === '!=' };
  }
  return { operacion: (esPrimitivo(tipo, 'Ent') ? CON_ENT : CON_NUM)[operador], niega: false };
}

export const operacionUnariaDe = (operador: OperadorUnario, tipo: TipoDeL): OperacionUnaria =>
  operador === 'no' ? 'NO' : esPrimitivo(tipo, 'Ent') ? 'NEG_E' : 'NEG_N';

// La biblioteca

/** Lo que una función nativa puede hacer fuera de sus argumentos. */
export interface Exterior {
  readonly escribir: (linea: string) => void;
  readonly gastar: (unidades: number) => void;
}

export const LLAMAR_A_NATIVA: Readonly<
  Record<NativaElegida, (argumentos: readonly Valor[], exterior: Exterior) => Valor>
> = {
  escribe: ([a], { escribir, gastar }) => {
    const linea = texto(a);
    gastar(unidades(bytesDeTexto(linea)));
    escribir(linea);
    return null;
  },
  raiz: ([a]) => Math.sqrt(num(a)),
  suelo: ([a]) => Math.floor(num(a)),
  num: ([a]) => Number(ent(a)),
  ent: ([a]) => aEnt(num(a)),
  texto_e: ([a]) => ent(a).toString(),
  texto_n: ([a]) => escribirNum(num(a)),
  texto_b: ([a]) => (comoBool(a) ? 'cierto' : 'falso'),
  texto_t: ([a]) => texto(a),
  abs_e: ([a]) => cabe(ent(a) < 0n ? -ent(a) : ent(a)),
  abs_n: ([a]) => Math.abs(num(a)),
  min_e: ([a, b]) => (ent(a) < ent(b) ? ent(a) : ent(b)),
  min_n: ([a, b]) => menorNum(num(a), num(b)),
  max_e: ([a, b]) => (ent(a) > ent(b) ? ent(a) : ent(b)),
  max_n: ([a, b]) => mayorNum(num(a), num(b)),
};

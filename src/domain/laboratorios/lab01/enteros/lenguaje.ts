/**
 * Lo que dice C23 de las mismas cuentas (N3220), con los tipos de x86-64 en Linux (LP64: `int` de
 * 32 bits y `long` de 64, figura 3.1 del psABI) y las decisiones que GCC documenta para lo que el
 * estándar deja a la implementación (manual de GCC, §4.5).
 *
 * El motor no traduce C a instrucciones: calcula el valor de la expresión según el estándar y dice si
 * está definido, si lo decide la implementación o si es comportamiento indefinido. El contraste compila las
 * mismas expresiones con GCC y Clang y deja que UBSan diga cuáles son indefinidas.
 */
import { cabe, leer, mascara, maximo, patronDe, type Signo } from '../comun/bits.ts';

export type NombreDeTipo =
  | 'signed char'
  | 'unsigned char'
  | 'short'
  | 'unsigned short'
  | 'int'
  | 'unsigned int'
  | 'long'
  | 'unsigned long';

export type AnchuraC = 8 | 16 | 32 | 64;

export interface TipoC {
  readonly nombre: NombreDeTipo;
  readonly anchura: AnchuraC;
  readonly signo: Signo;
}

const NOMBRES: Readonly<Record<AnchuraC, readonly [NombreDeTipo, NombreDeTipo]>> = {
  8: ['signed char', 'unsigned char'],
  16: ['short', 'unsigned short'],
  32: ['int', 'unsigned int'],
  64: ['long', 'unsigned long'],
};

export function tipoC(anchura: AnchuraC, signo: Signo): TipoC {
  const [conSigno, sinSigno] = NOMBRES[anchura];
  return { nombre: signo === 'con-signo' ? conSigno : sinSigno, anchura, signo };
}

const INT = tipoC(32, 'con-signo');

/**
 * Promociones enteras (§6.3.1.1 ¶2): lo que es más estrecho que `int` se convierte en `int`, porque
 * `int` puede representar todos sus valores. El resto se queda como está.
 */
export function promover(tipo: TipoC): TipoC {
  return tipo.anchura < 32 ? INT : tipo;
}

/**
 * Conversiones aritméticas habituales (§6.3.1.8 ¶1), entre tipos ya promovidos. Con dos anchuras iguales
 * gana el que no tiene signo. Con dos distintas gana siempre el ancho: si no tiene signo, por su rango; si
 * lo tiene, porque un `long` puede representar todos los valores de un `unsigned int`.
 */
export function conversionHabitual(uno: TipoC, otro: TipoC): TipoC {
  const [x, y] = [promover(uno), promover(otro)];
  if (x.anchura === y.anchura) return x.signo === 'sin-signo' ? x : y;
  return x.anchura > y.anchura ? x : y;
}

export type Veredicto = 'definida' | 'implementacion' | 'indefinida';

/** Qué regla decide el resultado. Cada una tiene su cita en `veredicto.ts`. */
export type Regla =
  | 'cabe'
  | 'modular'
  | 'desbordamiento'
  | 'division-entre-cero'
  | 'cociente-no-cabe'
  | 'division'
  | 'cuenta-fuera'
  | 'izquierda-negativo'
  | 'izquierda-no-cabe'
  | 'derecha'
  | 'derecha-negativo'
  | 'bit-a-bit'
  | 'comparacion'
  | 'conversion-cabe'
  | 'conversion-modular'
  | 'conversion-implementacion';

export interface Conversion {
  readonly valor: bigint;
  readonly veredicto: Exclude<Veredicto, 'indefinida'>;
  readonly regla: 'conversion-cabe' | 'conversion-modular' | 'conversion-implementacion';
}

/**
 * Convertir un valor entero a otro tipo entero (§6.3.1.3): si cabe, no cambia; a un tipo sin signo se le
 * suma o resta 2ⁿ hasta que cabe; a uno con signo donde no cabe, lo decide la implementación, y GCC lo
 * reduce también módulo 2ⁿ.
 */
export function convertir(valor: bigint, tipo: TipoC): Conversion {
  if (cabe(valor, tipo.anchura, tipo.signo))
    return { valor, veredicto: 'definida', regla: 'conversion-cabe' };
  const reducido = leer(patronDe(valor, tipo.anchura), tipo.anchura, tipo.signo);
  return tipo.signo === 'sin-signo'
    ? { valor: reducido, veredicto: 'definida', regla: 'conversion-modular' }
    : { valor: reducido, veredicto: 'implementacion', regla: 'conversion-implementacion' };
}

export interface Operando {
  readonly tipo: TipoC;
  readonly valor: bigint;
}

export type OperadorBinario = '+' | '-' | '*' | '/' | '%' | '<<' | '>>' | '&' | '|' | '^' | '<';
export type OperadorUnario = '-' | '~';

export interface Evaluacion {
  /** El tipo de la expresión. */
  readonly tipo: TipoC;
  /** Su valor; `null` si el comportamiento es indefinido y no lo hay. */
  readonly valor: bigint | null;
  readonly veredicto: Veredicto;
  readonly regla: Regla;
}

const indefinida = (tipo: TipoC, regla: Regla): Evaluacion => ({
  tipo,
  valor: null,
  veredicto: 'indefinida',
  regla,
});

/** El valor exacto de una cuenta, puesto en su tipo: cabe, da la vuelta (sin signo) o desborda (con signo). */
function aritmetica(tipo: TipoC, exacto: bigint): Evaluacion {
  if (cabe(exacto, tipo.anchura, tipo.signo))
    return { tipo, valor: exacto, veredicto: 'definida', regla: 'cabe' };
  if (tipo.signo === 'con-signo') return indefinida(tipo, 'desbordamiento');
  return { tipo, valor: patronDe(exacto, tipo.anchura), veredicto: 'definida', regla: 'modular' };
}

function bitABit(tipo: TipoC, patron: bigint): Evaluacion {
  return { tipo, valor: leer(patron, tipo.anchura, tipo.signo), veredicto: 'definida', regla: 'bit-a-bit' };
}

function desplazar(operador: '<<' | '>>', izquierdo: Operando, derecho: Operando): Evaluacion {
  const tipo = promover(izquierdo.tipo);
  const { valor } = izquierdo;
  const cuenta = derecho.valor;
  if (cuenta < 0n || cuenta >= BigInt(tipo.anchura)) return indefinida(tipo, 'cuenta-fuera');
  if (operador === '>>') {
    const cociente = valor >> cuenta;
    return valor < 0n
      ? { tipo, valor: cociente, veredicto: 'implementacion', regla: 'derecha-negativo' }
      : { tipo, valor: cociente, veredicto: 'definida', regla: 'derecha' };
  }
  const exacto = valor << cuenta;
  if (tipo.signo === 'sin-signo') return aritmetica(tipo, exacto);
  if (valor < 0n) return indefinida(tipo, 'izquierda-negativo');
  if (exacto > maximo(tipo.anchura, 'con-signo')) return indefinida(tipo, 'izquierda-no-cabe');
  return { tipo, valor: exacto, veredicto: 'definida', regla: 'cabe' };
}

function dividir(operador: '/' | '%', tipo: TipoC, dividendo: bigint, divisor: bigint): Evaluacion {
  if (divisor === 0n) return indefinida(tipo, 'division-entre-cero');
  const cociente = dividendo / divisor;
  if (!cabe(cociente, tipo.anchura, tipo.signo)) return indefinida(tipo, 'cociente-no-cabe');
  const valor = operador === '/' ? cociente : dividendo % divisor;
  return { tipo, valor, veredicto: 'definida', regla: 'division' };
}

/** `-a` y `~a`, sobre el operando ya promovido (§6.5.4.3 ¶3 y ¶4). */
export function evaluarUnaria(operador: OperadorUnario, { tipo: original, valor }: Operando): Evaluacion {
  const tipo = promover(original);
  return operador === '~' ? bitABit(tipo, ~valor & mascara(tipo.anchura)) : aritmetica(tipo, -valor);
}

export function evaluarBinaria(
  operador: OperadorBinario,
  izquierdo: Operando,
  derecho: Operando,
): Evaluacion {
  if (operador === '<<' || operador === '>>') return desplazar(operador, izquierdo, derecho);
  const tipo = conversionHabitual(izquierdo.tipo, derecho.tipo);
  const x = convertir(izquierdo.valor, tipo).valor;
  const y = convertir(derecho.valor, tipo).valor;
  switch (operador) {
    case '+':
      return aritmetica(tipo, x + y);
    case '-':
      return aritmetica(tipo, x - y);
    case '*':
      return aritmetica(tipo, x * y);
    case '/':
    case '%':
      return dividir(operador, tipo, x, y);
    case '&':
      return bitABit(tipo, patronDe(x & y, tipo.anchura));
    case '|':
      return bitABit(tipo, patronDe(x | y, tipo.anchura));
    case '^':
      return bitABit(tipo, patronDe(x ^ y, tipo.anchura));
    case '<':
      return { tipo: INT, valor: x < y ? 1n : 0n, veredicto: 'definida', regla: 'comparacion' };
  }
}

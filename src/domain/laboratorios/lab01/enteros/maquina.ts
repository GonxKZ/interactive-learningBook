/**
 * Lo que hace un procesador x86-64 con dos registros de n bits: el resultado de cada instrucción y las
 * cuatro banderas que la mesa enseña. Es el modelo de referencia, el que se contrasta instrucción a
 * instrucción con la CPU real (`pruebas/lab01/enteros/`); los pasos que ve el lector tienen que acabar
 * siempre donde acaba esta función.
 *
 * Las banderas siguen la tabla A-2 del manual de Intel (vol. 1): cada instrucción las calcula, las apaga,
 * las deja como estaban o las deja indefinidas. La tabla no lo dice todo de los desplazamientos, y el resto
 * sale de sus páginas (vol. 2B, SAL/SAR/SHL/SHR y RCL/RCR/ROL/ROR): la cuenta se queda con sus cinco o seis
 * bits de abajo, si es cero no se toca ninguna bandera, y CF queda sin definir tras un SHL o un SHR de
 * tantas posiciones como bits, o más. El contraste lo comprueba todo en un Ryzen 9 8945HS (Zen 4).
 */
import { bitDe, cabe, leerConSigno, mascara, patronDe } from '../comun/bits.ts';

export type Bandera = 0 | 1 | 'indefinida';

export interface Banderas {
  /** Acarreo: ¿cabe el resultado leído sin signo? 1 si no cabía (o si una resta ha pedido prestado). */
  readonly cf: Bandera;
  /** Desbordamiento: ¿cabe el resultado leído con signo? 1 si no cabía. */
  readonly of: Bandera;
  /** Signo: copia del bit más alto del resultado. */
  readonly sf: Bandera;
  /** Cero: 1 si todos los bits del resultado son cero. */
  readonly zf: Bandera;
}

export type NombreDeBandera = keyof Banderas;

export const INSTRUCCIONES = [
  'add',
  'sub',
  'cmp',
  'neg',
  'not',
  'and',
  'or',
  'xor',
  'mul',
  'imul',
  'div',
  'idiv',
  'shl',
  'shr',
  'sar',
  'rol',
  'ror',
  'movsx',
  'movzx',
] as const;
export type Instruccion = (typeof INSTRUCCIONES)[number];

export interface Ejecucion {
  /** Lo que queda en el registro de destino; `null` si la instrucción no guarda nada o no termina. */
  readonly resultado: bigint | null;
  /** La otra mitad: la parte alta del producto (AH, DX, EDX, RDX) o el resto de la división. */
  readonly alto: bigint | null;
  readonly banderas: Banderas;
  /** La instrucción no termina: #DE, el error de división. */
  readonly excepcion: boolean;
}

const binaria = (condicion: boolean): 0 | 1 => (condicion ? 1 : 0);

/** SF y ZF, que en casi todas las instrucciones salen del resultado igual. */
function signoYCero(resultado: bigint, anchura: number): Pick<Banderas, 'sf' | 'zf'> {
  return { sf: bitDe(resultado, anchura - 1), zf: binaria(resultado === 0n) };
}

function terminada(resultado: bigint | null, banderas: Banderas, alto: bigint | null = null): Ejecucion {
  return { resultado, alto, banderas, excepcion: false };
}

/** Suma o resta exacta, leída de las dos maneras: CF y OF contestan si cabe cada lectura. */
function sumarORestar(anchura: number, a: bigint, b: bigint, resta: boolean): Ejecucion {
  const [sa, sb] = [leerConSigno(a, anchura), leerConSigno(b, anchura)];
  const exactoSinSigno = resta ? a - b : a + b;
  const exactoConSigno = resta ? sa - sb : sa + sb;
  const resultado = patronDe(exactoSinSigno, anchura);
  return terminada(resultado, {
    cf: binaria(!cabe(exactoSinSigno, anchura, 'sin-signo')),
    of: binaria(!cabe(exactoConSigno, anchura, 'con-signo')),
    ...signoYCero(resultado, anchura),
  });
}

function multiplicar(anchura: number, a: bigint, b: bigint, conSigno: boolean): Ejecucion {
  const exacto = conSigno ? leerConSigno(a, anchura) * leerConSigno(b, anchura) : a * b;
  const producto = patronDe(exacto, 2 * anchura);
  const noCabe = binaria(!cabe(exacto, anchura, conSigno ? 'con-signo' : 'sin-signo'));
  return terminada(
    producto & mascara(anchura),
    { cf: noCabe, of: noCabe, sf: 'indefinida', zf: 'indefinida' },
    producto >> BigInt(anchura),
  );
}

const SIN_DEFINIR: Banderas = { cf: 'indefinida', of: 'indefinida', sf: 'indefinida', zf: 'indefinida' };

/**
 * El dividendo es A extendido al doble de bits, con ceros en DIV y con su signo en IDIV, como lo
 * preparan los compiladores antes de dividir. Si el divisor es cero o el cociente no cabe, #DE.
 */
function dividir(anchura: number, a: bigint, b: bigint, conSigno: boolean, antes: Banderas): Ejecucion {
  const signo = conSigno ? 'con-signo' : 'sin-signo';
  const [dividendo, divisor] = conSigno ? [leerConSigno(a, anchura), leerConSigno(b, anchura)] : [a, b];
  if (divisor === 0n) return { resultado: null, alto: null, banderas: antes, excepcion: true };
  const cociente = dividendo / divisor;
  if (!cabe(cociente, anchura, signo))
    return { resultado: null, alto: null, banderas: antes, excepcion: true };
  return terminada(patronDe(cociente, anchura), SIN_DEFINIR, patronDe(dividendo % divisor, anchura));
}

/** Cuántas posiciones mira de verdad: los cinco bits de abajo de la cuenta, o seis con 64 bits. */
export function cuentaEfectiva(anchura: number, cuenta: bigint): number {
  return Number(cuenta & (anchura === 64 ? 63n : 31n));
}

const DESPLAZAMIENTOS: ReadonlySet<string> = new Set(['shl', 'shr', 'sar', 'rol', 'ror']);

/** Las que mueven los bits de sitio, contando las rotaciones. */
export const esDesplazamiento = (operacion: string): boolean => DESPLAZAMIENTOS.has(operacion);

/** Un SHL o un SHR que saca todos los bits, o más, deja CF sin definir. SAR y las rotaciones, no. */
export function acarreoSinDefinir(operacion: string, anchura: number, cuenta: bigint): boolean {
  return (operacion === 'shl' || operacion === 'shr') && cuentaEfectiva(anchura, cuenta) >= anchura;
}

const NO_TOCAN_NINGUNA: ReadonlySet<string> = new Set(['not', 'movsx', 'movzx', 'truncar']);

/** Si la instrucción escribe esa bandera, aunque sea para dejarla sin definir, o la deja como estaba. */
export function tocaLaBandera(operacion: string, anchura: number, b: bigint, cual: NombreDeBandera): boolean {
  if (NO_TOCAN_NINGUNA.has(operacion)) return false;
  if (!esDesplazamiento(operacion)) return true;
  if (cuentaEfectiva(anchura, b) === 0) return false;
  const rota = operacion === 'rol' || operacion === 'ror';
  return !rota || cual === 'cf' || cual === 'of';
}

type Desplazamiento = 'shl' | 'shr' | 'sar';

/** Una posición: el bit que sale va a CF y entra un cero (o una copia del signo en SAR). */
export function desplazarUna(
  anchura: number,
  valor: bigint,
  como: Desplazamiento,
): { valor: bigint; sale: 0 | 1 } {
  if (como === 'shl') return { valor: (valor << 1n) & mascara(anchura), sale: bitDe(valor, anchura - 1) };
  const entra = como === 'sar' ? BigInt(bitDe(valor, anchura - 1)) << BigInt(anchura - 1) : 0n;
  return { valor: (valor >> 1n) | entra, sale: bitDe(valor, 0) };
}

function desplazar(
  anchura: number,
  a: bigint,
  cuenta: bigint,
  como: Desplazamiento,
  antes: Banderas,
): Ejecucion {
  const posiciones = cuentaEfectiva(anchura, cuenta);
  if (posiciones === 0) return terminada(a, antes);
  let valor = a;
  let sale: 0 | 1 = 0;
  for (let paso = 0; paso < posiciones; paso += 1) ({ valor, sale } = desplazarUna(anchura, valor, como));
  const desbordamiento: Record<Desplazamiento, 0 | 1> = {
    shl: binaria(bitDe(valor, anchura - 1) !== sale),
    shr: bitDe(a, anchura - 1),
    sar: 0,
  };
  return terminada(valor, {
    cf: acarreoSinDefinir(como, anchura, cuenta) ? 'indefinida' : sale,
    of: posiciones === 1 ? desbordamiento[como] : 'indefinida',
    ...signoYCero(valor, anchura),
  });
}

function rotar(anchura: number, a: bigint, cuenta: bigint, izquierda: boolean, antes: Banderas): Ejecucion {
  const posiciones = cuentaEfectiva(anchura, cuenta);
  if (posiciones === 0) return terminada(a, antes);
  const giro = BigInt(posiciones % anchura);
  const n = BigInt(anchura);
  const valor = izquierda
    ? ((a << giro) | (a >> ((n - giro) % n))) & mascara(anchura)
    : ((a >> giro) | (a << ((n - giro) % n))) & mascara(anchura);
  const cf = izquierda ? bitDe(valor, 0) : bitDe(valor, anchura - 1);
  const ofDeUna = izquierda
    ? binaria(bitDe(valor, anchura - 1) !== cf)
    : binaria(bitDe(valor, anchura - 1) !== bitDe(valor, anchura - 2));
  return terminada(valor, { ...antes, cf, of: posiciones === 1 ? ofDeUna : 'indefinida' });
}

/**
 * Ejecuta una instrucción sobre A y B, dos patrones de `anchura` bits. `antes` son las banderas que
 * había, porque algunas instrucciones no las tocan. `hasta` es la anchura de destino de MOVSX y MOVZX.
 */
export function ejecutar(
  instruccion: Instruccion,
  anchura: number,
  a: bigint,
  b: bigint,
  antes: Banderas,
  hasta: number = anchura,
): Ejecucion {
  switch (instruccion) {
    case 'add':
      return sumarORestar(anchura, a, b, false);
    case 'sub':
      return sumarORestar(anchura, a, b, true);
    case 'cmp':
      return { ...sumarORestar(anchura, a, b, true), resultado: null };
    case 'neg':
      return sumarORestar(anchura, 0n, a, true);
    case 'not':
      return terminada(~a & mascara(anchura), antes);
    case 'and':
    case 'or':
    case 'xor': {
      const resultado = instruccion === 'and' ? a & b : instruccion === 'or' ? a | b : a ^ b;
      return terminada(resultado, { cf: 0, of: 0, ...signoYCero(resultado, anchura) });
    }
    case 'mul':
      return multiplicar(anchura, a, b, false);
    case 'imul':
      return multiplicar(anchura, a, b, true);
    case 'div':
      return dividir(anchura, a, b, false, antes);
    case 'idiv':
      return dividir(anchura, a, b, true, antes);
    case 'shl':
    case 'shr':
    case 'sar':
      return desplazar(anchura, a, b, instruccion, antes);
    case 'rol':
    case 'ror':
      return rotar(anchura, a, b, instruccion === 'rol', antes);
    case 'movsx':
      return terminada(patronDe(leerConSigno(a, anchura), hasta), antes);
    case 'movzx':
      return terminada(a, antes);
  }
}

/** `setl`: A era menor que B leídos con signo si SF y OF son distintos. */
export function menorConSigno({ sf, of }: Banderas): Bandera {
  if (sf === 'indefinida' || of === 'indefinida') return 'indefinida';
  return binaria(sf !== of);
}

/** `setb`: A era menor que B leídos sin signo si la resta pidió prestado. */
export function menorSinSigno({ cf }: Banderas): Bandera {
  return cf;
}

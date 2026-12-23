/**
 * Los números de C, con lo que hace falta de su tipo para que las cuentas den lo mismo que en la máquina: -1 no es
 * menor que `1u`, un `unsigned` da la vuelta y un `float` redondea a los suyos. Se cuenta para x86-64, que es donde
 * se graban los programas. Cuando el tipo no basta para saberlo, la respuesta es `null`.
 */
import type { DatoEnMemoria } from '#dominio/evidencia/evidencia.ts';

export interface Numero {
  readonly clase: 'numero';
  readonly numero: number;
  /** Con decimales: dividir no trunca. Un `float` es `simple`, y cada cuenta se redondea a los suyos. */
  readonly real?: true;
  readonly simple?: true;
  /** `unsigned`: no baja de cero, da la vuelta. */
  readonly natural?: true;
  /** De 64 bits. */
  readonly largo?: true;
  /** Un entero de un tipo que no se conoce: puede tener signo o no. */
  readonly dudoso?: true;
  /**
   * Puede que tenga decimales aunque no se vean: es de un tipo con otro nombre (`typedef float metros`) o sale de un
   * `c ? a : b` del que no se conoce la otra rama.
   */
  readonly mezclado?: true;
  /** Un entero que no cabe en un número de JavaScript. Se puede copiar, pero no hacer cuentas con él. */
  readonly cifras?: string;
}

type Tipo = Pick<Numero, 'real' | 'simple' | 'natural' | 'largo'>;
type DatoConTipo = Pick<DatoEnMemoria, 'valor'> & Partial<Pick<DatoEnMemoria, 'tipo' | 'bytes'>>;

const REAL = /\b(?:float|double|f32|f64)\b/u;
const SIMPLE = /\b(?:float|f32)\b/u;
/** Los que tienen más decimales, o menos, que los de JavaScript. */
const OTRO_REAL = /\blong double\b|float\d|_Complex/iu;
const NATURAL = /\b(?:unsigned|size_t|uintptr_t|uint\w*_t|u\d+|usize)\b/u;
const ENTERO =
  /\b(?:int|char|short|long|signed|unsigned|_?bool|u?int\w*_t|s?size_t|ptrdiff_t|[iu]\d+|[iu]size)\b/iu;
const LARGO = /\b(?:long|s?size_t|ptrdiff_t|u?intptr_t|u?int64_t|[iu]64|[iu]size)\b/u;
const LOGICO = /\b_?bool\b/iu;
/** Cuentan como `int` en cuanto se opera con ellos. */
const ESTRECHO = /\b(?:char|short|_?bool|u?int(?:_least)?(?:8|16)_t|[iu](?:8|16))\b/iu;

/** Lo que se sabe de un tipo por su nombre. Los programas usan pocos y se preguntan miles de veces. */
interface Conocido {
  readonly clase: 'logico' | 'simple' | 'doble' | 'otro-real' | 'entero' | 'otro';
  readonly natural: boolean;
  readonly largo: boolean;
  readonly estrecho: boolean;
}
const conocidos = new Map<string, Conocido>();

function claseDe(tipo: string): Conocido['clase'] {
  if (OTRO_REAL.test(tipo)) return 'otro-real';
  if (LOGICO.test(tipo)) return 'logico';
  if (SIMPLE.test(tipo)) return 'simple';
  if (REAL.test(tipo)) return 'doble';
  return ENTERO.test(tipo) ? 'entero' : 'otro';
}

function deTipo(tipo: string): Conocido {
  const ya = conocidos.get(tipo);
  if (ya !== undefined) return ya;
  const nuevo: Conocido = {
    clase: claseDe(tipo),
    natural: NATURAL.test(tipo),
    largo: LARGO.test(tipo),
    estrecho: ESTRECHO.test(tipo) && !/\bchar\d/u.test(tipo),
  };
  conocidos.set(tipo, nuevo);
  return nuevo;
}

const MAYOR_INT = 0x7fffffff;
const VUELTA = 2 ** 32;

/** Si vale lo mismo en un `float` que en un `double`. */
const justoEnTodos = (numero: number): boolean => Math.fround(numero) === numero;

export const entero = (numero: number): Numero => ({ clase: 'numero', numero });

/** El número grabado, o `null` si no lo es o no se sabe leer entero. */
export function numeroDeDato({ valor, tipo = '', bytes = 0 }: DatoConTipo): Numero | null {
  const [texto, caracter] =
    /^([-+]?(?:\d+\.?\d*|\.\d+)(?:e[-+]?\d+)?)(?:$| (?='))(')?/iu.exec(valor)?.slice(1) ?? [];
  const { clase, natural, largo, estrecho } = deTipo(tipo);
  if (texto === undefined || clase === 'otro-real') return null;
  const numero = Number(texto);
  if (clase === 'simple') return { clase: 'numero', numero: Math.fround(numero), real: true, simple: true };
  if (clase === 'doble') return { clase: 'numero', numero, real: true };
  if (/[.e]/iu.test(texto)) {
    // De un `float` se escriben nueve cifras como mucho. Con más es un `double`; con menos, puede ser cualquiera.
    if (texto.replace(/e.*$|\D/giu, '').length > 9) return { clase: 'numero', numero, real: true };
    return justoEnTodos(numero) ? { clase: 'numero', numero, real: true, mezclado: true } : null;
  }
  const ocupa = bytes !== null && bytes > 0 ? bytes : largo ? 8 : 4;
  return {
    clase: 'numero',
    numero,
    ...(ocupa === 8 && !estrecho && { largo: true }),
    ...(natural && !estrecho && { natural: true }),
    // Con un menos delante, tiene signo.
    ...(clase === 'otro' &&
      caracter === undefined && { ...(numero >= 0 && { dudoso: true }), mezclado: true }),
    ...(!Number.isSafeInteger(numero) && { cifras: texto }),
  };
}

/** Un número escrito en el código, o `null` si no se sabe leer. */
export function numeroLiteral(texto: string): Numero | null {
  const hexa = /^0x/iu.test(texto);
  // En C, 010 es ocho.
  if (/^0\d/u.test(texto) && !/[.e]/iu.test(texto)) return null;
  const [sufijo = ''] = (hexa ? /[ul]+$/iu : /[ulf]+$/iu).exec(texto) ?? [];
  const limpio = texto.slice(0, texto.length - sufijo.length);
  const numero = Number(limpio);
  if (limpio === '' || !Number.isFinite(numero)) return null;
  if (!hexa && /[.e]/iu.test(limpio)) {
    if (/l/iu.test(sufijo)) return null;
    return /f/iu.test(sufijo)
      ? { clase: 'numero', numero: Math.fround(numero), real: true, simple: true }
      : { clase: 'numero', numero, real: true };
  }
  const cual = BigInt(limpio);
  // Uno en hexadecimal que no cabe en un `int` prueba antes con `unsigned`; uno en decimal, con `long`.
  const sinSigno = /u/iu.test(sufijo);
  const natural = sinSigno || (hexa && cual > MAYOR_INT && cual < VUELTA) || (hexa && cual >= 2n ** 63n);
  const largo = /l/iu.test(sufijo) || cual >= (natural ? VUELTA : MAYOR_INT + 1);
  if (cual >= 2n ** (natural ? 64n : 63n)) return null;
  const con = {
    ...(natural && { natural }),
    ...(largo && { largo }),
    ...(!Number.isSafeInteger(numero) && { cifras: String(cual) }),
  };
  return { clase: 'numero', numero, ...con };
}

/** El resto de dividir entre `vuelta`, sin que baje de cero. */
const alDerecho = (numero: number, vuelta: number): number => ((numero % vuelta) + vuelta) % vuelta;

/** El número tal como queda en un sitio de ese tipo, si C dice cómo: un `float` redondea, un `bool` guarda 0 o 1. */
export function alGuardar(valor: Numero, { tipo, bytes }: Pick<DatoEnMemoria, 'tipo' | 'bytes'>): Numero {
  const { clase, natural } = deTipo(tipo);
  if (clase === 'logico') return entero(valor.numero === 0 ? 0 : 1);
  // De un entero que no cabe quedan los bits de abajo. Si no tiene signo lo dice C; si lo tiene, GCC y Clang. Los de
  // Python no tienen tamaño y crecen lo que haga falta.
  const seRecorta = clase === 'entero' && bytes !== null && valor.real !== true && valor.mezclado !== true;
  const vuelta = 2 ** bitsDe({ tipo, bytes });
  if (seRecorta && vuelta <= VUELTA && Number.isSafeInteger(valor.numero)) {
    const abajo = alDerecho(valor.numero, vuelta);
    return { ...valor, numero: natural || abajo < vuelta / 2 ? abajo : abajo - vuelta };
  }
  return clase === 'simple' && valor.cifras === undefined
    ? { clase: 'numero', numero: Math.fround(valor.numero), real: true, simple: true }
    : valor;
}

/** Los bits de un sitio. Los de un campo de bits van en su tipo: `unsigned int : 3`. */
function bitsDe({ tipo, bytes }: Pick<DatoEnMemoria, 'tipo' | 'bytes'>): number {
  const deCampo = / : (\d+)$/u.exec(tipo)?.[1];
  return deCampo === undefined ? 8 * (bytes !== null && bytes > 0 ? bytes : 4) : Number(deCampo);
}

/** Si en un sitio de ese tipo queda justo ese número. */
export function cabe(
  { numero, cifras }: Numero,
  { tipo, bytes }: Pick<DatoEnMemoria, 'tipo' | 'bytes'>,
): boolean {
  const { clase, natural } = deTipo(tipo);
  if (clase === 'logico') return numero === 0 || numero === 1;
  if (clase === 'otro-real') return false;
  if (clase === 'simple') return cifras === undefined && Math.fround(numero) === numero;
  if (clase === 'doble') return cifras === undefined && Number.isFinite(numero);
  if (!Number.isInteger(numero)) return false;
  // Con otro nombre puede ser un `float`, que redondea, o un `bool`, que de todo hace un 1.
  if (clase === 'otro' && (!justoEnTodos(numero) || (bytes === 1 && numero !== 0 && numero !== 1)))
    return false;
  const bits = bitsDe({ tipo, bytes });
  if (cifras === undefined && bits < 64) {
    const mitad = 2 ** (bits - 1);
    return natural ? numero >= 0 && numero < 2 * mitad : numero >= -mitad && numero < mitad;
  }
  const [cual, mitad] = [BigInt(cifras ?? numero), 2n ** (BigInt(bits) - 1n)];
  return natural ? cual >= 0n && cual < 2n * mitad : cual >= -mitad && cual < mitad;
}

export function mismoNumero(uno: Numero, otro: Numero): boolean {
  return uno.cifras === otro.cifras && uno.numero === otro.numero;
}

/** El tipo al que C lleva los dos números de una cuenta. */
function comun(a: Numero, b: Numero): Tipo {
  if (a.real === true || b.real === true) {
    const simple = [a, b].every((uno) => uno.real !== true || uno.simple === true);
    return { real: true, ...(simple && { simple }) };
  }
  // Entre uno de 64 bits y otro que no lo es, manda el largo; si son iguales, el que no tiene signo.
  const largo = a.largo === true || b.largo === true;
  const natural = [a, b].some((uno) => uno.natural === true && (!largo || uno.largo === true));
  return { ...(largo && { largo }), ...(natural && { natural }) };
}

/** El número en ese tipo, o `null` si no se sabe. */
function convertido(numero: number, { real, simple, natural, largo }: Tipo): number | null {
  if (simple === true) return acotado(Math.fround(numero));
  if (real === true) return acotado(numero);
  if (!Number.isSafeInteger(numero)) return null;
  if (natural === true) {
    if (largo === true) return numero < 0 ? null : numero;
    return alDerecho(numero, VUELTA);
  }
  // Pasarse de un `int` no está definido. Se suma cero para que no quede un −0, que en un entero no existe.
  return largo === true || (numero >= -MAYOR_INT - 1 && numero <= MAYOR_INT) ? numero + 0 : null;
}

const acotado = (numero: number): number | null => (Number.isFinite(numero) ? numero : null);

/** Lo que solo se hace con enteros: si el programa lo hace, ese tipo no tiene decimales. */
const DE_ENTEROS = new Set(['%', '<<', '>>', '&', '|', '^']);

/** Los tipos en los que puede hacerse una cuenta, si no se sabe de cuál es alguno de sus números. */
function posibles(a: Numero, b: Numero, tipo: Tipo, signo: string): readonly Tipo[] {
  const dudoso = tipo.real !== true && (a.dudoso === true || b.dudoso === true);
  const conDecimales = !DE_ENTEROS.has(signo) && (a.mezclado === true || b.mezclado === true);
  const hayDoble = [a, b].some((uno) => uno.mezclado !== true && uno.real === true && uno.simple !== true);
  return [
    tipo,
    ...(dudoso ? [{ ...tipo, natural: true } as const] : []),
    ...(conDecimales ? [{ real: true } as const] : []),
    ...(conDecimales && !hayDoble ? [{ real: true, simple: true } as const] : []),
  ];
}

/**
 * Hace una cuenta con dos números ya llevados a su tipo. Si no se sabe del todo de qué tipo es uno, se hace de todas
 * las maneras que puede ser y tiene que salir lo mismo.
 */
function conTipo<T extends number | boolean>(
  signo: string,
  a: Numero,
  b: Numero,
  hacer: (a: number, b: number, tipo: Tipo) => T | null,
): { readonly sale: T; readonly tipo: Tipo } | null {
  if (a.cifras !== undefined || b.cifras !== undefined) return null;
  const tipo = comun(a, b);
  const salen = posibles(a, b, tipo, signo).map((uno) => {
    const [x, y] = [convertido(a.numero, uno), convertido(b.numero, uno)];
    return x === null || y === null ? null : hacer(x, y, uno);
  });
  const [sale] = salen;
  return sale === null || sale === undefined || salen.some((otra) => otra !== sale) ? null : { sale, tipo };
}

function operar(signo: string, a: number, b: number, { real }: Tipo): number | null {
  const enteros = real !== true;
  const cortos = enteros && Math.min(a, b) >= 0 && Math.max(a, b) <= MAYOR_INT;
  switch (signo) {
    case '+':
      return a + b;
    case '-':
      return a - b;
    case '*':
      return a * b;
    case '/':
      if (b === 0) return null;
      return enteros ? Math.trunc(a / b) : a / b;
    case '%':
      return b === 0 || !enteros ? null : a % b;
    case '<<':
      return enteros && b >= 0 && b < 31 ? a * 2 ** b : null;
    case '>>':
      return enteros && b >= 0 && b < 31 ? Math.floor(a / 2 ** b) : null;
    case '&':
      return cortos ? a & b : null;
    case '|':
      return cortos ? a | b : null;
    case '^':
      return cortos ? a ^ b : null;
    default:
      return null;
  }
}

/** Lo que sigue sin saberse del tipo de una cuenta. */
function dudasDe(tipo: Tipo, a: Numero, b: Numero, signo = ''): Pick<Numero, 'dudoso' | 'mezclado'> {
  const dudoso = tipo.real !== true && (a.dudoso === true || b.dudoso === true);
  const mezclado = !DE_ENTEROS.has(signo) && (a.mezclado === true || b.mezclado === true);
  return { ...(dudoso && { dudoso }), ...(mezclado && { mezclado }) };
}

/** Una cuenta con dos números, o `null` si no se sabe lo que da en C. */
export function calcular(signo: string, a: Numero, b: Numero): Numero | null {
  const desplaza = signo === '<<' || signo === '>>';
  // El tipo de un desplazamiento es el del número que se desplaza.
  const { largo: _, natural: __, ...cuanto } = b;
  const hecha = conTipo(signo, a, desplaza ? cuanto : b, (x, y, tipo) => {
    const sale = operar(signo, x, y, tipo);
    return sale === null ? null : convertido(sale, tipo);
  });
  if (hecha === null) return null;
  const { sale, tipo } = hecha;
  return { clase: 'numero', numero: sale, ...tipo, ...dudasDe(tipo, a, b, signo) };
}

/** Lo que vale `c ? uno : otro`: C lleva los dos al mismo tipo, aunque solo use uno. */
export function elegido(uno: Numero, otro: Numero | null): Numero | null {
  if (otro === null) {
    if (uno.real !== true && !justoEnTodos(uno.numero)) return null;
    return { ...uno, mezclado: true, ...(uno.real !== true && { dudoso: true }) };
  }
  if (uno.cifras !== undefined) return uno.largo === otro.largo && uno.natural === otro.natural ? uno : null;
  const tipo = comun(uno, otro);
  const numero = convertido(uno.numero, tipo);
  if (numero === null) return null;
  const dudas = dudasDe(tipo, uno, otro);
  // Si la otra rama puede ser un `float`, este número se redondea como uno.
  if (dudas.mezclado === true && !justoEnTodos(numero)) return null;
  return { clase: 'numero', numero, ...tipo, ...dudas };
}

/** Los bytes que ocupa un tipo de número en x86-64, o `null` si no se conoce. */
export function bytesDe(tipo: string): number | null {
  const { clase, largo, estrecho } = deTipo(tipo);
  if (clase === 'otro' || clase === 'otro-real') return null;
  if (clase === 'doble' || largo) return 8;
  const exacto = /\bu?int(8|16|32|64)_t\b/u.exec(tipo)?.[1];
  if (exacto !== undefined) return Number(exacto) / 8;
  // `int_fast16_t` no dice lo que ocupa.
  if (/_t\b/u.test(tipo)) return null;
  if (!estrecho) return 4;
  return /\bshort\b/u.test(tipo) ? 2 : 1;
}

/** `(tipo)x`: el número pasado a la fuerza a ese tipo, o `null` si no se sabe en qué queda. */
export function moldear(valor: Numero, tipo: string): Numero | null {
  const bytes = bytesDe(tipo);
  if (bytes === null || valor.cifras !== undefined) return null;
  const aEntero = valor.real === true && deTipo(tipo).clase === 'entero';
  // Al pasar a entero se pierden los decimales. Si ni así cabe, C no dice qué queda.
  const guardado = aEntero ? entero(Math.trunc(valor.numero) + 0) : alGuardar(valor, { tipo, bytes });
  if (!cabe(guardado, { tipo, bytes })) return null;
  return numeroDeDato({ tipo, bytes, valor: String(guardado.numero) });
}

const COMPARACIONES: Readonly<Record<string, (a: number, b: number) => boolean>> = {
  '==': (a, b) => a === b,
  '!=': (a, b) => a !== b,
  '<': (a, b) => a < b,
  '>': (a, b) => a > b,
  '<=': (a, b) => a <= b,
  '>=': (a, b) => a >= b,
};

export const esComparacion = (signo: string): boolean => Object.hasOwn(COMPARACIONES, signo);

/** Lo que contesta una comparación, o `null` si no se sabe. */
export function comparar(signo: string, a: Numero, b: Numero): boolean | null {
  const hacer = COMPARACIONES[signo];
  return hacer === undefined ? null : (conTipo(signo, a, b, hacer)?.sale ?? null);
}

/** `-x`. */
export function cambiarSigno(valor: Numero): Numero | null {
  return valor.real === true ? { ...valor, numero: -valor.numero } : calcular('-', entero(0), valor);
}

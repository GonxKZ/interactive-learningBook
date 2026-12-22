/**
 * Los números de coma flotante de IEEE 754, sin usar nunca los de JavaScript para calcular con ellos.
 *
 * Un patrón de bits es un entero grande, y su valor, una fracción exacta (`racional.ts`). Aquí están los
 * formatos, cómo se lee un patrón, cómo se redondea una fracción a un número del formato y qué hay a los
 * lados de cada uno. Las operaciones paso a paso están en `camino.ts`.
 */
import { bitDe, decimal, mascara, patronDe } from './bits.ts';
import {
  decimalCompleto,
  cifrasSignificativas,
  compararRacionales,
  dividirRacionales,
  porPotenciaDeDos,
  potenciaDeDiez,
  racional,
  valorAbsoluto,
  type Racional,
} from './racional.ts';

export const NOMBRES_DE_FORMATO = ['ocho-bits', 'binary16', 'bfloat16', 'binary32', 'binary64'] as const;
export type NombreDeFormato = (typeof NOMBRES_DE_FORMATO)[number];

export interface FormatoFlotante {
  readonly nombre: NombreDeFormato;
  readonly anchura: number;
  readonly bitsExponente: number;
  /** Los que se guardan del significando: uno menos que la precisión, porque el primero se sobrentiende. */
  readonly bitsFraccion: number;
  readonly precision: number;
  readonly sesgo: number;
  /** Exponentes del menor y del mayor número normal. */
  readonly eMin: number;
  readonly eMax: number;
  readonly bitSigno: bigint;
  readonly infinito: bigint;
  /** El mayor número finito. */
  readonly mayor: bigint;
  /** El `NaN` que no avisa. */
  readonly nan: bigint;
}

function formato(nombre: NombreDeFormato, bitsExponente: number, bitsFraccion: number): FormatoFlotante {
  const sesgo = 2 ** (bitsExponente - 1) - 1;
  const infinito = mascara(bitsExponente) << BigInt(bitsFraccion);
  return {
    nombre,
    anchura: 1 + bitsExponente + bitsFraccion,
    bitsExponente,
    bitsFraccion,
    precision: bitsFraccion + 1,
    sesgo,
    eMin: 1 - sesgo,
    eMax: sesgo,
    bitSigno: 1n << BigInt(bitsExponente + bitsFraccion),
    infinito,
    mayor: infinito - 1n,
    nan: infinito | (1n << BigInt(bitsFraccion - 1)),
  };
}

export const FORMATOS: Readonly<Record<NombreDeFormato, FormatoFlotante>> = {
  'ocho-bits': formato('ocho-bits', 4, 3),
  binary16: formato('binary16', 5, 10),
  bfloat16: formato('bfloat16', 8, 7),
  binary32: formato('binary32', 8, 23),
  binary64: formato('binary64', 11, 52),
};

/** Los cuatro modos de redondeo de IEEE 754 que tiene un procesador (§4.3.1 y §4.3.2). */
export const MODOS = ['al-par', 'hacia-cero', 'hacia-arriba', 'hacia-abajo'] as const;
export type Modo = (typeof MODOS)[number];

export type Clase = 'cero' | 'subnormal' | 'normal' | 'infinito' | 'nan';

export interface Decodificado {
  readonly clase: Clase;
  readonly signo: 0 | 1;
  /** Los bits del campo del exponente, tal como están escritos. */
  readonly escrito: number;
  /** El exponente ya sin sesgo. En ceros y subnormales es el del menor número normal. */
  readonly exponente: number;
  /** Con el 1 que no se guarda ya puesto, si lo tiene: un entero de `precision` bits. */
  readonly significando: bigint;
  /** Un `NaN` que avisa al usarlo («señalizador»): tiene a 0 el primer bit de la fracción. */
  readonly avisa: boolean;
}

export function decodificar(f: FormatoFlotante, patron: bigint): Decodificado {
  const signo = bitDe(patron, f.anchura - 1);
  const fraccion = patron & mascara(f.bitsFraccion);
  const escrito = Number((patron >> BigInt(f.bitsFraccion)) & mascara(f.bitsExponente));
  const base = { signo, escrito, avisa: false };
  if (escrito === 0) {
    const clase = fraccion === 0n ? 'cero' : 'subnormal';
    return { ...base, clase, exponente: f.eMin, significando: fraccion };
  }
  const exponente = escrito - f.sesgo;
  if (exponente <= f.eMax)
    return { ...base, clase: 'normal', exponente, significando: fraccion | (1n << BigInt(f.bitsFraccion)) };
  if (fraccion === 0n) return { ...base, clase: 'infinito', exponente, significando: 0n };
  const avisa = bitDe(fraccion, f.bitsFraccion - 1) === 0;
  return { ...base, clase: 'nan', exponente, significando: fraccion, avisa };
}

export const conSigno = (f: FormatoFlotante, signo: 0 | 1, magnitud: bigint): bigint =>
  signo === 1 ? magnitud | f.bitSigno : magnitud;

/** El valor exacto de un patrón; `null` si es infinito o `NaN`. */
export function valorDe(f: FormatoFlotante, patron: bigint): Racional | null {
  const { clase, signo, exponente, significando } = decodificar(f, patron);
  if (clase === 'infinito' || clase === 'nan') return null;
  return porPotenciaDeDos(signo === 1 ? -significando : significando, exponente - f.bitsFraccion);
}

export function longitud(valor: bigint): number {
  return valor === 0n ? 0 : valor.toString(2).length;
}

/** Si hay que pasar al número siguiente, alejándose del cero. */
export function hayQueSubir(
  modo: Modo,
  signo: 0 | 1,
  impar: boolean,
  resto: 'nada' | 'poco' | 'mitad' | 'mucho',
): boolean {
  switch (modo) {
    case 'al-par':
      return resto === 'mucho' || (resto === 'mitad' && impar);
    case 'hacia-cero':
      return false;
    case 'hacia-arriba':
      return signo === 0 && resto !== 'nada';
    case 'hacia-abajo':
      return signo === 1 && resto !== 'nada';
  }
}

/** Lo que queda cuando el resultado pasa del mayor número: infinito, o el mayor si el modo no deja subir. */
export function alDesbordar(f: FormatoFlotante, modo: Modo, signo: 0 | 1): bigint {
  const sube =
    modo === 'al-par' || (modo === 'hacia-arriba' && signo === 0) || (modo === 'hacia-abajo' && signo === 1);
  return conSigno(f, signo, sube ? f.infinito : f.mayor);
}

/** El exponente de la potencia de dos más alta que no pasa de `valor`, que es positivo. */
function exponenteDe({ num, den }: Racional): number {
  const e = longitud(num) - longitud(den);
  const alcanza = e >= 0 ? num >= den << BigInt(e) : num << BigInt(-e) >= den;
  return alcanza ? e : e - 1;
}

/**
 * El número del formato que le toca a una fracción. Es la definición de redondear, hecha con una división
 * exacta. Una fracción no distingue 0 de −0, así que del cero sale +0. `camino.ts` llega al mismo sitio como lo hace un circuito, y las dos cuentas se
 * comparan en cada paso.
 */
export function redondear(f: FormatoFlotante, valor: Racional, modo: Modo, subnormales = true): bigint {
  if (valor.num === 0n) return 0n;
  const signo = valor.num < 0n ? 1 : 0;
  const { num, den } = valorAbsoluto(valor);
  const suyo = exponenteDe({ num, den });
  const exponente = subnormales ? Math.max(suyo, f.eMin) : suyo;
  // Cuántas veces cabe el peso del último bit del significando.
  const escala = exponente - f.bitsFraccion;
  const [n, d] = escala >= 0 ? [num, den << BigInt(escala)] : [num << BigInt(-escala), den];
  const entero = n / d;
  const doble = 2n * (n % d);
  const resto = doble === 0n ? 'nada' : doble < d ? 'poco' : doble === d ? 'mitad' : 'mucho';
  const significando = hayQueSubir(modo, signo, entero % 2n === 1n, resto) ? entero + 1n : entero;
  // Al empaquetar sumando, un significando que se ha llenado pasa solo al exponente siguiente.
  const magnitud = (BigInt(exponente + f.sesgo - 1) << BigInt(f.bitsFraccion)) + significando;
  if (magnitud < 1n << BigInt(f.bitsFraccion) && !subnormales) return conSigno(f, signo, 0n);
  return magnitud >= f.infinito ? alDesbordar(f, modo, signo) : conSigno(f, signo, magnitud);
}

export type Orden = 'menor' | 'igual' | 'mayor' | 'desordenado';

/** Cómo quedan dos números al compararlos. Con un `NaN` de por medio no hay orden, ni siquiera consigo mismo. */
export function compararFlotantes(f: FormatoFlotante, a: bigint, b: bigint): Orden {
  if (decodificar(f, a).clase === 'nan' || decodificar(f, b).clase === 'nan') return 'desordenado';
  // En signo y magnitud, los patrones se ordenan solos en cuanto se les pone el signo.
  const lugar = (patron: bigint): bigint => ((patron & f.bitSigno) === 0n ? patron : -(patron ^ f.bitSigno));
  const [x, y] = [lugar(a), lugar(b)];
  return x < y ? 'menor' : x > y ? 'mayor' : 'igual';
}

/** El número de al lado: hacia arriba con 1 y hacia abajo con −1. `null` después de un infinito o de `NaN`. */
export function siguienteEnLaRegla(f: FormatoFlotante, patron: bigint, hacia: 1 | -1): bigint | null {
  const { clase, signo } = decodificar(f, patron);
  if (clase === 'nan') return null;
  if (clase === 'cero') return conSigno(f, hacia === 1 ? 0 : 1, 1n);
  const seAleja = (signo === 0) === (hacia === 1);
  if (seAleja && clase === 'infinito') return null;
  return seAleja ? patron + 1n : patron - 1n;
}

/* Escribir y leer --------------------------------------------------------------------------------- */

/** Lo que ha escrito el lector: una fracción exacta, un cero con su signo, un infinito, `NaN` o un patrón. */
export type Texto =
  | { readonly clase: 'numero'; readonly valor: Racional }
  | { readonly clase: 'cero' | 'infinito' | 'nan'; readonly signo: 0 | 1 }
  | { readonly clase: 'patron'; readonly patron: bigint };

const NUMERO = /^(\d*)(?:[.,](\d*))?(?:e([+-]?\d{1,4}))?$/iu;
const FRACCION = /^(\d+)\/(\d+)$/u;
const PATRON = /^0x[0-9a-f]+$/iu;
/** De sobra para escribir cualquier número con todas sus cifras decimales útiles. */
const LARGO_MAXIMO = 400;

function magnitudDe(texto: string): Racional | null {
  const fraccion = FRACCION.exec(texto);
  if (fraccion !== null)
    return dividirRacionales(racional(BigInt(fraccion[1] ?? 0)), racional(BigInt(fraccion[2] ?? 0)));
  const partes = NUMERO.exec(texto);
  if (partes === null) return null;
  const [, entera = '', decimales = '', exponente = '0'] = partes;
  if (entera === '' && decimales === '') return null;
  const { num, den } = diez(Number(exponente) - decimales.length);
  return racional(BigInt(entera + decimales) * num, den);
}

/** Entiende `0,1`, `0.1`, `1e-3`, `1/3`, `-0`, `inf`, `NaN` y un patrón como `0x3F80 0000`. */
export function leerTexto(f: FormatoFlotante, texto: string): Texto | null {
  if (texto.length > LARGO_MAXIMO) return null;
  const limpio = texto.replace(/[\s_]/gu, '').replaceAll('−', '-');
  if (PATRON.test(limpio)) {
    const patron = BigInt(limpio);
    return patron === patronDe(patron, f.anchura) ? { clase: 'patron', patron } : null;
  }
  const signo = limpio.startsWith('-') ? 1 : 0;
  const cuerpo = limpio.replace(/^[+-]/u, '');
  if (/^(?:inf|infinity|infinito|∞)$/iu.test(cuerpo)) return { clase: 'infinito', signo };
  if (/^nan$/iu.test(cuerpo)) return { clase: 'nan', signo };
  const magnitud = magnitudDe(cuerpo);
  if (magnitud === null) return null;
  if (magnitud.num === 0n) return { clase: 'cero', signo };
  return { clase: 'numero', valor: signo === 1 ? { num: -magnitud.num, den: magnitud.den } : magnitud };
}

/** El patrón que se guarda al escribir un texto; `null` si no se entiende. */
export function patronDeTexto(f: FormatoFlotante, texto: string, modo: Modo = 'al-par'): bigint | null {
  const leido = leerTexto(f, texto);
  if (leido === null) return null;
  switch (leido.clase) {
    case 'numero':
      return redondear(f, leido.valor, modo);
    case 'patron':
      return leido.patron;
    case 'cero':
      return conSigno(f, leido.signo, 0n);
    case 'infinito':
      return conSigno(f, leido.signo, f.infinito);
    case 'nan':
      return conSigno(f, leido.signo, f.nan);
  }
}

/**
 * Las cifras del decimal más corto que vuelve al mismo número, y la potencia de diez de la primera.
 *
 * Vuelven a él los decimales que caen en su mitad del hueco, a un lado y al otro. En una potencia de dos el
 * hueco de abajo es la mitad de ancho, y por eso no basta con redondear el número a menos cifras.
 */
export function cifrasMasCortas(f: FormatoFlotante, magnitud: bigint): { cifras: bigint; exponente: number } {
  const { exponente: e, significando } = decodificar(f, magnitud);
  const primero = significando === 1n << BigInt(f.bitsFraccion) && e > f.eMin;
  // Todo en cuartos de hueco, para que las dos mitades sean enteros.
  const [centro, abajo, arriba] = [
    4n * significando,
    4n * significando - (primero ? 1n : 2n),
    4n * significando + 2n,
  ];
  const potencia = e - f.bitsFraccion - 2;
  const [num, den] = potencia >= 0 ? [1n << BigInt(potencia), 1n] : [1n, 1n << BigInt(-potencia)];
  const incluye = significando % 2n === 0n;
  const { exponente } = cifrasSignificativas({ num: centro * num, den }, 1);
  // Al redondear a una cifra, 9,6 pasa a 10: la primera cifra puede estar un lugar más abajo.
  const suya = diez(exponente);
  const alto = centro * num * suya.den >= suya.num * den ? exponente : exponente - 1;
  for (let unidad = alto; ; unidad -= 1) {
    const { num: n, den: d } = diez(unidad);
    const [valor, minimo, maximo, paso] = [centro * num * d, abajo * num * d, arriba * num * d, n * den];
    const suelo = valor / paso;
    const vuelve = (cifras: bigint): boolean => {
      const suyo = cifras * paso;
      return incluye ? suyo >= minimo && suyo <= maximo : suyo > minimo && suyo < maximo;
    };
    // El más cercano de los dos; si están a la misma distancia, el que acaba en cifra par.
    const doble = 2n * (valor - suelo * paso);
    const elDeArriba = doble > paso || (doble === paso && suelo % 2n === 1n);
    const orden = elDeArriba ? [suelo + 1n, suelo] : [suelo, suelo + 1n];
    const cifras = orden.find(vuelve);
    if (cifras !== undefined) return { cifras, exponente: unidad + cifras.toString().length - 1 };
  }
}

/** 10ᵉ como una fracción. */
const diez = (e: number): Racional =>
  e >= 0 ? { num: 10n ** BigInt(e), den: 1n } : { num: 1n, den: 10n ** BigInt(-e) };

/** «0,1», «16 777 216», «5 × 10⁻³²⁴»: el decimal con menos cifras que, al leerlo, vuelve al mismo patrón. */
export function masCorto(f: FormatoFlotante, patron: bigint): string {
  const { clase, signo } = decodificar(f, patron);
  const menos = signo === 1 ? '−' : '';
  if (clase === 'nan') return '`NaN`';
  if (clase === 'infinito') return signo === 1 ? '−∞' : '+∞';
  if (clase === 'cero') return `${menos}0`;
  const { cifras, exponente } = cifrasMasCortas(f, patron & ~f.bitSigno);
  return `${menos}${escribirCifras(cifras.toString().replace(/0+$/u, ''), exponente)}`;
}

/** Los enteros más largos se escriben con una potencia de diez. */
const ENTERO_LEGIBLE = 10n ** 21n;

/**
 * Cómo se enseña un número. Los enteros, enteros: el `float` 8 589 934 592 también se podría escribir
 * 8 589 935 000, porque no hay otro más cerca, y sería mentira. En los formatos pequeños, igual con los
 * decimales: el 0,1015625 de ocho bits se podría escribir 0,1 y se confundiría con lo que pidió el lector.
 */
export function legible(f: FormatoFlotante, patron: bigint): string {
  const valor = valorDe(f, patron);
  if (valor === null || valor.num === 0n) return masCorto(f, patron);
  const { num, den } = valor;
  if (den === 1n && num < ENTERO_LEGIBLE && num > -ENTERO_LEGIBLE) return decimal(num);
  const entero = f.anchura > 16 ? null : decimalCompleto(valor);
  return entero !== null && entero.length <= 16 ? entero : masCorto(f, patron);
}

/** Con notación científica solo si hace falta: por debajo de una millonésima o a partir de 10²¹. */
function escribirCifras(cifras: string, exponente: number): string {
  if (exponente < -7 || exponente >= 21) {
    const mantisa = cifras.length === 1 ? cifras : `${cifras.slice(0, 1)},${cifras.slice(1)}`;
    return mantisa === '1' ? potenciaDeDiez(exponente) : `${mantisa} × ${potenciaDeDiez(exponente)}`;
  }
  if (exponente < 0) return `0,${'0'.repeat(-exponente - 1)}${cifras}`;
  const entera = decimal(BigInt(cifras.slice(0, exponente + 1).padEnd(exponente + 1, '0')));
  const resto = cifras.slice(exponente + 1);
  return resto === '' ? entera : `${entera},${resto}`;
}

/** `0,1 + 0,2` frente a `0,3`: la distancia entre dos números, sin signo. */
export const distancia = (a: Racional, b: Racional): Racional =>
  compararRacionales(a, b) < 0
    ? racional(b.num * a.den - a.num * b.den, a.den * b.den)
    : racional(a.num * b.den - b.num * a.den, a.den * b.den);

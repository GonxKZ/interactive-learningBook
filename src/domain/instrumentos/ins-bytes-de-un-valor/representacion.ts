/**
 * Cómo se guarda un valor en memoria, en C y en x86-64: qué bytes ocupa, qué valor sale al leerlos con un
 * tipo y qué bits no cuentan.
 *
 * Los tamaños, la alineación y el orden de los bytes son los de esta máquina con Linux. La norma los deja a
 * la implementación.
 */

export type Escalar = 'bool' | 'char' | 'unsigned-char' | 'int' | 'float' | 'double';

export const MIDE: Readonly<Record<Escalar, number>> = {
  bool: 1,
  char: 1,
  'unsigned-char': 1,
  int: 4,
  float: 4,
  double: 8,
};

export interface Miembro {
  /** Vacío si el tipo es un solo escalar. */
  readonly nombre: string;
  readonly escalar: Escalar;
  /** En qué byte del objeto empieza. */
  readonly empieza: number;
}

export interface Tipo {
  readonly mide: number;
  readonly miembros: readonly Miembro[];
}

const redondearArriba = (numero: number, multiplo: number): number => Math.ceil(numero / multiplo) * multiplo;

/** Coloca los miembros en orden, cada uno en un múltiplo de su tamaño, y redondea el final al mayor. */
export function disponer(miembros: readonly Omit<Miembro, 'empieza'>[]): Tipo {
  let libre = 0;
  let alineacion = 1;
  const colocados = miembros.map((miembro) => {
    const mide = MIDE[miembro.escalar];
    const empieza = redondearArriba(libre, mide);
    libre = empieza + mide;
    alineacion = Math.max(alineacion, mide);
    return { ...miembro, empieza };
  });
  return { mide: redondearArriba(libre, alineacion), miembros: colocados };
}

const solo = (escalar: Escalar): Tipo => disponer([{ nombre: '', escalar }]);

export const TIPOS = {
  bool: solo('bool'),
  'unsigned-char': solo('unsigned-char'),
  int: solo('int'),
  float: solo('float'),
  double: solo('double'),
  particula: disponer([
    { nombre: 'color', escalar: 'char' },
    { nombre: 'x', escalar: 'int' },
  ]),
} as const;
export type IdTipo = keyof typeof TIPOS;

/** Los bytes que tiene cada sitio del instrumento: los del tipo más grande. */
export const BYTES_DE_SITIO = 8;

/** Guarda un valor por miembro, con el resto a cero. */
export function escribir(tipo: IdTipo, valores: readonly number[]): readonly number[] {
  const sitio = new Uint8Array(BYTES_DE_SITIO);
  const vista = new DataView(sitio.buffer);
  TIPOS[tipo].miembros.forEach(({ escalar, empieza }, lugar) => {
    const valor = valores[lugar] ?? 0;
    if (escalar === 'double') vista.setFloat64(empieza, valor, true);
    else if (escalar === 'float') vista.setFloat32(empieza, valor, true);
    else if (escalar === 'int') vista.setInt32(empieza, valor, true);
    else vista.setUint8(empieza, valor);
  });
  return [...sitio];
}

/** Lo que se lee en cada miembro; `null` si sus bytes no representan ningún valor de su tipo. */
export function leer(tipo: IdTipo, sitio: readonly number[]): readonly (number | null)[] {
  const vista = new DataView(
    Uint8Array.from({ length: BYTES_DE_SITIO }, (_, lugar) => sitio[lugar] ?? 0).buffer,
  );
  return TIPOS[tipo].miembros.map(({ escalar, empieza }) => {
    if (escalar === 'double') return vista.getFloat64(empieza, true);
    if (escalar === 'float') return vista.getFloat32(empieza, true);
    if (escalar === 'int') return vista.getInt32(empieza, true);
    if (escalar === 'char') return vista.getInt8(empieza);
    const byte = vista.getUint8(empieza);
    return escalar === 'bool' && byte > 1 ? null : byte;
  });
}

export type PapelDeUnBit = 'signo' | 'exponente' | 'fraccion' | 'valor' | 'relleno';

/** Para qué sirve un bit, contando el 0 como el que menos pesa de su byte. */
export function papelDelBit(tipo: IdTipo, byte: number, bit: number): PapelDeUnBit {
  const miembro = TIPOS[tipo].miembros.find(
    ({ escalar, empieza }) => byte >= empieza && byte < empieza + MIDE[escalar],
  );
  if (miembro === undefined) return 'relleno';
  const peso = (byte - miembro.empieza) * 8 + bit;
  const { escalar } = miembro;
  if (escalar === 'bool') return peso === 0 ? 'valor' : 'relleno';
  if (escalar === 'unsigned-char' || escalar === 'char') return 'valor';
  if (peso === MIDE[escalar] * 8 - 1) return 'signo';
  if (escalar === 'int') return 'valor';
  return peso >= (escalar === 'double' ? 52 : 23) ? 'exponente' : 'fraccion';
}

/** Lo que contesta `==`, miembro a miembro; `null` si alguno no tiene un valor que comparar. */
export function igualesSegunElTipo(tipo: IdTipo, a: readonly number[], b: readonly number[]): boolean | null {
  const deA = leer(tipo, a);
  const deB = leer(tipo, b);
  if (deA.includes(null) || deB.includes(null)) return null;
  return deA.every((valor, lugar) => valor === deB[lugar]);
}

/** Cuántas combinaciones de bytes se comparan iguales a esta, contándola a ella si lo es. */
export function representacionesIguales(tipo: IdTipo, sitio: readonly number[]): number {
  const { mide, miembros } = TIPOS[tipo];
  const ocupados = miembros.reduce((suma, { escalar }) => suma + MIDE[escalar], 0);
  const porMiembro = leer(tipo, sitio).map((valor, lugar): number => {
    if (valor === null || Number.isNaN(valor)) return 0;
    const escalar = miembros[lugar]?.escalar;
    return valor === 0 && (escalar === 'float' || escalar === 'double') ? 2 : 1;
  });
  return porMiembro.reduce((producto, veces) => producto * veces, 256 ** (mide - ocupados));
}

const SUPERINDICES = '⁰¹²³⁴⁵⁶⁷⁸⁹';
const elevado = (exponente: string): string =>
  exponente.replaceAll(/./gu, (signo) => (signo === '-' ? '⁻' : (SUPERINDICES[Number(signo)] ?? '')));

/** De cinco cifras en adelante, la norma de la RAE las separa de tres en tres con un espacio fino. */
const conGrupos = (cifras: string): string =>
  cifras.length < 5 ? cifras : cifras.replaceAll(/\B(?=(?:\d{3})+$)/gu, '\u202f');

/** Desde aquí, un número con decimales se escribe con potencias de diez: sus últimas cifras no son de fiar. */
const DEMASIADO_LARGO = 1e9;

/** El número más corto que, guardado otra vez con ese tipo, da el mismo. */
function masCorto(valor: number, escalar: Escalar): string {
  if (escalar === 'int') return String(valor);
  let corto = valor;
  if (escalar === 'float') {
    let cifras = 1;
    do {
      corto = Number(valor.toPrecision(cifras));
      cifras += 1;
    } while (Math.fround(corto) !== valor);
  }
  return corto >= DEMASIADO_LARGO ? corto.toExponential() : String(corto);
}

function escribirNumero(valor: number, escalar: Escalar): string {
  if (Number.isNaN(valor)) return '`NaN`';
  const signo = valor < 0 || Object.is(valor, -0) ? '−' : '';
  if (!Number.isFinite(valor)) return `${signo}infinito`;
  const [cifras = '', exponente] = masCorto(Math.abs(valor), escalar).split('e');
  const [entera = '', decimal] = cifras.split('.');
  const conComa = conGrupos(entera) + (decimal === undefined ? '' : `,${decimal}`);
  return `${signo}${conComa}${exponente === undefined ? '' : ` × 10${elevado(exponente.replace('+', ''))}`}`;
}

const SIN_VALOR = 'ningún valor';

function escribirValor(valor: number | null, escalar: Escalar): string {
  if (valor === null) return SIN_VALOR;
  if (escalar === 'bool') return valor === 1 ? 'true' : 'false';
  // Una letra se entiende sola. Un signo o una cifra se confundirían con el texto que los rodea.
  const letra = escalar === 'char' && valor > 0 ? String.fromCharCode(valor) : '';
  if (/^[A-Za-z]$/u.test(letra)) return letra;
  return escribirNumero(valor, escalar);
}

/** Lo que significan esos bytes leídos con ese tipo, como lo diría el libro. */
export function comoTexto(tipo: IdTipo, sitio: readonly number[]): string {
  const { miembros } = TIPOS[tipo];
  return leer(tipo, sitio)
    .map((valor, lugar) => {
      const { nombre = '', escalar = 'int' } = miembros[lugar] ?? {};
      return `${nombre} ${escribirValor(valor, escalar)}`.trim();
    })
    .join(', ');
}

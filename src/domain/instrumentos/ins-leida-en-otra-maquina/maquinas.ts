/**
 * La misma `struct` según la ABI de cuatro máquinas: cuánto mide cada tipo, dónde puede empezar y en qué orden van
 * sus bytes. `pruebas/structs-por-dentro/` compara estas cuentas con lo que compila Clang para cada una.
 */
export type IdMaquina = 'x86-64' | 'aarch64' | 'i386' | 's390x';
export type Tipo = 'char' | 'double' | 'long';
/** Qué byte va delante: el de menos peso (*little-endian*) o el de más (*big-endian*). */
export type Orden = 'pequeño' | 'grande';

export interface Maquina {
  readonly id: IdMaquina;
  readonly nombre: string;
  readonly orden: Orden;
  readonly tipos: Readonly<Record<Tipo, { readonly bytes: number; readonly alineacion: number }>>;
}

const LETRA = { bytes: 1, alineacion: 1 } as const;
const OCHO = { bytes: 8, alineacion: 8 } as const;
const DE_64 = { char: LETRA, double: OCHO, long: OCHO } as const;

export const MAQUINAS: Readonly<Record<IdMaquina, Maquina>> = {
  'x86-64': { id: 'x86-64', nombre: 'x86-64', orden: 'pequeño', tipos: DE_64 },
  aarch64: { id: 'aarch64', nombre: 'AArch64', orden: 'pequeño', tipos: DE_64 },
  i386: {
    id: 'i386',
    nombre: 'x86 de 32 bits',
    orden: 'pequeño',
    tipos: { char: LETRA, double: { bytes: 8, alineacion: 4 }, long: { bytes: 4, alineacion: 4 } },
  },
  s390x: { id: 's390x', nombre: 's390x', orden: 'grande', tipos: DE_64 },
};

export type Miembro = 'color' | 'x' | 'id';
/** En el orden en que se declaran. */
export const MIEMBROS: readonly { readonly nombre: Miembro; readonly tipo: Tipo }[] = [
  { nombre: 'color', tipo: 'char' },
  { nombre: 'x', tipo: 'double' },
  { nombre: 'id', tipo: 'long' },
];

/** `long` va escrito con cifras, porque en JavaScript un número no llega a 64 bits sin redondear. */
export type Valor =
  | { readonly tipo: 'char' | 'double'; readonly valor: number }
  | { readonly tipo: 'long'; readonly valor: string };

export const PUNTO: Readonly<Record<Miembro, Valor>> = {
  color: { tipo: 'char', valor: 'r'.charCodeAt(0) },
  x: { tipo: 'double', valor: 1.5 },
  id: { tipo: 'long', valor: '258' },
};

export interface Tramo {
  /** `null` si es relleno. */
  readonly miembro: Miembro | null;
  readonly desde: number;
  readonly bytes: number;
}

export interface Disposicion {
  readonly tramos: readonly Tramo[];
  readonly bytes: number;
}

const haciaArriba = (n: number, multiplo: number): number => Math.ceil(n / multiplo) * multiplo;

/** Cada miembro en el primer sitio libre que respete su alineación, y el total, múltiplo de la mayor. */
export function disposicionDe({ tipos }: Pick<Maquina, 'tipos'>): Disposicion {
  const tramos: Tramo[] = [];
  let libre = 0;
  const llegarA = (desde: number): void => {
    if (desde > libre) tramos.push({ miembro: null, desde: libre, bytes: desde - libre });
    libre = desde;
  };
  for (const { nombre, tipo } of MIEMBROS) {
    const { bytes, alineacion } = tipos[tipo];
    llegarA(haciaArriba(libre, alineacion));
    tramos.push({ miembro: nombre, desde: libre, bytes });
    libre += bytes;
  }
  llegarA(haciaArriba(libre, Math.max(...MIEMBROS.map(({ tipo }) => tipos[tipo].alineacion))));
  return { tramos, bytes: libre };
}

/** El formato que escribe `portatil.c`: los tres campos seguidos, los enteros con 8 bytes y el de menos peso delante. */
export const enElFormato: Disposicion = {
  tramos: [
    { miembro: 'color', desde: 0, bytes: 1 },
    { miembro: 'x', desde: 1, bytes: 8 },
    { miembro: 'id', desde: 9, bytes: 8 },
  ],
  bytes: 17,
};
export const ORDEN_DEL_FORMATO: Orden = 'pequeño';

const BYTES_DE_UN_DOUBLE = 8;

/** Los de un entero se quedan en los `cuantos` de menos peso, como al convertir a un tipo más pequeño. */
export function bytesDe(valor: Valor, cuantos: number, orden: Orden): readonly number[] {
  const vista = new DataView(new ArrayBuffer(BYTES_DE_UN_DOUBLE));
  if (valor.tipo === 'double') vista.setFloat64(0, valor.valor, true);
  else vista.setBigInt64(0, BigInt(valor.valor), true);
  const pequeno = [...new Uint8Array(vista.buffer)].slice(0, cuantos);
  return orden === 'pequeño' ? pequeno : pequeno.reverse();
}

export function leerDe(bytes: readonly number[], tipo: Tipo, orden: Orden): Valor {
  const pequeno = orden === 'pequeño' ? bytes : [...bytes].reverse();
  if (tipo === 'char') return { tipo, valor: pequeno[0] ?? 0 };
  const vista = new DataView(new ArrayBuffer(BYTES_DE_UN_DOUBLE));
  pequeno.forEach((byte, i) => {
    vista.setUint8(i, byte);
  });
  if (tipo === 'double') return { tipo, valor: vista.getFloat64(0, true) };
  const valor =
    bytes.length === BYTES_DE_UN_DOUBLE ? vista.getBigInt64(0, true) : BigInt(vista.getInt32(0, true));
  return { tipo, valor: String(valor) };
}

export const valeLoMismo = (uno: Valor, otro: Valor): boolean =>
  uno.tipo === otro.tipo && Object.is(uno.valor, otro.valor);

const CIFRAS_ARRIBA = '⁰¹²³⁴⁵⁶⁷⁸⁹';
const arriba = (n: number): string =>
  String(n)
    .replace('-', '⁻')
    .replace(/\d/gu, (cifra) => CIFRAS_ARRIBA.charAt(Number(cifra)));

function decirDouble(n: number): string {
  if (n === 0) return '0';
  if (!Number.isFinite(n)) return Number.isNaN(n) ? 'NaN' : 'infinito';
  const [mantisa = '', exponente = '0'] = n.toExponential(2).split('e');
  const corta = String(Number(mantisa)).replace('.', ',');
  const lejos = Math.abs(Number(exponente)) > 6;
  return lejos
    ? `${corta} · 10${arriba(Number(exponente))}`
    : String(Number(n.toPrecision(6))).replace('.', ',');
}

export function decir(valor: Valor): string {
  if (valor.tipo === 'double') return decirDouble(valor.valor);
  if (valor.tipo === 'long')
    return valor.valor.replace('-', '').length > 4
      ? valor.valor.replace(/\B(?=(?:\d{3})+$)/gu, '\u202f')
      : valor.valor;
  return valor.valor > 32 && valor.valor < 127
    ? `\`${String.fromCharCode(valor.valor)}\``
    : `el byte \`${valor.valor.toString(16).padStart(2, '0')}\``;
}

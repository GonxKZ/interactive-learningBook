/** Unos bytes leídos como enteros y como números con decimales, en los dos órdenes. */
import { enteroLeido } from '#dominio/texto/numeros.ts';

export const ORDENES = ['little', 'big'] as const;
export type Orden = (typeof ORDENES)[number];

export const TIPOS = ['u8', 'u16', 'u32', 'u64', 'f32', 'f64'] as const;
export type TipoDeNumero = (typeof TIPOS)[number];

export const TAMANOS: Readonly<Record<TipoDeNumero, number>> = {
  u8: 1,
  u16: 2,
  u32: 4,
  u64: 8,
  f32: 4,
  f64: 8,
};

export interface NumeroLeido {
  readonly valor: string;
  /** Lo que valen los mismos bits en complemento a dos, si es distinto. */
  readonly conSigno: string | null;
}

const SUPERINDICES = '⁰¹²³⁴⁵⁶⁷⁸⁹';
const elevado = (exponente: number): string =>
  `${exponente < 0 ? '⁻' : ''}${Array.from(String(Math.abs(exponente)), (cifra) => SUPERINDICES[Number(cifra)] ?? '').join('')}`;

const separar = (cifras: string): string =>
  cifras.length < 5 ? cifras : cifras.replace(/(?<=\d)(?=(?:\d{3})+$)/gu, '\u202F');

const enteroEscrito = (n: bigint): string => (n < 0n ? `−${separar(String(-n))}` : separar(String(n)));

/** «97,52», «2,7 · 10²⁰». `cifras` son las que hacen falta para que el número no se confunda con otro. */
export function enDecimal(n: number, cifras: number): string {
  if (Number.isNaN(n)) return 'no es un número';
  const signo = n < 0 || Object.is(n, -0) ? '−' : '';
  const tamano = Math.abs(n);
  if (tamano === Infinity) return `${signo}infinito`;
  const corto = Number(tamano.toPrecision(cifras));
  if (corto !== 0 && (corto >= 1e16 || corto < 1e-3)) {
    const [mantisa = '', exponente = ''] = corto.toExponential().split('e');
    return `${signo}${mantisa.replace('.', ',')} · 10${elevado(Number(exponente))}`;
  }
  const [entera = '', decimales] = String(corto).split('.');
  return `${signo}${separar(entera)}${decimales === undefined ? '' : `,${decimales}`}`;
}

export const enHexadecimal = (byte: number): string => byte.toString(16).padStart(2, '0');

const deMenosAMas = (bytes: readonly number[], orden: Orden): readonly number[] =>
  orden === 'little' ? bytes : bytes.toReversed();

export function enteroDe(bytes: readonly number[], orden: Orden): bigint {
  return deMenosAMas(bytes, orden).reduceRight((valor, byte) => valor * 256n + BigInt(byte), 0n);
}

/** Las cifras más cortas que, leídas de vuelta en 32 bits, dan el mismo número. */
function cifrasDeFloat(n: number): number {
  let cifras = 1;
  while (cifras < 9 && Math.fround(Number(n.toPrecision(cifras))) !== n) cifras += 1;
  return cifras;
}

export function leerNumero(bytes: readonly number[], como: TipoDeNumero, orden: Orden): NumeroLeido {
  if (como === 'f32' || como === 'f64') {
    const vista = new DataView(Uint8Array.from(bytes).buffer);
    const little = orden === 'little';
    if (como === 'f64') return { valor: enDecimal(vista.getFloat64(0, little), 17), conSigno: null };
    const corto = vista.getFloat32(0, little);
    return { valor: enDecimal(corto, cifrasDeFloat(corto)), conSigno: null };
  }
  const entero = enteroDe(bytes, orden);
  const casos = 256n ** BigInt(bytes.length);
  return {
    valor: enteroEscrito(entero),
    conSigno: entero * 2n >= casos ? enteroEscrito(entero - casos) : null,
  };
}

/**
 * Un número tal como lo escribe una persona, que es como lo escribe `enDecimal`: «1 634», «−97,5», «2,7 · 10²⁰». Vale
 * también «2.7e20». `null` si no es un número. Un entero sale con todas sus cifras, aunque pase de 2⁵³.
 */
export function numeroLeido(texto: string, como: TipoDeNumero): number | bigint | null {
  // El cero negativo solo existe en los números con decimales.
  const entero = como === 'f32' || como === 'f64' ? null : enteroLeido(texto);
  if (entero !== null) return entero;
  const llano = texto
    .replaceAll(/\s/gu, '')
    .replaceAll('−', '-')
    .replace(',', '.')
    .replace(
      /·10(⁻?)([⁰¹²³⁴⁵⁶⁷⁸⁹]+)$/u,
      (_, signo: string, cifras: string) =>
        `e${signo === '' ? '' : '-'}${Array.from(cifras, (cifra) => SUPERINDICES.indexOf(cifra)).join('')}`,
    );
  return /^[+-]?(?:\d+\.?\d*|\.\d+)(?:e[+-]?\d+)?$/iu.test(llano) ? Number(llano) : null;
}

/** «80», «9 007 199 254 740 993»: el número que se ha pedido guardar. */
export const loPedido = (n: number | bigint): string =>
  typeof n === 'bigint' ? enteroEscrito(n) : enDecimal(n, 17);

/** Los bytes de un número, o `null` si no cabe en ese tipo. */
export function bytesDeNumero(
  n: number | bigint,
  como: TipoDeNumero,
  orden: Orden,
): readonly number[] | null {
  const tamano = TAMANOS[como];
  if (como === 'f32' || como === 'f64') {
    const vista = new DataView(new ArrayBuffer(tamano));
    if (como === 'f64') vista.setFloat64(0, Number(n), true);
    else vista.setFloat32(0, Number(n), true);
    return deMenosAMas([...new Uint8Array(vista.buffer)], orden);
  }
  const casos = 256n ** BigInt(tamano);
  if (typeof n === 'number' && !Number.isInteger(n)) return null;
  const entero = BigInt(n);
  if (entero >= casos || entero * 2n < -casos) return null;
  const patron = (entero + casos) % casos;
  const bytes = Array.from({ length: tamano }, (_, lugar) => Number((patron / 256n ** BigInt(lugar)) % 256n));
  return deMenosAMas(bytes, orden);
}

/** Por cuánto se multiplica el byte de un lugar: «256²». */
export function pesoDeByte(lugar: number, cuantos: number, orden: Orden): string {
  const exponente = orden === 'little' ? lugar : cuantos - 1 - lugar;
  if (exponente === 0) return '1';
  return exponente === 1 ? '256' : `256${elevado(exponente)}`;
}

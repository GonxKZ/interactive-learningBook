/** Los tipos con los que se puede escribir y leer en la tira, y cómo se leen unos bits con cada uno. */
import { decimal, leer, leerLiteral, mascara, maximo, minimo, patronDe, type Signo } from '../comun/bits.ts';
import { FORMATOS, legible, patronDeTexto, type FormatoFlotante } from '../comun/flotante.ts';

export const TIPOS = [
  'uint8_t',
  'int8_t',
  'uint16_t',
  'int16_t',
  'uint32_t',
  'int32_t',
  'uint64_t',
  'int64_t',
  'float',
  'double',
] as const;
export type Tipo = (typeof TIPOS)[number];

interface FichaDeTipo {
  readonly bytes: 1 | 2 | 4 | 8;
  readonly como: Signo | FormatoFlotante;
}

const FICHAS: Readonly<Record<Tipo, FichaDeTipo>> = {
  uint8_t: { bytes: 1, como: 'sin-signo' },
  int8_t: { bytes: 1, como: 'con-signo' },
  uint16_t: { bytes: 2, como: 'sin-signo' },
  int16_t: { bytes: 2, como: 'con-signo' },
  uint32_t: { bytes: 4, como: 'sin-signo' },
  int32_t: { bytes: 4, como: 'con-signo' },
  uint64_t: { bytes: 8, como: 'sin-signo' },
  int64_t: { bytes: 8, como: 'con-signo' },
  float: { bytes: 4, como: FORMATOS.binary32 },
  double: { bytes: 8, como: FORMATOS.binary64 },
};

/** Cuántos bytes ocupa. En x86-64 es también su alineación. */
export const bytesDe = (tipo: Tipo): number => FICHAS[tipo].bytes;
export const bitsDe = (tipo: Tipo): number => 8 * bytesDe(tipo);

/** Un entero, con signo o sin él, o el formato de coma flotante. */
export const comoSeLee = (tipo: Tipo): Signo | FormatoFlotante => FICHAS[tipo].como;

/** `uint8_t` e `int8_t` son `unsigned char` y `signed char` con otro nombre. */
export const esDeCaracteres = (tipo: Tipo): boolean => bytesDe(tipo) === 1;

/** Si es un entero sin signo de más de un byte, los que se pueden pasar al orden de red o armar a mano. */
export const esEnteroSinSigno = (tipo: Tipo): boolean =>
  FICHAS[tipo].como === 'sin-signo' && !esDeCaracteres(tipo);

/** El mismo tipo, o el mismo entero con signo en uno y sin él en el otro. */
export const soloCambiaElSigno = (a: Tipo, b: Tipo): boolean => a.replace(/^u/u, '') === b.replace(/^u/u, '');

/** Lo que vale un patrón leído con ese tipo, escrito como en el libro. */
export function valorEscrito(tipo: Tipo, patron: bigint): string {
  const { como } = FICHAS[tipo];
  return typeof como === 'string' ? decimal(leer(patron, bitsDe(tipo), como)) : legible(como, patron);
}

/** Los bits que guarda una variable de ese tipo al escribir un texto; `null` si no se entiende o no cabe. */
export function patronEscrito(tipo: Tipo, texto: string): bigint | null {
  const { como } = FICHAS[tipo];
  if (typeof como !== 'string') return patronDeTexto(como, texto);
  const valor = leerLiteral(texto);
  if (valor === null) return null;
  const bits = bitsDe(tipo);
  // En hexadecimal o en binario se escriben bits: valen todos los que quepan, tenga signo el tipo o no.
  if (/^0[xb]/iu.test(texto.trim())) return valor <= mascara(bits) ? valor : null;
  return valor >= minimo(bits, como) && valor <= maximo(bits, como) ? patronDe(valor, bits) : null;
}

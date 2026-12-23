/** Un trozo de disco con dos líneas de un directorio, y las maneras de recorrerlo en B y en C. */

/** Cada línea son dos bytes con un número y catorce con un nombre. Los números empiezan por el byte bajo. */
function linea(inodo: number, nombre: string): readonly number[] {
  const letras = Array.from({ length: 14 }, (_, cual) => nombre.codePointAt(cual) ?? 0);
  return [inodo % 256, Math.floor(inodo / 256), ...letras];
}

export const BYTES: readonly number[] = [...linea(42, 'notas'), ...linea(300, 'borrador')];

export type Manera = 'b-palabra' | 'b-letra' | 'char' | 'short' | 'int' | 'entrada';

/** Una de las cosas que hay que hacer para leer un elemento y pasar al siguiente. */
export type Operacion = 'reparte' | 'escala' | 'lee' | 'separa' | 'avanza';

interface Modo {
  readonly titulo: string;
  readonly declaracion: string;
  /** Lo que le suma al puntero sumarle 1, en lo que mida el puntero. */
  readonly salto: number;
  /** Los bytes que ocupa lo que se lee. */
  readonly ocupa: number;
  readonly operaciones: readonly Operacion[];
}

export const MODOS: Readonly<Record<Manera, Modo>> = {
  'b-palabra': {
    titulo: 'B, palabra a palabra',
    declaracion: 'auto p;',
    salto: 1,
    ocupa: 2,
    operaciones: ['escala', 'lee', 'avanza'],
  },
  'b-letra': {
    titulo: 'B, letra a letra',
    declaracion: 'auto p, i;',
    salto: 1,
    ocupa: 1,
    operaciones: ['reparte', 'escala', 'lee', 'separa', 'avanza'],
  },
  char: {
    titulo: 'C, con un puntero a `char`',
    declaracion: 'char *p;',
    salto: 1,
    ocupa: 1,
    operaciones: ['lee', 'avanza'],
  },
  short: {
    titulo: 'C, con un puntero a `short`',
    declaracion: 'short *p;',
    salto: 2,
    ocupa: 2,
    operaciones: ['lee', 'avanza'],
  },
  int: {
    titulo: 'C, con un puntero a `int`',
    declaracion: 'int *p;',
    salto: 4,
    ocupa: 4,
    operaciones: ['lee', 'avanza'],
  },
  entrada: {
    titulo: 'C, con un puntero a una estructura',
    declaracion: 'struct entrada *p;',
    salto: 16,
    ocupa: 16,
    operaciones: ['lee', 'avanza'],
  },
};

export const esDeB = (manera: Manera): boolean => manera === 'b-palabra' || manera === 'b-letra';

/** El número que hay en unos bytes seguidos, con el bajo primero. */
export const numeroEn = (desde: number, cuantos: number): number =>
  BYTES.slice(desde, desde + cuantos).reduce((suma, byte, cual) => suma + byte * 256 ** cual, 0);

/** El 42 es un asterisco, y en el texto de una pieza uno suelto se escribe con la barra delante. */
export const letraDe = (byte: number): string => {
  if (byte < 0x20 || byte >= 0x7f) return String(byte);
  return byte === 0x2a ? '«\\*»' : `«${String.fromCodePoint(byte)}»`;
};

/** Lo que se lee, dicho como lo entiende quien lo lee. */
export function leidoEn(manera: Manera, byte: number): string {
  if (manera === 'char' || manera === 'b-letra') return letraDe(BYTES[byte] ?? 0);
  if (manera !== 'entrada') return String(numeroEn(byte, MODOS[manera].ocupa));
  const letras = BYTES.slice(byte + 2, byte + 16).filter((letra) => letra !== 0);
  return `el ${numeroEn(byte, 2)}, «${String.fromCodePoint(...letras)}»`;
}

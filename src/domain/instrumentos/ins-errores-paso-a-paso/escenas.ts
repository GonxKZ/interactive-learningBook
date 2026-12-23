/** Los programas con los que se abre el instrumento. Los del capítulo, reducidos a lo que toca la memoria. */
import type { Entorno } from './glibc.ts';
import { apuntar, copiar, imprimir, liberar, pedir } from './programa.ts';
import type { Instruccion, Programa } from './programa.ts';

/**
 * Un proceso como cualquier otro. La dirección es la que da Linux al montón de un programa cuando se apaga
 * la aleatorización, y la clave, la que sacó glibc en una ejecución. En otra, los dos serían distintos.
 */
export const ENTORNO: Entorno = { base: 0x555555559000, clave: 0x176bb52ed13bfa1cn };

export type IdEscena =
  'el-apodo' | 'saldo-ajeno' | 'otro-dueno' | 'dos-veces' | 'lo-que-dejo-el-anterior' | 'libre';

export interface Escena {
  readonly id: IdEscena;
  readonly titulo: string;
  /** Qué hacer y qué mirar. */
  readonly invitacion: string;
  readonly programa: Programa;
  /** Los pasos que se imprimen en papel. */
  readonly fotogramas: readonly number[];
  /** El mismo programa con una sola cosa distinta, y cómo se llama cada historia. */
  readonly contra?: { readonly rotulos: readonly [string, string]; readonly programa: Programa };
}

/** El mismo programa con otra instrucción en esa línea. */
const cambiarLinea = (programa: Programa, linea: number, nueva: Instruccion): Programa =>
  programa.with(linea - 1, nueva);

const APODO: Programa = [
  pedir('apodo', 24),
  pedir('lema', 24),
  copiar('apodo', 'Reina de los Siete Mares'),
  copiar('lema', 'Siempre a tope'),
  liberar('lema'),
  liberar('apodo'),
];

const SALDO: Programa = [
  pedir('apodo', 24),
  pedir('lema', 24),
  pedir('saldo', 24),
  copiar('saldo', '1000 monedas'),
  copiar('apodo', 'Reinas de los Siete Mares'),
  liberar('lema'),
  pedir('aviso', 100),
  copiar('aviso', 'Has ganado el torneo de primavera del reino.'),
  imprimir('saldo'),
];

const CAMARA: Programa = [
  pedir('siete', 24),
  copiar('siete', 'la 7 está en 10, 20'),
  apuntar('seguida', 'siete'),
  imprimir('seguida'),
  liberar('siete'),
  pedir('ocho', 24),
  copiar('ocho', 'la 8 está en 300'),
  imprimir('seguida'),
  copiar('seguida', 'ups'),
  imprimir('ocho'),
];

const DOS_VECES: Programa = [
  pedir('nota', 24),
  liberar('nota'),
  pedir('clave', 24),
  copiar('clave', 'abracadabra'),
  liberar('nota'),
  pedir('chiste', 24),
  copiar('chiste', 'van dos y se cae'),
  imprimir('clave'),
];

const RESTOS: Programa = [
  pedir('datos', 40),
  copiar('datos', 'usuario: ana, clave: abracadabra'),
  liberar('datos'),
  pedir('nota', 40),
  imprimir('nota'),
];

export const ESCENAS: readonly [Escena, ...Escena[]] = [
  {
    id: 'el-apodo',
    titulo: 'Un apodo que no cabe',
    invitacion:
      'Cambia el apodo y mira qué bytes caen en la cabecera de `lema`. La falta es siempre la misma, y el final depende de esos bytes.',
    programa: APODO,
    fotogramas: [3, 5],
    contra: {
      rotulos: ['Con 24 letras', 'Con 25'],
      programa: cambiarLinea(APODO, 3, copiar('apodo', 'Reinas de los Siete Mares')),
    },
  },
  {
    id: 'saldo-ajeno',
    titulo: 'Un bloque en la lista equivocada',
    invitacion:
      'Fíjate en qué lista acaba el bloque de `lema` al liberarlo y en quién se lo lleva después. El saldo cambia dos instrucciones más tarde.',
    programa: SALDO,
    fotogramas: [5, 6, 7, 8],
    contra: {
      rotulos: ['Con 25 letras', 'Con 22'],
      programa: cambiarLinea(SALDO, 5, copiar('apodo', 'Rey de los Siete Mares')),
    },
  },
  {
    id: 'otro-dueno',
    titulo: 'El bloque cambia de dueño',
    invitacion:
      'Hay dos punteros a la partícula 7 y solo uno se entera de que ha muerto. Compara la dirección que recibe `ocho` con la que guarda `seguida`.',
    programa: CAMARA,
    fotogramas: [5, 6, 9],
    contra: {
      rotulos: ['La 8 pide el mismo tamaño', 'La 8 pide otro tamaño'],
      programa: cambiarLinea(CAMARA, 6, pedir('ocho', 40)),
    },
  },
  {
    id: 'dos-veces',
    titulo: 'El segundo free',
    invitacion:
      'Mira los bytes 8 a 15 del bloque cada vez que cambia de manos. Quita las líneas 3, 4 y 8, las que nombran `clave`, y glibc detectará la segunda liberación.',
    programa: DOS_VECES,
    fotogramas: [2, 3, 5, 7],
    contra: {
      rotulos: ['Alguien pide el bloque en medio', 'Nadie pide nada en medio'],
      programa: [pedir('nota', 24), liberar('nota'), liberar('nota')],
    },
  },
  {
    id: 'lo-que-dejo-el-anterior',
    titulo: 'Un bloque que llega con restos',
    invitacion:
      'Para después del segundo `malloc` y lee lo que hay en `nota`, donde nadie ha escrito todavía. Los 16 primeros bytes los ha usado `free`.',
    programa: RESTOS,
    fotogramas: [2, 3, 4],
    contra: {
      rotulos: ['La nota pide lo mismo', 'La nota pide más'],
      programa: cambiarLinea(RESTOS, 4, pedir('nota', 100)),
    },
  },
  {
    id: 'libre',
    titulo: 'Libre',
    invitacion:
      'Este programa está bien. Cambia de sitio las instrucciones hasta que `puts(a)` enseñe lo que escribió `b`. También puedes quitar alguna o cambiar los tamaños.',
    programa: [
      pedir('a', 24),
      copiar('a', 'hola'),
      pedir('b', 24),
      copiar('b', 'abracadabra'),
      imprimir('a'),
      liberar('a'),
    ],
    fotogramas: [4, 6],
  },
];

export function escena(id: IdEscena): Escena {
  return ESCENAS.find((candidata) => candidata.id === id) ?? ESCENAS[0];
}

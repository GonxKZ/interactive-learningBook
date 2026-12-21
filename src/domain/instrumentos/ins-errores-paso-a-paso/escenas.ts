/** Los programas con los que se abre el instrumento. Los del capítulo, reducidos a lo que toca la memoria. */
import type { Entorno } from './glibc.ts';
import { apuntar, copiar, imprimir, liberar, pedir } from './programa.ts';
import type { Programa } from './programa.ts';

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
}

export const ESCENAS: readonly [Escena, ...Escena[]] = [
  {
    id: 'el-apodo',
    titulo: 'Un apodo que no cabe',
    invitacion:
      'Cambia el apodo y mira qué bytes caen en la cabecera de `lema`. La falta es siempre la misma, y el final depende de esos bytes.',
    programa: [
      pedir('apodo', 24),
      pedir('lema', 24),
      copiar('apodo', 'Reina de los Siete Mares'),
      copiar('lema', 'Siempre a tope'),
      liberar('lema'),
      liberar('apodo'),
    ],
  },
  {
    id: 'saldo-ajeno',
    titulo: 'Un bloque en la lista equivocada',
    invitacion:
      'Fíjate en qué lista acaba el bloque de `lema` al liberarlo y en quién se lo lleva después. El saldo cambia dos instrucciones más tarde.',
    programa: [
      pedir('apodo', 24),
      pedir('lema', 24),
      pedir('saldo', 24),
      copiar('saldo', '1000 monedas'),
      copiar('apodo', 'Reinas de los Siete Mares'),
      liberar('lema'),
      pedir('aviso', 100),
      copiar('aviso', 'Has ganado el torneo de primavera del reino.'),
      imprimir('saldo'),
    ],
  },
  {
    id: 'otro-dueno',
    titulo: 'El bloque cambia de dueño',
    invitacion:
      'Hay dos punteros a la partícula 7 y solo uno se entera de que ha muerto. Compara la dirección que recibe `ocho` con la que guarda `seguida`.',
    programa: [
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
    ],
  },
  {
    id: 'dos-veces',
    titulo: 'El segundo free',
    invitacion:
      'Mira los bytes 8 a 15 del bloque cada vez que cambia de manos. Quita el `malloc` de `clave` y glibc detectará la segunda liberación.',
    programa: [
      pedir('nota', 24),
      liberar('nota'),
      pedir('clave', 24),
      copiar('clave', 'abracadabra'),
      liberar('nota'),
      pedir('chiste', 24),
      copiar('chiste', 'van dos y se cae'),
      imprimir('clave'),
    ],
  },
  {
    id: 'lo-que-dejo-el-anterior',
    titulo: 'Un bloque que llega con restos',
    invitacion:
      'Para después del segundo `malloc` y lee lo que hay en `nota`, donde nadie ha escrito todavía. Los 16 primeros bytes los ha usado `free`.',
    programa: [
      pedir('datos', 40),
      copiar('datos', 'usuario: ana, clave: abracadabra'),
      liberar('datos'),
      pedir('nota', 40),
      imprimir('nota'),
    ],
  },
  {
    id: 'libre',
    titulo: 'Libre',
    invitacion:
      'Cambia de sitio las instrucciones, quita alguna o cambia los tamaños. Busca un orden en el que `puts(a)` enseñe lo que escribió `b`.',
    programa: [
      pedir('a', 24),
      copiar('a', 'hola'),
      liberar('a'),
      pedir('b', 24),
      copiar('b', 'abracadabra'),
      imprimir('a'),
    ],
  },
];

export function escena(id: IdEscena): Escena {
  return ESCENAS.find((candidata) => candidata.id === id) ?? ESCENAS[0];
}

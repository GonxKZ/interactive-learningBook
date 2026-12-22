/**
 * El índice de nombres ya leído. Guarda los nombres como fichas, que es lo que compara el motor, y solo
 * junta las letras de lo que se va a enseñar: de veinte mil nombres, una pulsación enseña unas decenas.
 */
import type { ClaseDeElemento, Elemento } from '#dominio/conexiones/conexiones.ts';
import { COSTUMBRES, MARCA, PRIMERA_DEL_VOCABULARIO, juntar } from './fichas.ts';
import type { Vocablos } from './fichas.ts';
import { palabrasDe, plegar } from './texto.ts';
import type { Palabra } from './texto.ts';

/**
 * Cómo sale el identificador del título: como el que pone Astro a un titular, como el que se escribe a mano,
 * o (desde `aparte` + 1) con esas primeras palabras. `aparte` es que no sale del título y va escrito.
 */
export const REGLA = { comoTitular: 0, aMano: 1, aparte: 2 } as const;

/** El identificador que da una regla, o `null` si es de los que van aparte. */
export function idDelTitulo(regla: number, titulo: string): string | null {
  if (regla === REGLA.aparte) return null;
  if (regla === REGLA.comoTitular) {
    return titulo
      .toLowerCase()
      .replace(/[^\p{L}\p{M}\p{N}\s_-]/gu, '')
      .replace(/\s/gu, '-');
  }
  const palabras = plegar(titulo)
    .split(/[^a-z0-9]+/u)
    .filter((palabra) => palabra !== '');
  return (regla === REGLA.aMano ? palabras : palabras.slice(0, regla - REGLA.aparte)).join('-');
}

/** Textos seguidos: el que hace `n` va de `inicios[n]` a `inicios[n + 1]`. */
export interface Textos {
  readonly fichas: Uint32Array;
  readonly inicios: Uint32Array;
  /** Posición en `COSTUMBRES`. */
  readonly costumbres: Uint8Array;
}

/** Textos seguidos que son una lista: los otros nombres o los datos de una entrada. */
export interface Rango {
  readonly desde: number;
  readonly cuantos: number;
}

/** Una entrada. Los números que no se explican son de textos. */
export interface Fila {
  readonly clase: ClaseDeElemento;
  /** Cómo empiezan todos los identificadores de su grupo. */
  readonly prefijo: string;
  readonly regla: number;
  /** El identificador, si va aparte. */
  readonly id: number;
  /** Posición de la entrada que la contiene, o -1. */
  readonly padre: number;
  readonly titulo: number;
  readonly alias: Rango;
  readonly datos: Rango;
  readonly contexto: number;
  /** Posiciones de los términos que explica. */
  readonly explica: readonly number[];
}

export interface Indice {
  readonly filas: readonly Fila[];
  readonly textos: Textos;
  /** Palabras y signos; el que hace `n` es la ficha `PRIMERA_DEL_VOCABULARIO + n`. */
  readonly vocablos: readonly string[];
  /** La palabra que es cada vocablo, ya leída, o `null` si son signos. */
  readonly palabras: readonly (Palabra | null)[];
  readonly texto: (cual: number) => string;
  readonly elemento: (posicion: number) => Elemento;
  readonly contexto: (posicion: number) => string;
}

export function crearIndice(filas: readonly Fila[], textos: Textos, vocablos: readonly string[]): Indice {
  const palabras = vocablos.map((vocablo) => palabrasDe(vocablo)[0] ?? null);
  const vocabulario: Vocablos = {
    texto: (ficha) => vocablos[ficha - PRIMERA_DEL_VOCABULARIO] ?? '',
    esPalabra: (ficha) => (palabras[ficha - PRIMERA_DEL_VOCABULARIO] ?? null) !== null,
  };
  const conHuecos = (cual: number, hueco: (marca: number) => string): string =>
    juntar(
      textos.fichas.subarray(textos.inicios[cual], textos.inicios[cual + 1]),
      COSTUMBRES[textos.costumbres[cual] ?? 0] ?? 'tal-cual',
      vocabulario,
      hueco,
    );
  const texto = (cual: number): string => conHuecos(cual, () => '');
  const nombre = ({ regla, titulo, id, prefijo, padre }: Fila): string => {
    const fuera = filas[padre];
    const local = `${prefijo}${idDelTitulo(regla, texto(titulo)) ?? texto(id)}`;
    return fuera === undefined ? local : `${nombre(fuera)}#${local}`;
  };
  const enRango = ({ desde, cuantos }: Rango): readonly string[] =>
    Array.from({ length: cuantos }, (_, cual) => texto(desde + cual));
  return {
    filas,
    textos,
    vocablos,
    palabras,
    texto,
    elemento(posicion) {
      const fila = filaEn(filas, posicion);
      return `${fila.clase}:${nombre(fila)}`;
    },
    contexto(posicion) {
      const fila = filaEn(filas, posicion);
      const padre = filas[fila.padre];
      return conHuecos(fila.contexto, (marca) => {
        switch (marca) {
          case MARCA.tituloDelPadre:
            return padre === undefined ? '' : texto(padre.titulo);
          case MARCA.aliasDelPadre:
            return padre === undefined ? '' : texto(padre.alias.desde);
          case MARCA.alias:
            return texto(fila.alias.desde);
          case MARCA.datos:
            return enRango(fila.datos).join(SEPARADOR_DE_DATOS);
          default:
            return enRango(fila.datos).slice(0, -1).join(SEPARADOR_DE_DATOS);
        }
      });
    },
  };
}

/** Lo que va entre dato y dato en un contexto que los nombra todos. */
export const SEPARADOR_DE_DATOS = ', ';

function filaEn(filas: readonly Fila[], posicion: number): Fila {
  const fila = filas[posicion];
  if (fila === undefined) throw new RangeError(`El índice no tiene ninguna entrada ${posicion}`);
  return fila;
}

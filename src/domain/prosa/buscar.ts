/** Ayudas para escribir reglas que buscan frases en la voz del autor. */
import type { ClaseDeBloque } from './documento.ts';
import { alEmpezar, expresion } from './expresiones.ts';
import type { Tramo } from './lectura.ts';
import type { BloqueLeido, Contexto, Descripcion, Marca, Regla } from './regla.ts';

/** Los bloques que forman frases seguidas, donde tiene sentido mirar cómo empieza o acaba una. */
export const TEXTO_CORRIDO: readonly ClaseDeBloque[] = ['parrafo', 'dato'];

/**
 * Si el texto se lee de corrido, como un capítulo. Los campos de un archivo de datos se leen cada uno en su
 * sitio (una ficha, un compromiso del plan), y lo que se repite de uno a otro no lo ve nadie seguido.
 */
export const seLeeDeCorrido = (bloques: readonly BloqueLeido[]): boolean =>
  bloques.some((bloque) => bloque.bloque.clase === 'parrafo');

/** Todos los tramos que encuentra una expresión global. */
export function coincidencias(patron: RegExp, texto: string): Tramo[] {
  return [...texto.matchAll(patron)].map((encontrada) => ({
    inicio: encontrada.index,
    fin: encontrada.index + encontrada[0].length,
  }));
}

/** Lo que encuentra una expresión hecha con `alEmpezar` al principio de cada frase. */
export function alPrincipioDeFrase(bloque: BloqueLeido, patron: RegExp): Tramo[] {
  return bloque.frases.flatMap((frase) => {
    const encontrada = patron.exec(bloque.voz.slice(frase.inicio, frase.fin));
    if (encontrada === null) return [];
    const inicio = frase.inicio + encontrada.index;
    return [{ inicio, fin: inicio + encontrada[0].length }];
  });
}

/** Cada elemento con el siguiente: [a, b, c] da [a, b] y [b, c]. */
export function pares<T>(lista: readonly T[]): (readonly [T, T])[] {
  const [primero, ...resto] = lista;
  if (primero === undefined) return [];
  const resultado: (readonly [T, T])[] = [];
  let anterior: T = primero;
  for (const actual of resto) {
    resultado.push([anterior, actual]);
    anterior = actual;
  }
  return resultado;
}

/** El texto de un tramo tal como lo ve el lector, con los blancos simplificados, para citarlo. */
export function citar(bloque: BloqueLeido, tramo: Tramo): string {
  return bloque.original.slice(tramo.inicio, tramo.fin).replace(/\s+/gu, ' ');
}

export interface Hallado extends Tramo {
  readonly mensaje: string;
}

/** Una regla que mira cada bloque por separado; si se dan clases, solo los bloques de esas clases. */
export function reglaPorBloque(
  descripcion: Descripcion,
  buscar: (bloque: BloqueLeido, contexto: Contexto) => readonly Hallado[],
  clases?: readonly ClaseDeBloque[],
): Regla {
  return {
    ...descripcion,
    buscar: (bloques, contexto) =>
      bloques
        .filter((bloque) => clases === undefined || clases.includes(bloque.bloque.clase))
        .flatMap((bloque): Marca[] => buscar(bloque, contexto).map((hallado) => ({ bloque, ...hallado }))),
  };
}

export interface Frases {
  readonly enCualquierSitio: readonly string[];
  /** Frases que solo cuentan al principio de una frase del texto: «Para terminar, …». */
  readonly alEmpezar?: readonly string[];
  readonly mensaje: (cita: string) => string;
  /** Para descartar una coincidencia mirando lo que la rodea en la voz del autor o en el texto entero. */
  readonly descartar?: (voz: string, tramo: Tramo, original: string) => boolean;
}

/** Una regla que busca frases hechas en todo lo que se lee. */
export function reglaDeFrases(descripcion: Descripcion, frases: Frases): Regla {
  const enCualquierSitio = expresion(frases.enCualquierSitio);
  const alComienzo = frases.alEmpezar === undefined ? null : alEmpezar(frases.alEmpezar);
  return reglaPorBloque(descripcion, (bloque) =>
    [
      ...coincidencias(enCualquierSitio, bloque.voz),
      ...(alComienzo === null ? [] : alPrincipioDeFrase(bloque, alComienzo)),
    ]
      .filter((tramo) => frases.descartar?.(bloque.voz, tramo, bloque.original) !== true)
      .map((tramo) => ({ ...tramo, mensaje: frases.mensaje(citar(bloque, tramo)) })),
  );
}

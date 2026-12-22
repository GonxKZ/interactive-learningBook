/**
 * Los cuatro conjuntos de objetos que la gente confunde: lo que el programa va a usar, lo que puede
 * alcanzar, lo que alguien sujeta y lo que ocupa memoria. Cada manera de liberar los acerca a su modo.
 */
import { ambitoDe } from './ambito.ts';
import { alcanzables, ejecutarSeguido, sujeta } from './ejecucion.ts';
import type { Ejecucion, Estado, Instruccion } from './tipos.ts';

export interface Conjuntos {
  /** Los que se leen en lo que queda de programa, si nadie cambia nada. Ningún lenguaje lo sabe. */
  readonly usara: readonly string[];
  readonly alcanza: readonly string[];
  /** Vacío en C, donde un puntero no obliga a nadie, y en Java, donde nadie lleva la cuenta. */
  readonly sujetan: readonly string[];
  readonly ocupan: readonly string[];
}

const CERRAR: Instruccion = { tipo: 'cerrar' };

function usara({ reglas, programa, siguiente, errores }: Estado, ejecucion: Ejecucion): ReadonlySet<string> {
  if (siguiente > programa.length || (ejecucion.lenguaje === 'rust' && errores.length > 0)) return new Set();
  const resto = [...programa.slice(siguiente), ...ambitoDe(programa).map(() => CERRAR)];
  const { hechos } = ejecutarSeguido(reglas, ejecucion, resto);
  return new Set(hechos.flatMap((hecho) => (hecho.tipo === 'lee' ? [hecho.objeto] : [])));
}

function sujetos({ lenguaje, marcos, objetos }: Ejecucion): ReadonlySet<string> {
  if (lenguaje === 'java') return new Set();
  const punteros = [
    ...marcos.flat().map(({ puntero }) => puntero),
    ...objetos.flatMap(({ campos }) => campos),
  ];
  return new Set(
    punteros.flatMap((puntero) =>
      puntero !== null && sujeta(lenguaje, puntero.vinculo) ? [puntero.objeto] : [],
    ),
  );
}

export function conjuntosDe(estado: Estado, ejecucion: Ejecucion): Conjuntos {
  const enMemoria = ejecucion.objetos.filter(({ ocupa }) => ocupa).map(({ id }) => id);
  const vivos = new Set(ejecucion.objetos.filter(({ destruido }) => !destruido).map(({ id }) => id));
  const deLos = (suyos: ReadonlySet<string>): readonly string[] =>
    enMemoria.filter((id) => vivos.has(id) && suyos.has(id));
  return {
    usara: [...usara(estado, ejecucion)],
    alcanza: deLos(alcanzables(ejecucion)),
    sujetan: deLos(sujetos(ejecucion)),
    ocupan: enMemoria,
  };
}

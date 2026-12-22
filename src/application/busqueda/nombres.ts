/**
 * Los nombres del índice como los compara el motor: listas de palabras numeradas, sin letras.
 *
 * Una palabra tiene dos números. Su ficha es cómo está escrita («SwissTable»); su forma, cómo se compara
 * («swisstable»). Varias fichas pueden tener la misma forma. Todo va en listas de números seguidas, que es lo
 * que permite mirar decenas de miles de nombres en un milisegundo.
 */
import { MARCA, PRIMERA_DEL_VOCABULARIO } from './fichas.ts';
import type { Indice, Rango } from './indice.ts';
import { esPalabraVacia } from './texto.ts';

/** En qué campo está un nombre. */
export const CAMPOS = ['titulo', 'otro-nombre', 'explica', 'datos'] as const;
export type Campo = (typeof CAMPOS)[number];

/** Listas seguidas: la que hace `n` va de `inicios[n]` a `inicios[n + 1]`. */
export interface Listas {
  readonly valores: Uint32Array;
  readonly inicios: Uint32Array;
}

export interface Nombres {
  /** Las formas, sin repetir. */
  readonly formas: readonly string[];
  /** Por cada forma, si es de las que pueden faltar: «de», «the». */
  readonly vacias: Uint8Array;
  /** Las formas de cada texto, en su orden. */
  readonly palabras: Listas;
  /** Los trozos de las palabras escritas juntas, por la posición que tiene cada una en `palabras.valores`. */
  readonly partes: ReadonlyMap<number, readonly number[]>;
  /** Letras que tiene cada texto. */
  readonly largos: Uint16Array;
  /** Los textos por los que se puede encontrar cada entrada, y en qué campo está cada uno. */
  readonly usos: Listas;
  readonly campos: Uint8Array;
}

/** Junta listas que se conocen de una en una. */
function reunir(listas: readonly (readonly number[])[]): Listas {
  const inicios = new Uint32Array(listas.length + 1);
  listas.forEach((lista, cual) => {
    inicios[cual + 1] = (inicios[cual] ?? 0) + lista.length;
  });
  const valores = new Uint32Array(inicios.at(-1) ?? 0);
  listas.forEach((lista, cual) => {
    valores.set(lista, inicios[cual]);
  });
  return { valores, inicios };
}

export function crearNombres({ filas, textos, vocablos, palabras: leidas }: Indice): Nombres {
  const formas: string[] = [];
  const numeros = new Map<string, number>();
  const numeroDe = (forma: string): number => {
    const conocido = numeros.get(forma);
    if (conocido !== undefined) return conocido;
    numeros.set(forma, formas.length);
    formas.push(forma);
    return formas.length - 1;
  };
  /** Por cada ficha, su forma más uno; cero si son signos. */
  const formaDe = new Uint32Array(PRIMERA_DEL_VOCABULARIO + vocablos.length);
  const largoDe = new Uint16Array(formaDe.length);
  const partesDe = new Map<number, readonly number[]>();
  vocablos.forEach((vocablo, cual) => {
    const ficha = PRIMERA_DEL_VOCABULARIO + cual;
    largoDe[ficha] = vocablo.length;
    const palabra = leidas[cual] ?? null;
    if (palabra === null) return;
    formaDe[ficha] = numeroDe(palabra.forma) + 1;
    if (palabra.partes.length > 0) partesDe.set(ficha, palabra.partes.map(numeroDe));
  });

  const { fichas, inicios } = textos;
  const valores = new Uint32Array(fichas.length);
  const finales = new Uint32Array(inicios.length);
  const largos = new Uint16Array(inicios.length);
  const partes = new Map<number, readonly number[]>();
  let cuantas = 0;
  for (let texto = 0; texto < inicios.length - 1; texto += 1) {
    let largo = 0;
    let trasPalabra = false;
    for (let i = inicios[texto] ?? 0; i < (inicios[texto + 1] ?? 0); i += 1) {
      const ficha = fichas[i] ?? 0;
      if (ficha === MARCA.literal) continue;
      const forma = formaDe[ficha] ?? 0;
      largo += (largoDe[ficha] ?? 0) + (forma > 0 && trasPalabra ? 1 : 0);
      trasPalabra = forma > 0;
      if (forma === 0) continue;
      const trozos = partesDe.get(ficha);
      if (trozos !== undefined) partes.set(cuantas, trozos);
      valores[cuantas] = forma - 1;
      cuantas += 1;
    }
    finales[texto + 1] = cuantas;
    largos[texto] = largo;
  }

  const enRango = ({ desde, cuantos }: Rango): readonly number[] =>
    Array.from({ length: cuantos }, (_, cual) => desde + cual);
  const campos: number[] = [];
  const usos = reunir(
    filas.map(({ titulo, alias, datos, explica }) => {
      const explicados = explica.flatMap((termino) => {
        const suyo = filas[termino];
        return suyo === undefined ? [] : [suyo.titulo, ...enRango(suyo.alias)];
      });
      campos.push(
        CAMPOS.indexOf('titulo'),
        ...enRango(alias).map(() => CAMPOS.indexOf('otro-nombre')),
        ...explicados.map(() => CAMPOS.indexOf('explica')),
        ...enRango(datos).map(() => CAMPOS.indexOf('datos')),
      );
      return [titulo, ...enRango(alias), ...explicados, ...enRango(datos)];
    }),
  );
  return {
    formas,
    vacias: Uint8Array.from(formas, (forma) => (esPalabraVacia(forma) ? 1 : 0)),
    palabras: { valores: valores.subarray(0, cuantas), inicios: finales },
    partes,
    largos,
    usos,
    campos: Uint8Array.from(campos),
  };
}

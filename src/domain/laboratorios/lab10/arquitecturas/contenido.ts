/**
 * Qué hay en cada línea de caché de un programa: de qué partícula es cada byte y qué dato es. Es lo que
 * contesta a «¿quién vive aquí?» cuando se señala una línea.
 */
import type { ClaseDeParticula } from '../../../particulas/clases.ts';
import { unaVezPorObjeto } from '../comun/recordar.ts';
import type { DatoQuieto, Disposicion, FichaDeParticula } from './disposicion.ts';
import { BYTES_POR_LINEA } from './pisada.ts';

export type Campo =
  | DatoQuieto['campo']
  | 'puntero'
  | 'puntero-a-la-tabla'
  | 'funcion'
  | 'marca'
  | 'x'
  | 'y'
  | 'vx'
  | 'vy'
  | 'fx'
  | 'fy'
  | 'brillo'
  | 'peso'
  | 'freno'
  | 'ligereza'
  | 'rebote';

export interface Dato {
  readonly campo: Campo;
  readonly direccion: number;
  readonly bytes: number;
  /** De quién es; `null` si lo comparten todas las de una clase, como la entrada de una tabla. */
  readonly particula: number | null;
  readonly clase: ClaseDeParticula;
}

/** Cómo se llama lo que se lee para llegar a la partícula, según cuántos pasos haya que dar. */
const PASOS: Readonly<Record<number, readonly Campo[]>> = {
  1: ['marca'],
  2: ['marca', 'funcion'],
  3: ['puntero', 'puntero-a-la-tabla', 'funcion'],
};

function datosDe({ particula, clase, llegar, regla, quietos, ...ficha }: FichaDeParticula): readonly Dato[] {
  const calientes = (['x', 'y', 'vx', 'vy', 'fx', 'fy', 'brillo'] as const).map((campo) => ({
    campo,
    direccion: ficha[campo],
    bytes: 4,
  }));
  const reglas =
    regla === null
      ? []
      : (['peso', 'freno', 'ligereza', 'rebote'] as const).flatMap((campo) => {
          const direccion = regla[campo];
          return direccion === null ? [] : [{ campo, direccion, bytes: 4 }];
        });
  const pasos = llegar.flatMap((lectura, paso) => {
    const campo = PASOS[llegar.length]?.[paso];
    return campo === undefined ? [] : [{ campo, ...lectura }];
  });
  return [...pasos, ...calientes, ...reglas, ...quietos].map((dato) => ({
    ...dato,
    particula: dato.campo === 'funcion' ? null : particula,
    clase,
  }));
}

/** Corta por los bordes de las líneas un dato que cruza alguno. */
function cortar(dato: Dato): readonly Dato[] {
  const cabe = BYTES_POR_LINEA - (dato.direccion % BYTES_POR_LINEA);
  if (dato.bytes <= cabe) return [dato];
  const resto = { ...dato, direccion: dato.direccion + cabe, bytes: dato.bytes - cabe };
  return [{ ...dato, bytes: cabe }, ...cortar(resto)];
}

type Indice = ReadonlyMap<number, readonly Dato[]>;

const indiceDe = unaVezPorObjeto((disposicion: Disposicion): Indice => {
  const indice = new Map<number, Map<number, Dato>>();
  for (const dato of disposicion.fichas.flatMap(datosDe).flatMap(cortar)) {
    const linea = Math.floor(dato.direccion / BYTES_POR_LINEA);
    const suyos = indice.get(linea) ?? new Map<number, Dato>();
    indice.set(linea, suyos.set(dato.direccion, dato));
  }
  return new Map(
    [...indice]
      .map(([linea, datos]): [number, readonly Dato[]] => [
        linea,
        [...datos.values()].sort((a, b) => a.direccion - b.direccion),
      ])
      .sort(([una], [otra]) => una - otra),
  );
});

/** Las líneas en las que hay algún dato del programa, por orden de dirección. */
export const lineasDe = (disposicion: Disposicion): readonly number[] => [...indiceDe(disposicion).keys()];

/** Los datos que hay en una línea, por orden de dirección. */
export const contenidoDe = (disposicion: Disposicion, linea: number): readonly Dato[] =>
  indiceDe(disposicion).get(linea) ?? [];

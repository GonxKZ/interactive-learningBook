/** Una historia es una lista de pasos de varias transacciones, en el orden en que ocurren. */

export interface Paso {
  readonly op: 'r' | 'w';
  readonly dato: string;
}

export interface PasoDado extends Paso {
  /** Qué transacción lo da. La primera es la 1. */
  readonly tx: number;
}

/** Dos pasos que no se pueden cambiar de sitio, por su lugar en la historia. */
export interface Choque {
  readonly antes: number;
  readonly despues: number;
}

export const escribirPaso = ({ op, tx, dato }: PasoDado): string => `${op}${tx}(${dato})`;

const chocan = (uno: PasoDado, otro: PasoDado): boolean =>
  uno.tx !== otro.tx && uno.dato === otro.dato && (uno.op === 'w' || otro.op === 'w');

export const choquesDe = (historia: readonly PasoDado[]): readonly Choque[] =>
  historia.flatMap((uno, antes) =>
    historia
      .slice(antes + 1)
      .flatMap((otro, lugar) => (chocan(uno, otro) ? [{ antes, despues: antes + 1 + lugar }] : [])),
  );

/** Detrás de cuáles tiene que ir cada transacción. */
export function flechasDe(historia: readonly PasoDado[]): ReadonlyMap<number, ReadonlySet<number>> {
  const hacia = new Map<number, Set<number>>();
  for (const { antes, despues } of choquesDe(historia)) {
    const [de, a] = [historia[antes]?.tx, historia[despues]?.tx];
    if (de === undefined || a === undefined) continue;
    const suyas = hacia.get(de) ?? new Set();
    hacia.set(de, suyas.add(a));
  }
  return hacia;
}

/** Un orden en serie que da lo mismo. `null` si no hay ninguno. Entre varias, primero la de número menor. */
export function enSerie(cuantas: number, historia: readonly PasoDado[]): readonly number[] | null {
  const flechas = flechasDe(historia);
  const quedan = new Set(Array.from({ length: cuantas }, (_, cual) => cual + 1));
  const orden: number[] = [];
  while (quedan.size > 0) {
    const libre = [...quedan].find((tx) => ![...quedan].some((otra) => flechas.get(otra)?.has(tx) === true));
    if (libre === undefined) return null;
    quedan.delete(libre);
    orden.push(libre);
  }
  return orden;
}

/** La vuelta más corta que hay en el grafo, empezando y acabando en la misma. `null` si no hay ninguna. */
export function cicloDe(cuantas: number, historia: readonly PasoDado[]): readonly number[] | null {
  const flechas = flechasDe(historia);
  let mejor: readonly number[] | null = null;
  for (let sale = 1; sale <= cuantas; sale++) {
    // A lo ancho, así que el primer camino que vuelve es el más corto.
    const caminos: (readonly number[])[] = [[sale]];
    const vistas = new Set<number>();
    for (const camino of caminos) {
      const vuelta = [...(flechas.get(camino.at(-1) ?? 0) ?? [])];
      if (vuelta.includes(sale)) {
        if (mejor === null || camino.length + 1 < mejor.length) mejor = [...camino, sale];
        break;
      }
      for (const otra of vuelta) {
        if (vistas.has(otra)) continue;
        vistas.add(otra);
        caminos.push([...camino, otra]);
      }
    }
  }
  return mejor;
}

export const TOPES = { transacciones: 4, pasos: 10 } as const;

/** Lee «r1(A) w2(A)». `null` si algo no se entiende o no cabe. */
export function leerHistoria(escrita: string): readonly PasoDado[] | null {
  const trozos = escrita.trim().split(/[\s,;]+/u);
  const pasos = trozos.flatMap((trozo): readonly PasoDado[] => {
    const [, op, tx, dato] = /^([rw])([1-4])\((\p{L})\)$/iu.exec(trozo) ?? [];
    return op === undefined || tx === undefined || dato === undefined
      ? []
      : [{ op: op.toLowerCase() === 'r' ? 'r' : 'w', tx: Number(tx), dato: dato.toUpperCase() }];
  });
  return pasos.length === trozos.length && pasos.length <= TOPES.pasos ? pasos : null;
}

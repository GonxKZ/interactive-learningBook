/**
 * Qué bloques domina cada uno: por cuáles hay que pasar siempre para llegar a él.
 *
 * Es el algoritmo de Cooper, Harvey y Kennedy. Da vueltas a los bloques apuntando el dominador más cercano de
 * cada uno hasta que en una vuelta entera no cambia ninguno.
 */
import { buscar } from '../tablas.ts';
import { predecesoresDe, sucesoresDe, type Bloque } from './ir.ts';

export interface Dominancia {
  /** Los bloques a los que se puede llegar, en postorden inverso: casi siempre, cada uno detrás de los que lo preceden. */
  readonly orden: readonly number[];
  readonly llegan: ReadonlyMap<number, readonly number[]>;
  /** El dominador más cercano de cada bloque, sin contarlo a él. La entrada no tiene. */
  readonly inmediato: ReadonlyMap<number, number>;
  /** Los bloques que tienen a cada uno de dominador inmediato. */
  readonly hijos: ReadonlyMap<number, readonly number[]>;
  /** Dónde se acaba lo que domina cada bloque: los primeros a los que también se llega por otro lado. */
  readonly frontera: ReadonlyMap<number, readonly number[]>;
}

export type SucesoDeDominancia =
  | { readonly tipo: 'orden'; readonly orden: readonly number[] }
  | { readonly tipo: 'vuelta'; readonly vuelta: number }
  /** Sube por el árbol desde dos bloques hasta que se encuentran. `camino` son los bloques por los que pasa. */
  | {
      readonly tipo: 'encuentra';
      readonly bloque: number;
      readonly uno: number;
      readonly otro: number;
      readonly camino: readonly number[];
      readonly comun: number;
    }
  | {
      readonly tipo: 'inmediato';
      readonly bloque: number;
      readonly dominador: number;
      readonly cambia: boolean;
    }
  | { readonly tipo: 'estable'; readonly vueltas: number }
  | { readonly tipo: 'frontera'; readonly de: number; readonly bloque: number; readonly desde: number };

/** Los bloques alcanzables, cada uno después de todos los que solo se alcanzan pasando antes por él. */
export function postordenInverso(bloques: readonly Bloque[]): readonly number[] {
  const finales = new Map(bloques.map(({ id, final }) => [id, sucesoresDe(final)]));
  const vistos = new Set<number>();
  const orden: number[] = [];
  const [entrada] = bloques;
  // Con una pila propia: un programa largo puede tener miles de bloques seguidos.
  const pendientes = entrada === undefined ? [] : [{ id: entrada.id, siguiente: 0 }];
  if (entrada !== undefined) vistos.add(entrada.id);
  for (let cima = pendientes.at(-1); cima !== undefined; cima = pendientes.at(-1)) {
    const siguiente = buscar(finales, cima.id)[cima.siguiente];
    cima.siguiente += 1;
    if (siguiente === undefined) {
      orden.push(cima.id);
      pendientes.pop();
    } else if (!vistos.has(siguiente)) {
      vistos.add(siguiente);
      pendientes.push({ id: siguiente, siguiente: 0 });
    }
  }
  return orden.reverse();
}

export function calcularDominancia(
  bloques: readonly Bloque[],
  avisar: (suceso: SucesoDeDominancia) => void = () => undefined,
): Dominancia {
  const orden = postordenInverso(bloques);
  avisar({ tipo: 'orden', orden });
  const lugar = new Map(orden.map((id, i) => [id, i]));
  const todos = predecesoresDe(bloques);
  const llegan = new Map(orden.map((id) => [id, buscar(todos, id).filter((otro) => lugar.has(otro))]));
  const [entrada, ...demas] = orden;
  const inmediato = new Map<number, number>();
  if (entrada !== undefined) inmediato.set(entrada, entrada);

  const encontrar = (bloque: number, uno: number, otro: number): number => {
    const camino: number[] = [];
    let a = uno;
    let b = otro;
    while (a !== b) {
      // El que está más tarde en el orden no puede dominar al otro: sube él.
      if (buscar(lugar, a) > buscar(lugar, b)) a = buscar(inmediato, a);
      else b = buscar(inmediato, b);
      camino.push(a === b ? a : buscar(lugar, a) > buscar(lugar, b) ? a : b);
    }
    avisar({ tipo: 'encuentra', bloque, uno, otro, camino, comun: a });
    return a;
  };

  let cambiado = true;
  let vueltas = 0;
  while (cambiado) {
    cambiado = false;
    vueltas += 1;
    avisar({ tipo: 'vuelta', vuelta: vueltas });
    for (const bloque of demas) {
      const conocidos = buscar(llegan, bloque).filter((otro) => inmediato.has(otro));
      const dominador = conocidos.reduce((comun, otro) => encontrar(bloque, comun, otro));
      const cambia = inmediato.get(bloque) !== dominador;
      inmediato.set(bloque, dominador);
      cambiado ||= cambia;
      avisar({ tipo: 'inmediato', bloque, dominador, cambia });
    }
  }
  avisar({ tipo: 'estable', vueltas });

  const fronteras = new Map(orden.map((id): [number, number[]] => [id, []]));
  // La entrada se tenía a sí misma de dominador para que el camino acabara en ella. Por encima no hay nadie.
  if (entrada !== undefined) inmediato.delete(entrada);
  for (const bloque of orden) {
    const hasta = inmediato.get(bloque);
    for (const desde of buscar(llegan, bloque)) {
      for (let de: number | undefined = desde; de !== undefined && de !== hasta; de = inmediato.get(de)) {
        const suya = buscar(fronteras, de);
        if (suya.includes(bloque)) continue;
        suya.push(bloque);
        avisar({ tipo: 'frontera', de, bloque, desde });
      }
    }
  }
  const hijos = new Map(orden.map((id): [number, number[]] => [id, []]));
  for (const [bloque, dominador] of inmediato) buscar(hijos, dominador).push(bloque);
  return { orden, llegan, inmediato, hijos, frontera: fronteras };
}

/** Si por `uno` se pasa siempre antes de llegar a `otro`. Todo bloque se domina a sí mismo. */
export function domina({ inmediato }: Dominancia, uno: number, otro: number): boolean {
  for (let actual: number | undefined = otro; actual !== undefined; actual = inmediato.get(actual)) {
    if (actual === uno) return true;
  }
  return false;
}

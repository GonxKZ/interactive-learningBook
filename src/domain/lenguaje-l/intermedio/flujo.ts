/**
 * Análisis de flujo de datos: qué se puede saber de cada punto de un programa sin ejecutarlo.
 *
 * Todos los análisis se resuelven igual. Cada bloque tiene una ecuación que dice qué sale de él según lo que le
 * llega, y se evalúan una y otra vez hasta que ninguna da algo nuevo. Lo que cambia de un análisis a otro es
 * qué se apunta, cómo se juntan dos caminos y si se va con el programa o en sentido contrario.
 */
import { buscar, en } from '../tablas.ts';
import { postordenInverso } from './dominancia.ts';
import {
  predecesoresDe,
  sucesoresDe,
  type Bloque,
  type Final,
  type FuncionIr,
  type Instruccion,
} from './ir.ts';

export interface AnalisisDeFlujo<Hecho> {
  readonly direccion: 'adelante' | 'atras';
  /** Lo que se supone de un bloque al que todavía no ha llegado nada. Junto con otro hecho, no lo cambia. */
  readonly inicial: Hecho;
  /** Lo que se sabe en la entrada de la función o, si va hacia atrás, al salir de ella. */
  readonly borde: Hecho;
  readonly juntar: (uno: Hecho, otro: Hecho) => Hecho;
  readonly iguales: (uno: Hecho, otro: Hecho) => boolean;
  /** Lo que se sabe al otro lado de una instrucción. */
  readonly pasar: (hecho: Hecho, instruccion: Instruccion) => Hecho;
  /** Lo que se sabe antes de la última línea del bloque. Solo hace falta si va hacia atrás. */
  readonly pasarFinal?: (hecho: Hecho, final: Final) => Hecho;
  /** Lo que cambia al ir de un bloque a otro: ahí es donde una `phi` elige. */
  readonly pasarSalto?: (hecho: Hecho, desde: Bloque, hasta: Bloque) => Hecho;
  /** Cada cosa que dice el hecho, para enseñarlo. */
  readonly escribir: (hecho: Hecho) => readonly string[];
}

export const ESTRATEGIAS = ['vueltas', 'lista'] as const;
export type Estrategia = (typeof ESTRATEGIAS)[number];
/** `a-favor` pone cada bloque detrás de aquellos de los que recibe algo, siempre que se puede. */
export const ORDENES = ['a-favor', 'escrito', 'en-contra'] as const;
export type OrdenDeBloques = (typeof ORDENES)[number];

export interface ModoDeResolver {
  readonly estrategia: Estrategia;
  readonly orden: OrdenDeBloques;
}
const DEPRISA: ModoDeResolver = { estrategia: 'lista', orden: 'a-favor' };

export interface Solucion<Hecho> {
  /** Lo que se sabe al empezar cada bloque. */
  readonly antes: ReadonlyMap<number, Hecho>;
  /** Lo que se sabe al acabarlo. */
  readonly despues: ReadonlyMap<number, Hecho>;
  /** Cuántas veces se ha evaluado la ecuación de un bloque. */
  readonly evaluaciones: number;
}

export type SucesoDeFlujo<Hecho> =
  | { readonly tipo: 'empieza'; readonly orden: readonly number[] }
  | { readonly tipo: 'vuelta'; readonly vuelta: number }
  | {
      readonly tipo: 'evalua';
      readonly bloque: number;
      readonly llega: Hecho;
      readonly sale: Hecho;
      /** Si ha salido algo distinto que la última vez. */
      readonly cambia: boolean;
      /** Los que habrá que volver a mirar. Con vueltas completas, ninguno. */
      readonly pendientes: readonly number[];
    }
  | { readonly tipo: 'estable'; readonly evaluaciones: number };

/** Lo que se sabe en el otro extremo de un bloque. */
export function atravesar<Hecho>(analisis: AnalisisDeFlujo<Hecho>, bloque: Bloque, llega: Hecho): Hecho {
  const { direccion, pasar, pasarFinal } = analisis;
  if (direccion === 'adelante') return bloque.instrucciones.reduce(pasar, llega);
  const antesDelFinal = pasarFinal === undefined ? llega : pasarFinal(llega, bloque.final);
  return bloque.instrucciones.reduceRight(pasar, antesDelFinal);
}

function ordenar({ bloques }: FuncionIr, direccion: 'adelante' | 'atras', orden: OrdenDeBloques): number[] {
  const alcanzables = [...postordenInverso(bloques)];
  if (orden === 'escrito') {
    const vistos = new Set(alcanzables);
    return bloques.map(({ id }) => id).filter((id) => vistos.has(id));
  }
  return (orden === 'a-favor') === (direccion === 'adelante') ? alcanzables : alcanzables.reverse();
}

export function resolverFlujo<Hecho>(
  funcion: FuncionIr,
  analisis: AnalisisDeFlujo<Hecho>,
  { estrategia, orden }: ModoDeResolver = DEPRISA,
  avisar: (suceso: SucesoDeFlujo<Hecho>) => void = () => undefined,
): Solucion<Hecho> {
  const { direccion, inicial, borde, juntar, iguales, pasarSalto } = analisis;
  const adelante = direccion === 'adelante';
  const bloques = new Map(funcion.bloques.map((bloque) => [bloque.id, bloque]));
  const recorrido = ordenar(funcion, direccion, orden);
  const alcanzables = new Set(recorrido);
  const llegan = predecesoresDe(funcion.bloques.filter(({ id }) => alcanzables.has(id)));
  const salen = new Map(recorrido.map((id) => [id, sucesoresDe(buscar(bloques, id).final)]));
  const [de, hacia] = adelante ? [llegan, salen] : [salen, llegan];
  const entrada = en(funcion.bloques, 0).id;

  const recibido = new Map(recorrido.map((id) => [id, inicial]));
  const dado = new Map(recorrido.map((id) => [id, inicial]));
  let evaluaciones = 0;

  /** Evalúa la ecuación de un bloque y dice si ha salido algo nuevo. */
  const evaluar = (id: number): boolean => {
    const bloque = buscar(bloques, id);
    const enElBorde = adelante ? id === entrada : buscar(salen, id).length === 0;
    const llega = buscar(de, id)
      .map((otro) => {
        const vecino = buscar(bloques, otro);
        const hecho = buscar(dado, otro);
        if (pasarSalto === undefined) return hecho;
        return adelante ? pasarSalto(hecho, vecino, bloque) : pasarSalto(hecho, bloque, vecino);
      })
      .reduce(juntar, enElBorde ? borde : inicial);
    const sale = atravesar(analisis, bloque, llega);
    const cambia = !iguales(sale, buscar(dado, id));
    recibido.set(id, llega);
    dado.set(id, sale);
    evaluaciones += 1;
    return cambia;
  };
  const contar = (bloque: number, cambia: boolean, pendientes: readonly number[]): void => {
    const [llega, sale] = [buscar(recibido, bloque), buscar(dado, bloque)];
    avisar({ tipo: 'evalua', bloque, llega, sale, cambia, pendientes });
  };

  avisar({ tipo: 'empieza', orden: recorrido });
  if (estrategia === 'vueltas') {
    let nuevos = true;
    for (let vuelta = 1; nuevos; vuelta += 1) {
      nuevos = false;
      avisar({ tipo: 'vuelta', vuelta });
      for (const id of recorrido) {
        const cambia = evaluar(id);
        nuevos ||= cambia;
        contar(id, cambia, []);
      }
    }
  } else {
    const lista = [...recorrido];
    for (let id = lista.shift(); id !== undefined; id = lista.shift()) {
      const cambia = evaluar(id);
      // Lo nuevo solo afecta a los vecinos. Los que ya estaban en la lista no se repiten.
      if (cambia) for (const vecino of buscar(hacia, id)) if (!lista.includes(vecino)) lista.push(vecino);
      contar(id, cambia, [...lista]);
    }
  }
  avisar({ tipo: 'estable', evaluaciones });
  return { antes: adelante ? recibido : dado, despues: adelante ? dado : recibido, evaluaciones };
}

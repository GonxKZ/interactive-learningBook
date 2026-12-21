/**
 * Todos los finales de un programa, recorriendo todas sus ejecuciones. Dos caminos que llevan al mismo
 * grafo se cuentan una vez.
 *
 * De cada grafo se guarda a qué finales se puede llegar todavía y en cuántos pasos. Con esa tabla la mesa
 * dice en cada momento qué puede salir aún, y el piloto automático sabe ir hacia un final concreto.
 */
import { desenlace, iniciarEjecucion, pasosPosibles, type Paso } from './ejecucion.ts';
import type { Ejecucion } from './grafo.ts';
import type { Regla } from './ordenes.ts';
import type { Programa } from './programa.ts';

/** Grafos distintos que se miran como mucho. */
export const MAXIMO_DE_GRAFOS = 20_000;

/** Finales a los que se puede llegar, con los pasos que faltan por el camino más corto. */
export type Alcance = ReadonlyMap<string, number>;

export interface Tabla {
  /** Finales distintos desde el principio, en orden. */
  readonly finales: readonly string[];
  /** Grafos distintos que tiene el programa. */
  readonly grafos: number;
  /** Lo que se puede alcanzar desde un grafo; `null` si el programa no llega nunca a él. */
  readonly desde: (ejecucion: Ejecucion) => Alcance | null;
}

/** Un texto que comparten dos ejecuciones del mismo programa si y solo si son iguales. */
export function claveDeEjecucion({ hilos, modificaciones, carrera }: Ejecucion): string {
  const lecturas = hilos.map(({ siguiente, eventos }) =>
    [siguiente, ...eventos.map(({ linea, fuente }) => `${linea}<${fuente ?? ''}`)].join(' '),
  );
  const escrituras = Object.values(modificaciones).map((orden) => orden.join(' '));
  return [...lecturas, ...escrituras, carrera === null ? '' : 'carrera'].join('|');
}

/** Orden natural: «c = 2» antes que «c = 10». */
export function compararFinales(a: string, b: string): number {
  return a.localeCompare(b, 'es', { numeric: true });
}

function recorrer(programa: Programa, regla: Regla): Tabla | null {
  const alcances = new Map<string, Alcance>();
  const visitar = (ejecucion: Ejecucion): Alcance | null => {
    const clave = claveDeEjecucion(ejecucion);
    const sabido = alcances.get(clave);
    if (sabido !== undefined) return sabido;
    if (alcances.size >= MAXIMO_DE_GRAFOS) return null;
    const alcance = new Map<string, number>();
    const pasos = pasosPosibles(programa, regla, ejecucion);
    if (pasos.length === 0) alcance.set(desenlace(programa, ejecucion), 0);
    for (const paso of pasos) {
      const siguiente = visitar(paso.ejecucion);
      if (siguiente === null) return null;
      for (const [final, faltan] of siguiente) {
        alcance.set(final, Math.min(alcance.get(final) ?? Infinity, faltan + 1));
      }
    }
    alcances.set(clave, alcance);
    return alcance;
  };
  const inicio = visitar(iniciarEjecucion(programa));
  if (inicio === null) return null;
  return {
    finales: [...inicio.keys()].sort(compararFinales),
    grafos: alcances.size,
    desde: (ejecucion) => alcances.get(claveDeEjecucion(ejecucion)) ?? null,
  };
}

/** Tablas ya hechas, para no repetir el recorrido en cada paso. Son la misma respuesta para lo mismo. */
const hechas = new Map<string, Tabla | null>();
const TABLAS_GUARDADAS = 64;

/** La tabla de finales de un programa; `null` si tiene más de `MAXIMO_DE_GRAFOS` grafos. */
export function explorar(programa: Programa, regla: Regla): Tabla | null {
  const clave = `${regla} ${JSON.stringify(programa)}`;
  const guardada = hechas.get(clave);
  if (guardada !== undefined) return guardada;
  const tabla = recorrer(programa, regla);
  const [masVieja] = hechas.keys();
  if (hechas.size >= TABLAS_GUARDADAS && masVieja !== undefined) hechas.delete(masVieja);
  hechas.set(clave, tabla);
  return tabla;
}

/** El camino más corto desde `ejecucion` hasta un final; `null` si no se puede llegar. */
export function caminoHasta(
  programa: Programa,
  regla: Regla,
  ejecucion: Ejecucion,
  final: string,
): readonly Paso[] | null {
  const tabla = explorar(programa, regla);
  const camino: Paso[] = [];
  let actual = ejecucion;
  for (;;) {
    const faltan = tabla?.desde(actual)?.get(final);
    if (faltan === undefined) return null;
    if (faltan === 0) return camino;
    const siguiente = pasosPosibles(programa, regla, actual).find(
      (dado) => tabla?.desde(dado.ejecucion)?.get(final) === faltan - 1,
    );
    if (siguiente === undefined) return null;
    camino.push(siguiente.paso);
    actual = siguiente.ejecucion;
  }
}

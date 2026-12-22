/**
 * Todos los finales de un programa, recorriendo todas sus ejecuciones. Dos caminos que llevan al mismo
 * grafo se cuentan una vez.
 *
 * De cada grafo se guarda a qué finales se puede llegar todavía y en cuántos pasos. Con esa tabla la mesa
 * dice en cada momento qué puede salir aún, y el piloto automático sabe ir hacia un final concreto.
 */
import {
  atrapados,
  avisoDe,
  darPaso,
  desenlace,
  ESPERA,
  iniciarEjecucion,
  opcionesDe,
  pasosPosibles,
  type Motivo,
  type PasoDado,
} from './ejecucion.ts';
import { buscarEvento, type Ejecucion, type IdEvento } from './grafo.ts';
import type { Regla } from './ordenes.ts';
import { relajado, type Programa } from './programa.ts';

/** Grafos distintos que se miran como mucho. */
export const MAXIMO_DE_GRAFOS = 20_000;

export interface Distancia {
  /** Los pasos que faltan por el camino más corto. */
  readonly pasos: number;
  /**
   * En cuántos de esos pasos, como poco, hay que leer un valor atrasado o escribir detrás de una escritura
   * que ya no es la última. Con 0, la historia se puede contar como si los hilos se turnaran.
   */
  readonly atrasos: number;
}

/** Finales a los que se puede llegar, y lo lejos que están. */
export type Alcance = ReadonlyMap<string, Distancia>;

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
export const compararFinales = new Intl.Collator('es', { numeric: true }).compare;

const masCorta = (a: Distancia | undefined, b: Distancia): Distancia =>
  a === undefined || b.pasos < a.pasos || (b.pasos === a.pasos && b.atrasos < a.atrasos) ? b : a;

/** Si un paso no coge lo último que hay en la variable: 1 o 0, para sumarlos. */
const atraso = ({ modificaciones }: Ejecucion, { paso, evento }: PasoDado): number =>
  Number(paso.con !== null && modificaciones[evento.variable ?? '']?.at(-1) !== paso.con);

function recorrer(programa: Programa, regla: Regla): Tabla | null {
  const alcances = new Map<string, Alcance>();
  const visitar = (ejecucion: Ejecucion): Alcance | null => {
    const clave = claveDeEjecucion(ejecucion);
    const sabido = alcances.get(clave);
    if (sabido !== undefined) return sabido;
    if (alcances.size >= MAXIMO_DE_GRAFOS) return null;
    const alcance = new Map<string, Distancia>();
    const pasos = pasosPosibles(programa, regla, ejecucion);
    if (pasos.length === 0) {
      alcance.set(desenlace(programa, ejecucion), { pasos: 0, atrasos: 0 });
    } else if (atrapados(programa, ejecucion).length > 0) {
      // Todavía pueden salir leyendo algo viejo, pero también dar vueltas para siempre con lo último.
      alcance.set(ESPERA, { pasos: 0, atrasos: 0 });
    }
    for (const paso of pasos) {
      const siguiente = visitar(paso.ejecucion);
      if (siguiente === null) return null;
      for (const [final, { pasos: faltan, atrasos }] of siguiente) {
        const desde = { pasos: faltan + 1, atrasos: atrasos + atraso(ejecucion, paso) };
        alcance.set(final, masCorta(alcance.get(final), desde));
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
const TABLAS_GUARDADAS = 256;
/** Lo que identifica a un programa, para no volver a escribirlo cada vez que se pregunta por él. */
const claves = new WeakMap<Programa, string>();

function claveDePrograma(programa: Programa): string {
  const clave = claves.get(programa) ?? JSON.stringify(programa);
  claves.set(programa, clave);
  return clave;
}

/** La tabla de finales de un programa; `null` si tiene más de `MAXIMO_DE_GRAFOS` grafos. */
export function explorar(programa: Programa, regla: Regla): Tabla | null {
  const clave = `${regla} ${claveDePrograma(programa)}`;
  const guardada = hechas.get(clave);
  if (guardada !== undefined) return guardada;
  const tabla = recorrer(programa, regla);
  const [masVieja] = hechas.keys();
  if (hechas.size >= TABLAS_GUARDADAS && masVieja !== undefined) hechas.delete(masVieja);
  hechas.set(clave, tabla);
  return tabla;
}

/**
 * El paso que acerca a un final por el camino más corto y, si hay varios, por el que menos valores
 * atrasados lee; `null` si ya se ha llegado o si no se puede llegar.
 */
export function pasoHacia(
  programa: Programa,
  regla: Regla,
  ejecucion: Ejecucion,
  final: string,
): PasoDado | null {
  const tabla = explorar(programa, regla);
  const faltan = tabla?.desde(ejecucion)?.get(final);
  if (faltan === undefined) return null;
  const acerca = (dado: PasoDado): boolean => {
    const despues = tabla?.desde(dado.ejecucion)?.get(final);
    return (
      despues?.pasos === faltan.pasos - 1 && despues.atrasos + atraso(ejecucion, dado) === faltan.atrasos
    );
  };
  return pasosPosibles(programa, regla, ejecucion).find(acerca) ?? null;
}

/** El paso que un final necesita y que los órdenes del programa no dejan dar. */
export interface Tope {
  readonly hilo: number;
  readonly linea: number;
  readonly con: IdEvento | null;
  readonly valor: number | null;
  readonly motivo: Motivo;
}

/** Los topes ya buscados. No dependen de por dónde vaya la historia, y se preguntan en cada paso. */
const topes = new WeakMap<Tabla, Map<string, Tope | null>>();

/**
 * Qué impide un final que sí saldría con todo en `relaxed`: se va hacia él por el camino más corto de ese
 * programa, y se mira cuál es el primer paso que el de verdad no puede dar. `null` si no se topa con nada o
 * si el programa es demasiado grande.
 */
export function loQueImpide(programa: Programa, regla: Regla, final: string): Tope | null {
  const tabla = explorar(programa, regla);
  if (tabla === null) return null;
  const suyos = topes.get(tabla) ?? new Map<string, Tope | null>();
  topes.set(tabla, suyos);
  const sabido = suyos.get(final);
  if (sabido !== undefined) return sabido;
  const tope = buscarTope(programa, regla, final);
  suyos.set(final, tope);
  return tope;
}

function buscarTope(programa: Programa, regla: Regla, final: string): Tope | null {
  const flojo = relajado(programa);
  let libre = iniciarEjecucion(flojo);
  let suya = iniciarEjecucion(programa);
  for (;;) {
    const busca = pasoHacia(flojo, 'cpp', libre, final);
    if (busca === null) return null;
    const { hilo, con } = busca.paso;
    const dado = darPaso(programa, regla, suya, busca.paso);
    if (dado === null) {
      const donde = { hilo, linea: busca.evento.linea, con };
      const primera = buscarEvento(suya, busca.ejecucion.carrera?.primera ?? null);
      if (primera !== undefined) {
        const motivo = {
          clase: 'ya-ordenada',
          por: primera.id,
          aviso: avisoDe(suya, primera, hilo),
        } as const;
        return { ...donde, valor: null, motivo };
      }
      const pedida = opcionesDe(programa, regla, suya, hilo).find((opcion) => opcion.paso.con === con);
      return pedida === undefined || pedida.motivo === null
        ? null
        : { ...donde, valor: pedida.valor, motivo: pedida.motivo };
    }
    libre = busca.ejecucion;
    suya = dado.ejecucion;
  }
}

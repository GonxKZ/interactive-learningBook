/**
 * El grafo de una ejecución: los accesos a memoria que ya han ocurrido, de qué escritura lee cada lectura
 * y en qué orden quedan las escrituras de cada variable ([intro.races]).
 *
 * «Ocurre antes» no se guarda como relación: cada suceso lleva un reloj con la última línea de cada hilo
 * que ocurre antes que él. Como dentro de un hilo todo va en orden, eso basta para saberlo.
 */
import type { Orden } from './programa.ts';

/** `hilo-2/linea-3` para lo que hace una línea; `variable-x/inicial` para el valor con que empieza. */
export type IdEvento = string;

export type ClaseDeEvento = 'lectura' | 'escritura' | 'rmw' | 'valla';

export interface Evento {
  readonly id: IdEvento;
  /** 0 en las escrituras iniciales. */
  readonly hilo: number;
  /** Línea del hilo, desde 1; 0 en las escrituras iniciales. */
  readonly linea: number;
  readonly clase: ClaseDeEvento;
  /** Variable o cerrojo; `null` en las vallas. */
  readonly variable: string | null;
  /** `null` en los accesos normales y en las escrituras iniciales. */
  readonly orden: Orden | null;
  readonly leido: number | null;
  readonly escrito: number | null;
  /** Escritura de la que lee. */
  readonly fuente: IdEvento | null;
  /** Para cada hilo, la última línea suya que ocurre antes que este suceso o es él mismo. */
  readonly reloj: readonly number[];
  /**
   * En una escritura atómica, el suceso que la convierte en liberación: ella misma si es `release` o más
   * fuerte, o la última valla de liberación de su hilo antes de ella. `null` si no hay ninguno.
   */
  readonly liberador: IdEvento | null;
  /**
   * En una lectura atómica, las liberaciones cuya secuencia ha leído: con ellas se sincroniza si es
   * `acquire`, o se sincronizará una valla de adquisición posterior. En una valla de adquisición, aquellas
   * con las que se sincroniza.
   */
  readonly liberadores: readonly IdEvento[];
  /**
   * Las liberaciones de otros hilos con las que se sincroniza. Si una ocurre antes que otra, solo va la
   * última: la primera no añade nada.
   */
  readonly sincronizaCon: readonly IdEvento[];
}

export interface Hilo {
  /** Índice de la próxima línea que ejecutará. */
  readonly siguiente: number;
  readonly registros: Readonly<Record<string, number>>;
  /** Lo que ha hecho, en el orden del programa. */
  readonly eventos: readonly Evento[];
}

/** Dos accesos que chocan sin que ninguno ocurra antes que el otro, y al menos uno no es atómico. */
export interface Carrera {
  readonly primera: IdEvento;
  readonly segunda: IdEvento;
  readonly variable: string;
}

export interface Ejecucion {
  readonly hilos: readonly Hilo[];
  readonly iniciales: readonly Evento[];
  /** Orden de modificación de cada variable y cerrojo, empezando por la escritura inicial. */
  readonly modificaciones: Readonly<Record<string, readonly IdEvento[]>>;
  readonly carrera: Carrera | null;
}

export const idDeLinea = (hilo: number, linea: number): IdEvento => `hilo-${hilo}/linea-${linea}`;

export const idInicial = (lugar: string): IdEvento => `variable-${lugar}/inicial`;

export function todosLosEventos(ejecucion: Ejecucion): readonly Evento[] {
  return [...ejecucion.iniciales, ...ejecucion.hilos.flatMap((hilo) => hilo.eventos)];
}

export function buscarEvento(ejecucion: Ejecucion, id: IdEvento | null): Evento | undefined {
  for (const { eventos } of ejecucion.hilos) {
    const suyo = eventos.find((evento) => evento.id === id);
    if (suyo !== undefined) return suyo;
  }
  return ejecucion.iniciales.find((evento) => evento.id === id);
}

export const escribe = (evento: Evento): boolean => evento.clase === 'escritura' || evento.clase === 'rmw';

export const lee = (evento: Evento): boolean => evento.clase === 'lectura' || evento.clase === 'rmw';

/** «a ocurre antes que b». Ningún suceso ocurre antes que sí mismo, y los valores iniciales, antes que todo. */
export function ocurreAntes(a: Evento, b: Evento): boolean {
  if (a.id === b.id || b.hilo === 0) return false;
  if (a.hilo === 0) return true;
  return (b.reloj[a.hilo - 1] ?? 0) >= a.linea;
}

export function unir(a: readonly number[], b: readonly number[]): readonly number[] {
  return a.map((valor, posicion) => Math.max(valor, b[posicion] ?? 0));
}

/**
 * Escrituras que encabezan una secuencia de liberación a la que pertenece `escritura`: ella misma y,
 * mientras sea una lectura-modificación-escritura, aquella de la que leyó. Desde C++20 la secuencia la
 * forman la cabeza y las operaciones de ese tipo que la siguen sin interrupción ([intro.races] 5).
 */
export function cabezas(ejecucion: Ejecucion, escritura: Evento): readonly Evento[] {
  const cadena = [escritura];
  for (let actual: Evento | undefined = escritura; actual?.clase === 'rmw';) {
    actual = buscarEvento(ejecucion, actual.fuente);
    if (actual !== undefined) cadena.push(actual);
  }
  return cadena;
}

/**
 * Sitio de un acceso en el orden de coherencia de su variable: cada escritura, detrás de la anterior, y
 * cada lectura, justo detrás de la escritura que lee. Dos lecturas de la misma escritura empatan.
 */
export function nivelDe(ejecucion: Ejecucion, evento: Evento): number {
  const modificaciones = ejecucion.modificaciones[evento.variable ?? ''] ?? [];
  if (escribe(evento)) return 2 * modificaciones.indexOf(evento.id);
  return 2 * modificaciones.indexOf(evento.fuente ?? '') + 1;
}

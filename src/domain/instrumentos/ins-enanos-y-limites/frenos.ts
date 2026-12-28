/**
 * Los tres tiempos del capítulo por cada mil pasos: las cuentas, que se reparten entre los hilos, traer las líneas, que es de
 * todos, y la cadena, cuando cada paso espera al anterior. Manda el mayor.
 */
export const CALCULOS = ['parejas', 'plantilla', 'enlaces', 'automata'] as const;
export type Calculo = (typeof CALCULOS)[number];

/** Un núcleo de 4 GHz que hace cuatro instrucciones por ciclo hace dieciséis en un nanosegundo. */
const POR_NANOSEGUNDO = 16;
const BYTES_POR_LINEA = 64;
/** Lo que se midió en el capítulo de la DRAM: gigabytes por segundo leyendo de seguido, y nanosegundos por salto. */
export const MEMORIA = { ancho: 33.73, salto: 116.5 } as const;
/** Cuatro ciclos para leer la tabla de la primera caché y dos para la dirección, a cuatro por nanosegundo. */
const LETRA = 6 / 4;

export interface Medido {
  /** Instrucciones y líneas que hay que traer por cada mil pasos, contadas con una caché simulada. */
  readonly instrucciones: number;
  readonly lineas: number;
  /** Lo que tarda cada paso en dar lo que necesita el siguiente, en nanosegundos. Cero si no lo necesita. */
  readonly eslabon: number;
}
export const MEDIDOS: Readonly<Record<Calculo, Medido>> = {
  parejas: { instrucciones: 4844, lineas: 0.5, eslabon: 0 },
  plantilla: { instrucciones: 9990, lineas: 124.9, eslabon: 0 },
  enlaces: { instrucciones: 3000, lineas: 1000, eslabon: MEMORIA.salto },
  automata: { instrucciones: 7000, lineas: 15.6, eslabon: LETRA },
};

/** Un cálculo que pone el lector, también por cada mil pasos. */
export interface Tuyo {
  /** En nanosegundos y con un hilo. */
  readonly cuentas: number;
  readonly lineas: number;
  /** Los ciclos que espera cada paso al anterior. Cero si no lo espera. */
  readonly cadena: number;
}
const CICLOS_POR_NANOSEGUNDO = 4;
export const comoMedido = ({ cuentas, lineas, cadena }: Tuyo): Medido => ({
  instrucciones: cuentas * POR_NANOSEGUNDO,
  lineas,
  eslabon: cadena / CICLOS_POR_NANOSEGUNDO,
});

export const FRENOS = ['cuentas', 'lineas', 'cadena'] as const;
export type Freno = (typeof FRENOS)[number];
/** Nanosegundos por cada mil pasos. */
export type Tiempos = Readonly<Record<Freno, number>>;

/** Lo que se tarda en cada cosa con unos hilos. Si la memoria da todo lo que se le pida, traer las líneas no cuesta nada. */
export function tiemposDe(
  { instrucciones, lineas, eslabon }: Medido,
  hilos: number,
  sinFin: boolean,
): Tiempos {
  return {
    cuentas: instrucciones / POR_NANOSEGUNDO / hilos,
    lineas: sinFin ? 0 : (lineas * BYTES_POR_LINEA) / MEMORIA.ancho,
    cadena: eslabon * 1000,
  };
}
/** Lo que tarda todo, que es lo que tarda lo más lento, y qué es. Si empatan, manda el que no se puede repartir. */
export function elQueManda(tiempos: Tiempos): Freno {
  return FRENOS.reduce((mayor, uno) => (tiempos[uno] >= tiempos[mayor] ? uno : mayor));
}
export const tardaCon = (medido: Medido, hilos: number, sinFin: boolean): number => {
  const tiempos = tiemposDe(medido, hilos, sinFin);
  return tiempos[elQueManda(tiempos)];
};

/** Hasta cuántos hilos mandan las cuentas. `Infinity` si nada más frena, y cero si no mandan ni con uno. */
export function hastaCuantos(medido: Medido, sinFin: boolean): number {
  const { cuentas, lineas, cadena } = tiemposDe(medido, 1, sinFin);
  const suelo = Math.max(lineas, cadena);
  return suelo === 0 ? Number.POSITIVE_INFINITY : suelo >= cuentas ? 0 : cuentas / suelo;
}

/* — Los trece ————————————————————————————————————————————————————————————————— */

/** Lo que contestaron en Berkeley en 2006, con los nombres de la tabla del capítulo. */
export type FrenoDeBerkeley = 'cuentas' | 'ancho' | 'latencia' | 'depende' | 'no-se-sabe' | 'nada';
export interface Enano {
  readonly nombre: string;
  readonly freno: FrenoDeBerkeley;
  /** Si además tiene una parte que frena otra cosa. */
  readonly tambien?: FrenoDeBerkeley;
}
export const ENANOS: readonly Enano[] = [
  { nombre: 'Álgebra lineal densa', freno: 'cuentas' },
  { nombre: 'Álgebra lineal dispersa', freno: 'cuentas', tambien: 'ancho' },
  { nombre: 'Métodos espectrales', freno: 'latencia' },
  { nombre: 'N cuerpos', freno: 'cuentas' },
  { nombre: 'Rejillas regulares', freno: 'ancho' },
  { nombre: 'Rejillas irregulares', freno: 'latencia' },
  { nombre: 'MapReduce', freno: 'depende' },
  { nombre: 'Lógica combinacional', freno: 'cuentas', tambien: 'ancho' },
  { nombre: 'Recorrer un grafo', freno: 'latencia' },
  { nombre: 'Programación dinámica', freno: 'latencia' },
  { nombre: 'Vuelta atrás, ramificar y podar', freno: 'no-se-sabe' },
  { nombre: 'Modelos gráficos', freno: 'no-se-sabe' },
  { nombre: 'Autómatas finitos', freno: 'nada' },
];
/** A cuál se parece cada cálculo, por su número en la lista. */
export const SU_ENANO: Readonly<Record<Calculo, number>> = {
  parejas: 4,
  plantilla: 5,
  enlaces: 9,
  automata: 13,
};

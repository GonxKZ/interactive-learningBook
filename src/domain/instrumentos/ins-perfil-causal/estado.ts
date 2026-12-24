/** Una ronda de varios hilos: todos salen a la vez y hasta que no acaban todos no empieza la siguiente. En milisegundos. */

export type Nombre = 'A' | 'B' | 'C';

export interface Trabajo {
  readonly nombre: Nombre;
  /** Cuántas veces llama a su función. */
  readonly trozos: number;
  /** Lo que tarda cada una. */
  readonly dura: number;
}

export interface Configuracion {
  readonly hilos: readonly Trabajo[];
  /** Lo que se paran los demás cada vez que ese hilo acaba un trozo; `null` si no se perdona nada. */
  readonly perdon: { readonly a: Nombre; readonly ms: number } | null;
}

export interface Tramo {
  readonly tipo: 'trabaja' | 'parado';
  readonly desde: number;
  readonly hasta: number;
}

export interface Hilo extends Trabajo {
  readonly tramos: readonly Tramo[];
  readonly acabado: boolean;
}

export interface Estado {
  readonly perdon: Configuracion['perdon'];
  readonly hilos: readonly Hilo[];
  /** Las veces que el lector ha mejorado una función. */
  readonly mejoras: number;
}

export type Accion = { readonly tipo: 'seguir' } | { readonly tipo: 'mejorar'; readonly hilo: Nombre };

export const partida = ({ hilos, perdon }: Configuracion): Estado => ({
  perdon,
  hilos: hilos.map((hilo) => ({ ...hilo, tramos: [], acabado: false })),
  mejoras: 0,
});

export const libreEn = ({ tramos }: Hilo): number => tramos.at(-1)?.hasta ?? 0;

const suma = (tramos: readonly Tramo[]): number =>
  tramos.reduce((total, { desde, hasta }) => total + hasta - desde, 0);

export const tramosDe = ({ tramos }: Hilo, tipo: Tramo['tipo']): readonly Tramo[] =>
  tramos.filter((tramo) => tramo.tipo === tipo);

export const trabajado = (hilo: Hilo): number => suma(tramosDe(hilo, 'trabaja'));
export const parado = (hilo: Hilo): number => suma(tramosDe(hilo, 'parado'));

/** Las pausas que han repartido hasta ese momento los trozos que se perdonan. */
export function pausas({ perdon, hilos }: Estado, momento = Infinity): number {
  if (perdon === null) return 0;
  const suyos = hilos
    .filter(({ nombre }) => nombre === perdon.a)
    .flatMap((hilo) => tramosDe(hilo, 'trabaja'));
  return suyos.filter(({ hasta }) => hasta <= momento).length * perdon.ms;
}

/** El que antes se queda libre de los que no han acabado. */
export const leToca = ({ hilos }: Estado): Hilo | null =>
  hilos.reduce<Hilo | null>(
    (primero, hilo) =>
      hilo.acabado || (primero !== null && libreEn(primero) <= libreEn(hilo)) ? primero : hilo,
    null,
  );

export const acabada = (estado: Estado): boolean => leToca(estado) === null;

/** Hasta dónde está contada la ronda. */
export const momento = (estado: Estado): number => {
  const hilo = leToca(estado);
  return hilo === null ? Math.max(...estado.hilos.map(libreEn)) : libreEn(hilo);
};

/** Lo que tardaría sin las pausas. Solo vale cuando ha acabado. */
export const sinPausas = (estado: Estado): number => momento(estado) - pausas(estado);

export const conHilo = (estado: Estado, nuevo: Hilo): Estado => ({
  ...estado,
  hilos: estado.hilos.map((hilo) => (hilo.nombre === nuevo.nombre ? nuevo : hilo)),
});

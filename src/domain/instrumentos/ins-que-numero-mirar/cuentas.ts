/**
 * Las cuentas de memoria del instrumento. Cada proceso ve una tabla repartida en trozos, que puede compartir
 * con otros, y tiene además algo que es solo suyo. Las medidas van en MiB.
 */

export const MIB_POR_TROZO = 10;

export interface Proceso {
  readonly n: number;
  /** Qué trozo de memoria física hay detrás de cada parte de su tabla. */
  readonly trozos: readonly number[];
}

export interface Maquina {
  readonly total: number;
  /** Lo que usa el sistema operativo para sí. */
  readonly sistema: number;
  /** Lo que los procesos tienen para ellos solos, además de la tabla. */
  readonly propia: number;
  /** Páginas de archivos leídos, que se pueden quitar de la memoria cuando haga falta. */
  readonly cache: number;
  readonly procesos: readonly Proceso[];
}

export interface Cuentas {
  readonly residente: number;
  readonly proporcional: number;
  readonly unica: number;
}

export const cuantosVen = ({ procesos }: Maquina, trozo: number): number =>
  procesos.filter(({ trozos }) => trozos.includes(trozo)).length;

export function cuentasDe(maquina: Maquina, n: number): Cuentas | null {
  const proceso = maquina.procesos.find((uno) => uno.n === n);
  if (proceso === undefined) return null;
  const miradas = proceso.trozos.map((trozo) => cuantosVen(maquina, trozo));
  return {
    residente: maquina.propia + miradas.length * MIB_POR_TROZO,
    proporcional: maquina.propia + miradas.reduce((suma, cuantos) => suma + MIB_POR_TROZO / cuantos, 0),
    unica: maquina.propia + miradas.filter((cuantos) => cuantos === 1).length * MIB_POR_TROZO,
  };
}

/** Lo que gastan los programas: cada trozo se cuenta una vez, lo vea quien lo vea. */
export const ocupada = ({ procesos, propia }: Maquina): number =>
  procesos.length * propia + new Set(procesos.flatMap(({ trozos }) => trozos)).size * MIB_POR_TROZO;

export const archivos = ({ cache }: Maquina): number => cache;

/** Lo que apunta el grupo de control: lo que gastan sus programas y los archivos que han leído. */
export const cuentaDelGrupo = (maquina: Maquina): number => ocupada(maquina) + archivos(maquina);

export const libre = (maquina: Maquina): number => maquina.total - maquina.sistema - cuentaDelGrupo(maquina);

/** La libre y la que se puede recuperar olvidando archivos. */
export const disponible = (maquina: Maquina): number => libre(maquina) + archivos(maquina);

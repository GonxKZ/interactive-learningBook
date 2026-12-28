/** Lo que tarda en llegar a la GPU una cantidad de datos, según en cuántas copias se mande. Tiempos en microsegundos. */

/** Dar la orden, que la GPU la recoja y enterarse de que ha acabado. Es lo que tarda una copia de cuatro bytes. */
export const FIJO = 10;
/** Lo que pasa por el enlace cuando va lleno, en bytes por microsegundo. */
export const ENLACE = 13_400;
/** Las más que se hacen, para poder verlas una a una. */
export const MAS_COPIAS = 16;

export interface Encargo {
  readonly bytes: number;
  /** En cuántas copias iguales se reparten. */
  readonly copias: number;
}

/** Lo que pasa el enlace llevando datos en una copia. */
export const llevando = ({ bytes, copias }: Encargo): number => bytes / copias / ENLACE;
export const unaCopia = (encargo: Encargo): number => FIJO + llevando(encargo);
export const total = (encargo: Encargo): number => encargo.copias * unaCopia(encargo);
/** Lo que duraría la peor manera de mandarlo. Con ella se dibujan todas a la misma escala. */
export const laPeor = ({ bytes }: Encargo): number => total({ bytes, copias: MAS_COPIAS });

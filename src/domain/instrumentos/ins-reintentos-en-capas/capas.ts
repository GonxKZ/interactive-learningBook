/**
 * Lo que le llega a la base de datos cuando no contesta y los servicios de encima insisten. Son las dos funciones de `capas.py`,
 * apuntando además cuántas veces se llama a cada servicio.
 */
export interface Pila {
  /** Los intentos de cada servicio, del que está más arriba al que habla con la base de datos. */
  readonly intentos: readonly number[];
  /** El de abajo avisa de que no se reintente, y los demás lo pasan hacia arriba. */
  readonly avisa: boolean;
}
export const COMO_MUCHO = 4;

/** Los intentos que cuentan de verdad. Si el de abajo avisa, los demás llaman una vez y no insisten. */
export const losQueInsisten = ({ intentos, avisa }: Pila): readonly number[] =>
  avisa ? intentos.map((suyos, i) => (i === intentos.length - 1 ? suyos : 1)) : intentos;

/** Cuántas veces se llama a cada servicio y, al final, a la base de datos. */
export const llamadas = (pila: Pila): readonly number[] =>
  losQueInsisten(pila).reduce<readonly number[]>((van, suyos) => [...van, (van.at(-1) ?? 1) * suyos], [1]);
export const enLaBase = (pila: Pila): number => llamadas(pila).at(-1) ?? 1;
/** Todas, menos la de quien lo pide. */
export const enTotal = (pila: Pila): number =>
  llamadas(pila)
    .slice(1)
    .reduce((suma, suyas) => suma + suyas, 0);

/**
 * Cuántas han llegado a la base de datos en cada paso. En el primero baja la petición, y en cada uno de los siguientes se rinde un
 * servicio más, empezando por el de abajo.
 */
export const enCadaPaso = (pila: Pila): readonly number[] => {
  const deAbajoArriba = [...losQueInsisten(pila)].reverse();
  return deAbajoArriba.reduce<readonly number[]>((van, suyos) => [...van, (van.at(-1) ?? 1) * suyos], [1]);
};

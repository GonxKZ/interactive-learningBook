/** La vida de cada línea, prueba a prueba: en cuáles se fue y volvió, y en cuál se fue del todo. */
import type { Paso } from '#dominio/instrumentos/ins-reductor-de-casos/motor.ts';

/** Las pruebas se cuentan desde cero. */
export interface Vida {
  /** Se probó sin ella y hubo que volver a ponerla. */
  readonly vuelve: readonly number[];
  /** La que se la llevó, si no sigue en el programa. */
  readonly seVa: number | null;
}

export function vidaDe(numero: number, pasos: readonly Paso[]): Vida {
  const cual = pasos.findIndex(({ quedan }) => !quedan.includes(numero));
  const seVa = cual === -1 ? null : cual;
  const suyas = pasos.slice(0, seVa ?? pasos.length);
  return {
    vuelve: suyas.flatMap(({ probadas }, prueba) => (probadas.includes(numero) ? [] : [prueba])),
    seVa,
  };
}

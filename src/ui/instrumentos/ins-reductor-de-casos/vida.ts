/** La vida de cada línea, prueba a prueba, como un trazo que se corta donde se probó sin ella. */
import type { Paso } from '#dominio/instrumentos/ins-reductor-de-casos/motor.ts';

export interface Vida {
  /** Las pruebas en las que estaba en el programa que se ejecutó. */
  readonly esta: string;
  /** Aquellas en las que se probó sin ella y hubo que volver a ponerla. */
  readonly vuelve: string;
}

/** Cada prueba es una columna de ancho 1. Las que van seguidas son un solo trazo. */
const trazo = (columnas: readonly number[]): string => {
  const suyas = new Set(columnas);
  return columnas
    .filter((una) => !suyas.has(una - 1))
    .map((desde) => {
      let hasta = desde + 1;
      while (suyas.has(hasta)) hasta += 1;
      return `M${desde} 0H${hasta}V1H${desde}z`;
    })
    .join('');
};

export function vidaDe(numero: number, pasos: readonly Paso[]): Vida {
  const esta: number[] = [];
  const vuelve: number[] = [];
  for (const [prueba, { probadas, quedan }] of pasos.entries()) {
    if (probadas.includes(numero)) esta.push(prueba);
    else if (quedan.includes(numero)) vuelve.push(prueba);
  }
  return { esta: trazo(esta), vuelve: trazo(vuelve) };
}

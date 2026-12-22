/** Todo lo que se puede preparar en la mesa: cada petición, con cada tipo, con empate y sin él. */
import { LENGUAJES, PETICIONES, TIPOS } from '#dominio/laboratorios/lab06/cuando-se-queja/tipos.ts';
import type { Configuracion, Lenguaje } from '#dominio/laboratorios/lab06/cuando-se-queja/tipos.ts';

/** Las que se prueban en cada lenguaje, en el orden en que se guardan. */
export const CONFIGURACIONES: readonly Configuracion[] = PETICIONES.flatMap((pide) =>
  TIPOS.flatMap((tipo) => [false, true].map((empatan) => ({ pide, tipo, empatan }))),
);

export interface Caso {
  readonly lenguaje: Lenguaje;
  readonly configuracion: Configuracion;
}
export const CASOS: readonly Caso[] = LENGUAJES.flatMap((lenguaje) =>
  CONFIGURACIONES.map((configuracion) => ({ lenguaje, configuracion })),
);

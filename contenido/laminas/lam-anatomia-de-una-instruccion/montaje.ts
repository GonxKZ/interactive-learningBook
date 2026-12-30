/**
 * Tres instrucciones, bit a bit, entre los registros y la memoria en los que ocurre lo que mandan.
 *
 * En el papel están las tres. En los casos que hablan de una sola se quedan en la mesa ella, los registros y la
 * memoria, y al cambiarle un bit se ve qué otra cosa hace. Al hablar de un campo, el suyo se levanta un poco y los
 * demás se apagan.
 */
import type { Montaje } from '#dominio/montaje/montaje.ts';
import type { Estado } from './casos.ts';
import { mesa } from './mesa.ts';
import { tira } from './tira.ts';

export { estadoDelPaso, PASOS, REPOSO } from './casos.ts';

export const montaje = (estado: Estado): Montaje => ({
  metros: 0.01,
  pose: { mira: [0, 0, 0], distancia: 84, grados: 0, altura: 62 },
  solidos: [...estado.filas.flatMap((isa) => tira(isa, estado)), ...mesa(estado)],
});

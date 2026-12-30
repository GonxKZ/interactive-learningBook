/**
 * Nueve objetos hechos con ladrillos en los que cada tetón es un byte. En el papel y en el primer caso están los nueve en
 * la mesa, y en los demás se despeja y queda uno, con lo que vale cada trozo.
 */
import { verTodo } from '#dominio/montaje/formas.ts';
import type { Montaje } from '#dominio/montaje/montaje.ts';
import { REPOSO } from './casos.ts';
import type { Estado } from './casos.ts';
import { deCerca } from './de-cerca.ts';
import { laMesa } from './mesa.ts';

export { estadoDelPaso, REPOSO } from './casos.ts';
export type { Estado } from './casos.ts';

const solidosDe = (estado: Estado) => (estado.en === 'mesa' ? laMesa(estado.mira) : deCerca(estado.escena));

/** La misma en todos los pasos: si se calculara en cada uno, la lámina daría saltos. */
const POSE = verTodo(solidosDe(REPOSO), { grados: -8, altura: 56 });

export const montaje = (estado: Estado): Montaje => ({
  metros: 1e-2,
  pose: POSE,
  solidos: solidosDe(estado),
});

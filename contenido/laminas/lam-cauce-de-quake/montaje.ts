/**
 * Un nivel de Quake pequeño y la imagen que se saca de él. A la izquierda, el plano; delante, el árbol y las listas, que se
 * hacen con el nivel; detrás, lo que se hace en cada imagen, en cuatro pantallas y una caché, y la luz de una pared.
 */
import type { EstadoDelPaso } from '#dominio/montaje/contrato.ts';
import { conCamara, pasosDe } from '#dominio/montaje/formas.ts';
import type { Montaje, Solido } from '#dominio/montaje/montaje.ts';
import { CASOS, REPOSO } from './casos.ts';
import type { Estado } from './casos.ts';
import type { Superficie } from './imagen.ts';
import { pantallas } from './pantallas.ts';
import { plano } from './plano.ts';
import { taller } from './taller.ts';

export { REPOSO } from './casos.ts';
export type { Estado } from './casos.ts';

/** Las superficies que pasan por la caché en algún paso, sin repetir. */
const EN_LA_CACHE: readonly Superficie[] = [
  ...new Map(
    [REPOSO, ...Object.values(CASOS).flat()]
      .flatMap(({ cache }) => cache.bloques)
      .flatMap(({ de }) => (de === null ? [] : [[`${de.id}/${String(de.tamano)}`, de] as const])),
  ).values(),
];

const solidosDe = (estado: Estado): readonly Solido[] => [
  ...plano(estado),
  ...taller(estado),
  ...pantallas(estado, EN_LA_CACHE),
];

/** La misma en todos los pasos: si se calculara en cada uno, la lámina daría saltos. */
const POSE = conCamara(solidosDe(REPOSO), { grados: -6, altura: 52 }).pose;

export const montaje = (estado: Estado): Montaje => ({
  metros: 0.01,
  pose: POSE,
  solidos: solidosDe(estado),
});

export const estadoDelPaso = pasosDe<Estado>(CASOS) satisfies EstadoDelPaso<Estado>;

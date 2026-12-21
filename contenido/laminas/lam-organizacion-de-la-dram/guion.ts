/**
 * Por dónde se pasa al abrir la lámina de la DRAM: de la placa que se coge con la mano al condensador donde está un
 * bit. Las cámaras están en las unidades de cada nivel: milímetros, décimas de milímetro, micras y centésimas de
 * micra.
 */
import type { Guion } from '#dominio/libro/recorrido.ts';
import type { Montaje } from '#dominio/montaje/montaje.ts';
import { dram, enReposo } from './montaje.ts';

const estado = enReposo();
const cerrada = dram(estado);
let abierta: Montaje | null = null;

export const guion: Guion = {
  // La fila se abre al llegar a ella y sigue abierta hasta el final.
  montajeEn: (parada) => (parada < 7 ? cerrada : (abierta ??= dram({ ...estado, abre: 1, bit: 1 }))),
  paradas: [
    { pieza: 'modulo', nivel: 0, pose: { mira: [0, 1, 1], distancia: 222, grados: -20, altura: 44 }, ancla: [-60, 1.3, -14] },
    { pieza: 'contacto', nivel: 0, pose: { mira: [22, 1, 9], distancia: 74, grados: -26, altura: 34 }, ancla: [8, 1.3, 11.5] },
    { pieza: 'canal/datos', nivel: 0, pose: { mira: [17, 1, 5], distancia: 52, grados: -10, altura: 52 }, ancla: [13, 1.35, 5] },
    { pieza: 'chip', nivel: 0, despiece: 0.2, pose: { mira: [16, 12, -5], distancia: 92, grados: -26, altura: 28 }, ancla: [12, 27, -5] },
    { pieza: 'patas-de-datos', nivel: 0, despiece: 0.4, pose: { mira: [16, 14, -5], distancia: 70, grados: -34, altura: 24 }, ancla: [13, 20, -2] },
    { pieza: 'banco', nivel: 0, despiece: 0.6, pose: { mira: [16, 15.5, -5.2], distancia: 40, grados: -24, altura: 46 }, ancla: [13.2, 15.7, -8] },
    { pieza: 'tesela', nivel: 1, ancla: [-4, 0.1, 0] },
    { pieza: 'fila', nivel: 1, pose: { mira: [0.4, 0, 2.94], distancia: 9, grados: -30, altura: 34 }, ancla: [-0.6, 0.05, 2.94] },
    { pieza: 'amplificador', nivel: 2 },
    { pieza: 'condensador', nivel: 3 },
    { pieza: 'transistor', nivel: 3, pose: { mira: [2726, 2, 1785], distancia: 74, grados: -20, altura: 14 } },
  ],
};

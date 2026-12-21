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
  reposo: { mira: [0, 0, 1], distancia: 176, grados: -17, altura: 47 },
  cuenta: ['bajar'],
  // La fila se abre al llegar a ella y sigue abierta hasta el final.
  montajeEn: (parada) => (parada < 8 ? cerrada : (abierta ??= dram({ ...estado, abre: 1, bit: 1 }))),
  paradas: [
    {
      pieza: 'modulo',
      nivel: 0,
      pose: { mira: [0, 0, 1], distancia: 172, grados: -24, altura: 42 },
      ancla: [-60, 1.3, -12],
      rotulo: { en: [9, 24], senala: [-64, 1.3, -11] },
    },
    {
      pieza: 'contacto',
      nivel: 0,
      pose: { mira: [17, 0, 8], distancia: 62, grados: -26, altura: 36 },
      ancla: [3, 1.3, 13],
      rotulo: { en: [62, 86], senala: [9, 1.3, 13.6] },
    },
    {
      pieza: 'canal/datos',
      nivel: 0,
      pose: { mira: [16, 0, 5], distancia: 44, grados: -12, altura: 52 },
      ancla: [14.6, 1.35, 9.6],
      rotulo: { en: [38, 88], senala: [-16, 1.35, 9.8] },
    },
    {
      pieza: 'spd',
      nivel: 0,
      pose: { mira: [0, 0, 4], distancia: 40, grados: -20, altura: 46 },
      ancla: [0, 2.2, 3.6],
      rotulo: { en: [45, 12], senala: [0, 2.4, 3.6] },
    },
    {
      pieza: 'chip',
      nivel: 0,
      despiece: 0.2,
      pose: { mira: [16, 13, -5], distancia: 96, grados: -26, altura: 26 },
      ancla: [12, 27.5, -1],
      rotulo: { en: [62, 9], senala: [16, 2.6, -8] },
    },
    {
      pieza: 'patas-de-datos',
      nivel: 0,
      despiece: 0.4,
      pose: { mira: [16, 15, -5], distancia: 66, grados: -34, altura: 24 },
      ancla: [13, 20, -2],
    },
    {
      pieza: 'banco',
      nivel: 0,
      despiece: 0.6,
      pose: { mira: [16, 15.5, -5.2], distancia: 36, grados: -24, altura: 46 },
      ancla: [13.2, 15.7, -8],
    },
    { pieza: 'tesela', nivel: 1, ancla: [-4, 0.1, 0] },
    {
      pieza: 'fila',
      nivel: 1,
      pose: { mira: [0.4, 0, 2.94], distancia: 9, grados: -30, altura: 34 },
      ancla: [-0.6, 0.05, 2.94],
    },
    { pieza: 'amplificador', nivel: 2 },
    { pieza: 'condensador', nivel: 3 },
    {
      pieza: 'transistor',
      nivel: 3,
      pose: { mira: [2726, 2, 1785], distancia: 74, grados: -20, altura: 14 },
    },
  ],
};

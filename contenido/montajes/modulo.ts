/**
 * Un módulo DDR3 de 2 GiB, en milímetros. La placa, los contactos y los ocho chips van a su tamaño; la forma de lo
 * que hay dentro del chip es una ilustración.
 */
import type { Montaje, Solido } from '#dominio/montaje/montaje.ts';

const ABIERTO = 2;
const xDeChip = (n: number): number => -56.9 + n * 14.2 + (n >= 4 ? 10 : 0);
const X = xDeChip(ABIERTO);
const ocho = (hacer: (n: number) => Solido): Solido[] => Array.from({ length: 8 }, (_, n) => hacer(n));
const CARA = 1.27;

/** Por orden: lo primero que sale es lo que está a mano, y lo último, lo que hay dentro del chip. */
const TURNO = { contacto: 0, datos: 0.2, spd: 0.4, chip: 0.6, banco: 0.8, patas: 1 };

export const modulo: Montaje = {
  metros: 1e-3,
  pose: { mira: [2, 5, 1], distancia: 165, grados: -20, altura: 44 },
  solidos: [
    {
      id: 'placa',
      pieza: 'modulo',
      forma: 'caja',
      en: [0, 0, -2],
      mide: [133.35, CARA, 26],
      material: 'laca',
    },
    {
      id: 'peine-izquierdo',
      pieza: 'modulo',
      forma: 'caja',
      en: [-38.6, 0, 13],
      mide: [53.1, CARA, 4],
      material: 'laca',
    },
    {
      id: 'peine-derecho',
      pieza: 'modulo',
      forma: 'caja',
      en: [27.9, 0, 13],
      mide: [74.6, CARA, 4],
      material: 'laca',
    },
    {
      id: 'contactos-izquierdos',
      pieza: 'contacto',
      forma: 'caja',
      en: [-63.2, CARA, 13.2],
      mide: [0.8, 0.08, 2.6],
      material: 'oro',
      copias: { cuantas: [50, 1, 1], paso: [1, 0, 0] },
      aparte: [0, 0, 7],
      turno: TURNO.contacto,
    },
    {
      id: 'contactos-derechos',
      pieza: 'contacto',
      forma: 'caja',
      en: [-7.2, CARA, 13.2],
      mide: [0.8, 0.08, 2.6],
      material: 'oro',
      copias: { cuantas: [70, 1, 1], paso: [1, 0, 0] },
      aparte: [0, 0, 7],
      turno: TURNO.contacto,
    },
    ...ocho((n) => ({
      id: `datos-${n}`,
      pieza: 'canal/datos',
      forma: 'caja',
      en: [xDeChip(n) - 3.5, CARA, 9.2],
      mide: [0.2, 0.05, 4.6],
      material: 'cobre',
      copias: { cuantas: [8, 1, 1], paso: [1, 0, 0] },
      aparte: [0, 5, 2],
      turno: TURNO.datos,
    })),
    {
      id: 'spd',
      pieza: 'spd',
      forma: 'caja',
      en: [0, CARA, 1],
      mide: [3, 0.8, 4.4],
      material: 'resina',
      aparte: [0, 14, 0],
      turno: TURNO.spd,
    },
    ...ocho((n) => ({
      id: `resistencias-${n}`,
      forma: 'caja',
      en: [xDeChip(n) - 3.5, CARA, 5],
      mide: [0.55, 0.45, 1.5],
      material: 'ceramica',
      copias: { cuantas: [8, 1, 1], paso: [1, 0, 0] },
    })),
    ...ocho((n) => ({
      id: `desacoplo-${n}`,
      forma: 'caja',
      en: [xDeChip(n) - 3.5, CARA, -11],
      mide: [0.55, 0.5, 1.1],
      material: 'ceramica',
      copias: { cuantas: [8, 1, 1], paso: [1, 0, 0] },
    })),
    ...ocho((n) => ({
      id: `chip-${n}`,
      pieza: 'chip',
      forma: 'caja',
      en: [xDeChip(n), CARA + (n === ABIERTO ? 0.5 : 0), -3],
      mide: [8, n === ABIERTO ? 0.5 : 1, 10.5],
      material: 'resina',
      aparte: [0, n === ABIERTO ? 34 : 7, 0],
      turno: TURNO.chip,
    })),
    {
      id: 'dado',
      forma: 'caja',
      en: [X, CARA + 0.3, -3],
      mide: [7, 0.1, 9.2],
      material: 'silicio',
      aparte: [0, 20, 0],
      turno: TURNO.banco,
    },
    {
      id: 'bancos',
      pieza: 'banco',
      forma: 'caja',
      en: [X - 2.55, CARA + 0.4, -5.2],
      mide: [1.5, 0.08, 4],
      material: 'silicio',
      tono: 0.6,
      copias: { cuantas: [4, 1, 2], paso: [1.7, 0, 4.4] },
      aparte: [0, 21, 0],
      turno: TURNO.banco,
    },
    {
      id: 'sustrato',
      forma: 'caja',
      en: [X, CARA + 0.18, -3],
      mide: [7.8, 0.12, 10.3],
      material: 'laca',
      aparte: [0, 9, 0],
      turno: TURNO.patas,
    },
    {
      id: 'bolas',
      pieza: 'patas-de-datos',
      forma: 'cilindro',
      en: [X - 2.4, CARA, -7.2],
      mide: [0.45, 0.18, 0.45],
      material: 'estaño',
      copias: { cuantas: [3, 1, 13], paso: [0.8, 0, 0.7] },
      aparte: [0, 7, 0],
      turno: TURNO.patas,
    },
    {
      id: 'bolas-de-enfrente',
      pieza: 'patas-de-datos',
      forma: 'cilindro',
      en: [X + 0.8, CARA, -7.2],
      mide: [0.45, 0.18, 0.45],
      material: 'estaño',
      copias: { cuantas: [3, 1, 13], paso: [0.8, 0, 0.7] },
      aparte: [0, 7, 0],
      turno: TURNO.patas,
    },
  ],
};

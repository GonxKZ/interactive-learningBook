/**
 * El mapa de las ocho páginas, en una hoja de 300 por 208. Las páginas están puestas de modo que ninguna flecha cruza a
 * otra, y cada una lleva escrita su clase a mitad de camino.
 */
import type { Pagina } from '#dominio/instrumentos/ins-recorridos/wiki.ts';

export const HOJA = { ancho: 300, alto: 208 } as const;
export const PAPEL = { ancho: 50, alto: 28 } as const;

export type Punto = readonly [x: number, y: number];

export const SITIOS: Readonly<Record<Pagina, Punto>> = {
  inicio: [27, 29],
  te: [150, 29],
  hoja: [273, 29],
  cafe: [27, 104],
  agua: [150, 104],
  taza: [273, 104],
  grano: [27, 188],
  molino: [150, 188],
};

/** Donde se dibuja la pila: la esquina en la que no hay ninguna página. */
export const LA_PILA = { x: 192, y: 122, ancho: 106, alto: 84 } as const;

export interface Flecha {
  readonly de: Pagina;
  readonly a: Pagina;
  readonly traza: string;
  /** Dónde acaba y hacia dónde mira, en grados desde la derecha y en el sentido de las agujas. */
  readonly punta: readonly [x: number, y: number, grados: number];
  /** El centro de lo que lleva escrito. */
  readonly letrero: Punto;
}

export const FLECHAS: readonly Flecha[] = [
  { de: 'inicio', a: 'cafe', traza: 'M27 43V84', punta: [27, 90, 90], letrero: [27, 65] },
  { de: 'inicio', a: 'te', traza: 'M52 29H119', punta: [125, 29, 0], letrero: [87, 29] },
  { de: 'cafe', a: 'grano', traza: 'M27 118V168', punta: [27, 174, 90], letrero: [27, 146] },
  {
    ...{ de: 'cafe', a: 'molino', traza: 'M52 111C104 112 144 132 148 168' },
    ...{ punta: [149, 174, 82], letrero: [122, 132] },
  },
  { de: 'cafe', a: 'agua', traza: 'M52 99H119', punta: [125, 99, 0], letrero: [87, 99] },
  { de: 'grano', a: 'molino', traza: 'M52 191H119', punta: [125, 191, 0], letrero: [87, 191] },
  {
    ...{ de: 'molino', a: 'cafe', traza: 'M125 182C86 178 52 160 42 124' },
    ...{ punta: [40, 118, 252], letrero: [74, 163] },
  },
  { de: 'agua', a: 'taza', traza: 'M175 104H242', punta: [248, 104, 0], letrero: [211, 104] },
  { de: 'te', a: 'hoja', traza: 'M175 23Q211 5 243 20', punta: [248, 23, 26], letrero: [211, 14] },
  { de: 'hoja', a: 'te', traza: 'M248 35Q211 53 180 38', punta: [175, 35, 206], letrero: [211, 44] },
  { de: 'te', a: 'agua', traza: 'M150 43V84', punta: [150, 90, 90], letrero: [150, 66] },
  { de: 'hoja', a: 'taza', traza: 'M273 43V84', punta: [273, 90, 90], letrero: [273, 66] },
];

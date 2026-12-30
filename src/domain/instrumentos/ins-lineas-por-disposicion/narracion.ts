import type { Narracion } from '#dominio/laboratorios/nucleo/motor.ts';
import { PARTICULAS } from './disposicion.ts';
import type { Disposicion, Recorrido } from './disposicion.ts';

export type Suceso =
  | {
      readonly tipo: 'tratada';
      readonly recorrido: Recorrido;
      readonly particula: number;
      readonly nuevas: readonly number[];
      readonly tocadas: readonly number[];
    }
  | { readonly tipo: 'acabado' }
  | { readonly tipo: 'vuelta-a-empezar'; readonly disposicion: Disposicion; readonly recorrido: Recorrido };

export const idDeLinea = (linea: number): string => `memoria/linea-${linea}`;

export const COMO: Readonly<Record<Disposicion, string>> = {
  juntas: 'cada partícula entera, una detrás de otra',
  calientes: 'lo que se usa al mover por un lado y lo de pintar por otro',
  columnas: 'un array por campo',
  bloques: 'bloques de 16 partículas, con un campo detrás de otro',
};

export const QUE: Readonly<Record<Recorrido, string>> = {
  mover: 'mover las 32',
  'solo-la-x': 'leer la x de las 32',
  'una-suelta': 'mover una sola',
  pintar: 'pintar las 32',
};

const VERBO: Readonly<Record<Recorrido, string>> = {
  mover: 'Se mueve',
  'solo-la-x': 'Se lee la x de',
  'una-suelta': 'Se mueve',
  pintar: 'Se pinta',
};

const lineas = (cuales: readonly number[]): string =>
  cuales.length === 1
    ? `la línea ${cuales[0] ?? 0}`
    : `las líneas ${cuales.slice(0, -1).join(', ')} y ${cuales.at(-1) ?? 0}`;

export function narrar(suceso: Suceso): Narracion {
  switch (suceso.tipo) {
    case 'tratada': {
      const { recorrido, particula, nuevas, tocadas } = suceso;
      const viaje =
        nuevas.length === 0
          ? `Lo que hace falta ya está, en ${lineas(tocadas)}.`
          : `Hay que traer ${lineas(nuevas)}.`;
      return {
        texto: `${VERBO[recorrido]} la partícula ${particula}. ${viaje}`,
        piezas: [...(nuevas.length === 0 ? [] : ['memoria']), ...tocadas.map(idDeLinea), 'cuenta'],
      };
    }
    case 'acabado':
      return { texto: 'Ya no quedan partículas. Cambia la manera de guardarlas o lo que se hace con ellas.' };
    case 'vuelta-a-empezar':
      return {
        texto: `La caché se vacía. Se van a guardar así, ${COMO[suceso.disposicion]}, y el trabajo es ${QUE[suceso.recorrido]}.`,
        piezas: ['memoria', 'cuenta', ...Array.from({ length: PARTICULAS }, (_, linea) => idDeLinea(linea))],
      };
  }
}

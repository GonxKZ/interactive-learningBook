/** Las piezas del índice: el patrón, las dos columnas y las filas que quedan. */
import type { PiezaViva } from '#dominio/laboratorios/nucleo/motor.ts';
import type { Estado } from './motor.ts';
import { enFilas } from './palabras.ts';

const TODAS = ['patron', 'ele', 'efe', 'quedan'] as const;
export const piezas = (): readonly string[] => TODAS;

const suelta = (id: string, nombre: string, valor: string, explicacion: string): PiezaViva => ({
  ...{ id, nombre, valor, explicacion },
  ...{ padre: null, partes: [], relaciones: [] },
});

export function examinar(estado: Estado, id: string): PiezaViva | null {
  const { indice, patron, leidas, desde, hasta } = estado;
  const trozo = patron.slice(patron.length - leidas);
  switch (id) {
    case 'patron':
      return suelta(
        id,
        'El patrón',
        leidas === 0 ? `«${patron}», sin leer` : `«${patron}», leído hasta «${trozo}»`,
        'Se lee de la última letra a la primera. Lo que mida el texto no cambia cuántas letras hay que leer.',
      );
    case 'ele':
      return suelta(
        id,
        'La columna L',
        indice.ultima.join(''),
        'La última letra de cada vuelta. Es lo único que se guarda, y cada letra va en el texto justo delante de la de F de su fila.',
      );
    case 'efe':
      return suelta(
        id,
        'La columna F',
        indice.primera.join(''),
        'Las mismas letras en orden. No se guarda, porque basta con saber cuántas hay de cada una.',
      );
    case 'quedan':
      return suelta(
        id,
        'Las filas que quedan',
        desde >= hasta ? 'ninguna' : `${enFilas(hasta - desde)}, desde la ${desde}`,
        leidas === 0
          ? 'Al empezar valen todas, porque no se ha leído nada.'
          : desde >= hasta
            ? 'Lo que se ha leído no está en el texto.'
            : `Son las que empiezan por «${trozo}», y siempre están seguidas.`,
      );
    default:
      return null;
  }
}

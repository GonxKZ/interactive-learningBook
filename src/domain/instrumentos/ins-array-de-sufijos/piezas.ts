/** Las piezas de la búsqueda: el texto, el patrón, los finales y lo que se ha mirado. */
import type { PiezaViva } from '#dominio/laboratorios/nucleo/motor.ts';
import { comoVa } from './filas.ts';
import type { Como } from './filas.ts';
import type { Estado } from './motor.ts';

export const deFinal = (sitio: number): string => `final-${sitio}`;

export const piezas = ({ sa }: Estado): readonly string[] => [
  'texto',
  'patron',
  ...sa.map(deFinal),
  'mirado',
];

const DICE: Readonly<Record<Como, string>> = {
  antes: 'va antes que el patrón',
  despues: 'va después que el patrón',
  dentro: 'empieza por el patrón',
  pendiente: 'por mirar',
};

const suelta = (id: string, nombre: string, valor: string, explicacion: string): PiezaViva => ({
  ...{ id, nombre, valor, explicacion },
  ...{ padre: null, partes: [], relaciones: [] },
});

function examinarFinal(estado: Estado, sitio: number): PiezaViva | null {
  const fila = estado.sa.indexOf(sitio);
  if (fila === -1) return null;
  return suelta(
    deFinal(sitio),
    `El final que empieza en el ${sitio}`,
    `«${estado.texto.slice(sitio)}», ${DICE[comoVa(estado, fila)]}`,
    `En el array solo está el ${sitio}. Las letras se leen en el texto, desde ese sitio.`,
  );
}

const cuantas = (numero: number, una: string, varias: string): string =>
  `${numero} ${numero === 1 ? una : varias}`;

/** Lo que lleva mirado, que es también lo que se escribe al pie del dibujo. */
export const loMirado = ({ miradas, letras }: Estado): string =>
  `${cuantas(miradas.length, 'fila', 'filas')} y ${cuantas(letras, 'letra', 'letras')}`;

export function examinar(estado: Estado, id: string): PiezaViva | null {
  const { texto, patron, sa, miradas } = estado;
  switch (id) {
    case 'texto':
      return suelta(
        id,
        'El texto',
        miradas.length === 0
          ? `«${texto}», sin leer`
          : `«${texto}», leído desde ${miradas.map((fila) => String(sa[fila])).join(', ')}`,
        'Los arcos van de un sitio a otro en el orden en que se han leído. Dos filas que están juntas en la lista caen lejos en el texto.',
      );
    case 'patron':
      return suelta(
        id,
        'El patrón',
        `«${patron}»`,
        'En cada fila se vuelve a comparar desde la primera letra, hasta que alguna es distinta.',
      );
    case 'mirado':
      return suelta(
        id,
        'Lo que se ha mirado',
        loMirado(estado),
        'Cada fila que se mira parte por la mitad las que faltan.',
      );
    default: {
      const [, sitio] = /^final-(0|[1-9]\d?)$/u.exec(id) ?? [];
      return sitio === undefined ? null : examinarFinal(estado, Number(sitio));
    }
  }
}

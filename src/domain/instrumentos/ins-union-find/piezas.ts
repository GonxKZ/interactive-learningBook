/** Las piezas del bosque: los elementos con sus enlaces, los dos arrays y lo que ha costado. */
import type { PiezaViva } from '#dominio/laboratorios/nucleo/motor.ts';
import { alturaDe, grupoDe, jefeDe, profundidadDe } from './conjuntos.ts';
import type { Estado } from './motor.ts';
import { enCifra, enLetra } from './palabras.ts';

export const idDe = (quien: number): string => `elemento-${quien}`;

export const piezas = ({ padre, porRango }: Estado): readonly string[] => [
  ...padre.map((_, quien) => idDe(quien)),
  ...(porRango ? ['rango'] : []),
  'padre',
  'altura',
  'enlaces',
];

const cifra = (nombre: string, valor: number) =>
  ({ nombre, valor: String(valor), categoria: 'ilustracion' }) as const;

function examinarJefe({ padre, rango, porRango }: Estado, quien: number): PiezaViva {
  const suyos = grupoDe(padre, quien).length;
  return {
    id: idDe(quien),
    padre: null,
    nombre: `El ${quien}`,
    valor: 'se apunta a sí mismo',
    explicacion:
      suyos === 1
        ? 'Está solo, y es el jefe de un grupo en el que no hay nadie más.'
        : `Es el jefe de un grupo de ${enLetra(suyos, 'elemento')}. Desde cualquiera de los demás se llega a él siguiendo enlaces.`,
    cifras: [cifra('Elementos en su grupo', suyos), ...(porRango ? [cifra('Rango', rango[quien] ?? 0)] : [])],
    partes: [],
    relaciones: [],
  };
}

function examinarElemento(estado: Estado, quien: number): PiezaViva | null {
  const { padre } = estado;
  const de = padre[quien];
  if (de === undefined) return null;
  if (de === quien) return examinarJefe(estado, quien);
  const lejos = profundidadDe(padre, quien);
  return {
    id: idDe(quien),
    padre: null,
    nombre: `El ${quien}`,
    valor: `cuelga del ${de}`,
    explicacion:
      lejos === 1
        ? 'Está a un enlace de su jefe, que es lo menos que se puede.'
        : `Está a ${enLetra(lejos, 'enlace')} de su jefe, que es el ${jefeDe(padre, quien)}.`,
    cifras: [cifra('Enlaces hasta el jefe', lejos)],
    partes: [],
    relaciones: [
      {
        tipo: 'apunta',
        hacia: idDe(de),
        explicacion: `En la casilla ${quien} del array hay un ${de}.`,
      },
    ],
  };
}

const suelta = (id: string, nombre: string, valor: string, explicacion: string): PiezaViva => ({
  ...{ id, nombre, valor, explicacion },
  ...{ padre: null, partes: [], relaciones: [] },
});

export function examinar(estado: Estado, id: string): PiezaViva | null {
  const { padre, rango, porRango, enlaces, busquedas } = estado;
  switch (id) {
    case 'padre':
      return suelta(
        id,
        'El array `padre`',
        padre.join(' '),
        'Todo el dibujo está guardado aquí. En cada casilla va el número del elemento del que cuelga, y en la de un jefe, el suyo.',
      );
    case 'rango':
      return porRango
        ? {
            ...suelta(
              id,
              'El rango de los jefes',
              rango.join(' '),
              'Un tope de lo alto que es el árbol de cada jefe. Sube cuando se juntan dos que tienen el mismo. El de quien ya no es jefe no se mira.',
            ),
            ingles: 'rank',
          }
        : null;
    case 'altura':
      return suelta(
        id,
        'La altura del árbol más alto',
        String(alturaDe(padre)),
        'Los enlaces que hay desde el que está más abajo hasta su jefe. Es lo más que puede costar una búsqueda ahora.',
      );
    case 'enlaces':
      return suelta(
        id,
        'Lo que han costado las búsquedas',
        `${enCifra(enlaces, 'enlace')} en ${enCifra(busquedas, 'búsqueda')}`,
        'Cada enlace que se sigue es una lectura del array. Para unir dos elementos hay que buscar a los dos jefes.',
      );
    default: {
      const [, quien] = /^elemento-(0|[1-9]\d?)$/u.exec(id) ?? [];
      return quien === undefined ? null : examinarElemento(estado, Number(quien));
    }
  }
}

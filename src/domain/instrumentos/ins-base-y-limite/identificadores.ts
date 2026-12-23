/** Cómo se llama cada pieza. Lo usan las piezas, para darse a conocer, y la narración, para señalarlas. */
import type { Traduccion, Zona } from './reparto.ts';

export const idDeZona = ({ programa, tramo, pagina }: Pick<Zona, 'programa' | 'tramo' | 'pagina'>): string =>
  pagina === null ? `${programa}/${tramo}` : `${programa}/pagina-${pagina}`;

export const idDeTabla = (programa: string): string => `tabla-${programa}`;

/** `parte` es `base`, `limite`, un segmento o el número de una página. */
export const idEnLaTabla = (programa: string, parte: string | number): string =>
  `${idDeTabla(programa)}/${typeof parte === 'number' ? `linea-${parte}` : parte}`;

/** El sitio de la RAM en el que cae un trozo ya traducido. */
export const idDelTrozo = (programa: string, trozo: NonNullable<Traduccion['trozo']>): string =>
  typeof trozo === 'number'
    ? idDeZona({ programa, tramo: 'espacio', pagina: trozo })
    : idDeZona({ programa, tramo: trozo, pagina: null });

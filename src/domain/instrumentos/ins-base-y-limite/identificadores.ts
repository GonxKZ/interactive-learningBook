/** Cómo se llama cada pieza. Lo usan las piezas, para darse a conocer, y la narración, para señalarlas. */
import { KIB, huecos } from './reparto.ts';
import type { Hueco, Traduccion, Zona } from './reparto.ts';

export const idDeZona = ({ programa, tramo, pagina }: Pick<Zona, 'programa' | 'tramo' | 'pagina'>): string =>
  pagina === null ? `${programa}/${tramo}` : `${programa}/pagina-${pagina}`;

export const idDeHueco = ({ base }: Pick<Hueco, 'base'>): string => `hueco-${base / KIB}`;

/** Lo que hay en la RAM donde está una dirección física: un trozo de alguien o, si no se miran los límites, un hueco. */
export function enQueCae(zonas: readonly Zona[], fisica: number): string | null {
  const dentro = ({ base, tamano }: Hueco): boolean => fisica >= base && fisica < base + tamano;
  const zona = zonas.find(dentro);
  if (zona !== undefined) return idDeZona(zona);
  const hueco = huecos(zonas).find(dentro);
  return hueco === undefined ? null : idDeHueco(hueco);
}

export const idDeTabla = (programa: string): string => `tabla-${programa}`;

/** `parte` es `base`, `limite`, un segmento o el número de una página. */
export const idEnLaTabla = (programa: string, parte: string | number): string =>
  `${idDeTabla(programa)}/${typeof parte === 'number' ? `linea-${parte}` : parte}`;

/** El sitio de la RAM en el que cae un trozo ya traducido. */
export const idDelTrozo = (programa: string, trozo: NonNullable<Traduccion['trozo']>): string =>
  typeof trozo === 'number'
    ? idDeZona({ programa, tramo: 'espacio', pagina: trozo })
    : idDeZona({ programa, tramo: trozo, pagina: null });

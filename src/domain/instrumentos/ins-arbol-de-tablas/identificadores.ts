/** Cómo se llama cada pieza. Lo usan las piezas, para darse a conocer, y la narración, para señalarlas. */
import type { Tabla } from './arbol.ts';

export const idDeTabla = ({ piso, cual }: Tabla): string => `tabla-${piso}-${cual}`;
export const idDeLinea = (tabla: Tabla, linea: number): string => `${idDeTabla(tabla)}/linea-${linea}`;
export const idDePagina = (pagina: number): string => `pagina-${pagina}`;

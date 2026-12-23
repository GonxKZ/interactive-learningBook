/** Cómo se llama cada pieza. Lo usan las piezas, para darse a conocer, y la narración, para señalarlas. */
import type { Piso, Tabla } from './arbol.ts';

export const idDeTabla = ({ piso, cual }: Tabla): string => `tabla-${piso}-${cual}`;
export const idDeLinea = (tabla: Tabla, linea: number): string => `${idDeTabla(tabla)}/linea-${linea}`;
/** Todas las tablas de un piso juntas, cuando hay más de una. */
export const idDePiso = (piso: Piso): string => `piso-${piso}`;
export const idDePagina = (pagina: number): string => `pagina-${pagina}`;
/** Todas las páginas juntas, cuando hay más de una. */
export const LAS_PAGINAS = 'paginas';
/** La dirección de la página que se está poniendo, y el número que le toca a cada piso. */
export const LA_QUE_ENTRA = 'la-que-entra';
export const idDeNumero = (piso: Piso): string => `${LA_QUE_ENTRA}/numero-${piso}`;

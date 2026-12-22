/**
 * El árbol de tablas de páginas de un proceso, con lo justo para contarlas: páginas de 4 KiB, 512 líneas por tabla
 * y cuatro pisos, como en un x86-64 con direcciones de 48 bits.
 *
 * Una página se nombra por su número, que es su dirección entre 4096. De una tabla basta saber en qué piso está y
 * qué direcciones cubre, y eso son los bits altos de cualquier página que cuelgue de ella.
 */

export const PAGINA = 4096;
export const LINEAS = 512;
/** Páginas que hay en la mitad del espacio que puede usar un programa, 128 TiB. */
export const PAGINAS = 2 ** 35;

export const esPagina = (pagina: number): boolean =>
  Number.isInteger(pagina) && pagina >= 0 && pagina < PAGINAS;

/** Vale para contar páginas y para separarlas: con cero no habría ninguna, o serían todas la misma. */
export const esCantidad = (cantidad: number): boolean => Number.isInteger(cantidad) && cantidad >= 1;

/** De abajo arriba: el piso 0 es el de la PT, que lleva a las páginas. */
export const PISOS = [0, 1, 2, 3] as const;
export type Piso = (typeof PISOS)[number];
export const RAIZ = 3;

/** El piso de la tabla que lleva a las de este. A la raíz no lleva ninguna. */
export const encimaDe = (piso: Piso): Piso => (piso === 0 ? 1 : piso === 1 ? 2 : RAIZ);

export interface Tabla {
  readonly piso: Piso;
  /** El número de sus páginas, sin los bits que eligen la línea aquí ni más abajo. */
  readonly cual: number;
}

/** Páginas que cuelgan de una línea de una tabla de ese piso. */
export const cubreUnaLinea = (piso: Piso): number => LINEAS ** piso;

export const tablaDe = (pagina: number, piso: Piso): Tabla => ({
  piso,
  cual: Math.floor(pagina / LINEAS ** (piso + 1)),
});

/** Qué línea hay que leer en la tabla de ese piso para ir a la página. */
export const lineaDe = (pagina: number, piso: Piso): number =>
  Math.floor(pagina / cubreUnaLinea(piso)) % LINEAS;

/** La línea que ocupa una tabla en la de encima. La primera tabla no está en ninguna. */
export const lineaEnLaDeEncima = ({ cual }: Tabla): number => cual % LINEAS;

export const primeraPaginaDe = ({ piso, cual }: Tabla): number => cual * LINEAS ** (piso + 1);

export const mismaTabla = (una: Tabla, otra: Tabla): boolean =>
  una.piso === otra.piso && una.cual === otra.cual;

export const existe = (tablas: readonly Tabla[], tabla: Tabla): boolean =>
  tablas.some((otra) => mismaTabla(tabla, otra));

/** Por orden de piso, de arriba abajo, y dentro de cada piso por direcciones. */
const porOrden = (una: Tabla, otra: Tabla): number => otra.piso - una.piso || una.cual - otra.cual;

/** Las tablas que hacen falta para llegar a unas páginas. La primera está siempre, aunque no haya ninguna. */
export function tablasPara(paginas: readonly number[]): readonly Tabla[] {
  const vistas = new Map<string, Tabla>([['3/0', { piso: RAIZ, cual: 0 }]]);
  for (const pagina of paginas) {
    for (const piso of PISOS) {
      const tabla = tablaDe(pagina, piso);
      vistas.set(`${piso}/${tabla.cual}`, tabla);
    }
  }
  return [...vistas.values()].toSorted(porOrden);
}

/** Las que le faltan a un árbol para llegar a una página, de arriba abajo. */
export const tablasQueFaltan = (tablas: readonly Tabla[], pagina: number): readonly Tabla[] =>
  PISOS.map((piso) => tablaDe(pagina, piso))
    .filter((tabla) => !existe(tablas, tabla))
    .toSorted(porOrden);

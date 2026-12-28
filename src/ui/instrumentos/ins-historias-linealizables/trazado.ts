/** Por dónde va el hilo de una operación. En las dos direcciones, de 0 a 100. */

/** Lo que ocupa el hueco que hay entre las filas y el orden, contando una fila como 1. */
export const HUECO = 0.9;

interface Hilo {
  /** Dónde está su instante. Sale del borde de abajo de su barra. */
  readonly desde: number;
  readonly fila: number;
  readonly filas: number;
  /** Dónde está su sitio en el orden. */
  readonly hacia: number;
  /** Si baja recto por su instante, y no se abre hasta el hueco. */
  readonly baja: boolean;
}

export function hilo({ desde, fila, filas, hacia, baja }: Hilo): string {
  const alto = filas + HUECO;
  const sale = (100 * (fila + 1)) / alto;
  return `M${desde} ${sale}${baja ? `V${(100 * filas) / alto}` : ''}L${hacia} 100`;
}

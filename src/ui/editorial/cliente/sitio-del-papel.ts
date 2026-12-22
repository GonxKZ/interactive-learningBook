/**
 * Dónde sale el papel de una tabla. Es una cuenta pura, sin DOM. El papel no tapa nunca su fila, y de los
 * sitios en los que cabe entero se queda con el que tapa menos de las que se han encendido con él.
 *
 * Todas las medidas van en píxeles, desde la esquina de la hoja.
 */
import type { Caja } from './colocar.ts';

/** Pegado a la fila, por un lado o por el otro, o fuera de la tabla, al pie o en la cabeza. */
export const SITIOS = ['debajo', 'encima', 'al-pie', 'a-la-cabeza'] as const;
export type Sitio = (typeof SITIOS)[number];

export interface Escena {
  readonly hoja: { readonly ancho: number; readonly alto: number };
  readonly fila: Caja;
  /** Lo que se ve de la tabla. */
  readonly tabla: Caja;
  /** Las filas y las celdas con las que se relaciona. */
  readonly vecinas: readonly Caja[];
  /** Lo que mediría el papel con todo a la vista. */
  readonly alto: number;
  readonly margen: number;
  readonly separacion: number;
}

export interface Colocado {
  readonly sitio: Sitio;
  readonly arriba: number;
  /** El papel no crece más allá. Si su contenido no cabe, se desplaza por dentro. */
  readonly altoMaximo: number;
}

const entre = (valor: number, minimo: number, maximo: number): number =>
  Math.min(Math.max(valor, minimo), maximo);

function ponerEn(sitio: Sitio, { hoja, fila, tabla, alto, margen, separacion }: Escena): Colocado {
  const suelo = hoja.alto - margen;
  const haciaAbajo = sitio === 'debajo' || sitio === 'al-pie';
  const referencia = sitio === 'debajo' || sitio === 'encima' ? fila : tabla;
  if (haciaAbajo) {
    const arriba = entre(referencia.abajo + separacion, margen, suelo);
    return { sitio, arriba, altoMaximo: suelo - arriba };
  }
  const abajo = entre(referencia.arriba - separacion, margen, suelo);
  const altoMaximo = Math.min(alto, abajo - margen);
  return { sitio, arriba: abajo - altoMaximo, altoMaximo };
}

/** `previo` es donde estaba: mientras quepa ahí, no salta a otro lado al desplazar la página. */
export function sitioDelPapel(escena: Escena, previo: Sitio | null = null): Colocado {
  const { alto, vecinas } = escena;
  const colocados = SITIOS.map((sitio) => ponerEn(sitio, escena));
  const enteros = colocados.filter(({ altoMaximo }) => altoMaximo >= alto);
  const tapadas = ({ arriba }: Colocado): number =>
    vecinas.filter((vecina) => vecina.arriba < arriba + alto && arriba < vecina.abajo).length;
  const mejor = (uno: Colocado, otro: Colocado): Colocado => (tapadas(otro) < tapadas(uno) ? otro : uno);
  const masAlto = (uno: Colocado, otro: Colocado): Colocado =>
    otro.altoMaximo > uno.altoMaximo ? otro : uno;
  const [primero, ...resto] = enteros;
  if (primero === undefined) return colocados.reduce(masAlto);
  return enteros.find(({ sitio }) => sitio === previo) ?? resto.reduce(mejor, primero);
}

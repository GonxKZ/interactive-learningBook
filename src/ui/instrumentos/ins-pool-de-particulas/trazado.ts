/** Por dónde van las chispas y los arcos. En x, la unidad es una columna. */

/** Lo hondo que llega el arco más largo. */
export const HONDURA = 10;

/** Una chispa sube y cae dentro de su columna. `lado` va de 0 a 1 de izquierda a derecha, y `sube`, de 0 a 1. */
export function alturaDe(edad: number, vida: number): { readonly lado: number; readonly sube: number } {
  const parte = (edad + 0.6) / (vida + 0.2);
  return { lado: Math.min(1, parte), sube: Math.max(0, 4 * parte * (1 - parte)) };
}

/** Lo que ocupa la columna de detrás de la última. Es más estrecha, porque ahí no hay casilla. */
const FIN = 0.7;
export const anchoDe = (caben: number): number => caben + FIN;
export const centroDe = (cual: number, caben: number): number => cual + (cual < caben ? 0.5 : FIN / 2);

/** Sale por el lado de la que va detrás y le llega por el centro. Cuanto más lejos está, más hondo. */
export function arcoEntre(desde: number, hacia: number, caben: number): string {
  const sale = desde + 0.5 + 0.26 * Math.sign(hacia - desde);
  const llega = centroDe(hacia, caben);
  // El punto más bajo de la curva queda a tres cuartos de los puntos de control.
  const fondo = Math.min(HONDURA - 0.6, 2.6 + Math.abs(hacia - desde) * 0.95) / 0.75;
  return `M${sale} 0C${sale} ${fondo} ${llega} ${fondo} ${llega} 0`;
}

/** Sale de una casilla y vuelve a ella. */
export const enSiMisma = (cual: number): string =>
  `M${cual + 0.2} 0C${cual - 0.1} ${HONDURA * 0.8} ${cual + 0.8} ${HONDURA * 0.8} ${cual + 0.5} 0`;

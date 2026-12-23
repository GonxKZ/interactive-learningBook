/** Las cuentas del dibujo: por dónde va cada hilo, qué parte del listado se ve y cómo es la hoja de lejos. */
import type { Renglon } from './listado.ts';

export interface Caja {
  readonly x: number;
  readonly y: number;
  readonly ancho: number;
  readonly alto: number;
}

interface Franja {
  readonly arriba: number;
  readonly abajo: number;
}

/**
 * Cuánto hay que correr el listado para que se vea la línea que toca. Se enseña el primero de sus bloques que
 * quepa entero, desde el principio, y así no se mueve mientras se siga en él. Si no cabe ninguno, la línea va por
 * el medio del último, sin partir el renglón de arriba mientras no se corte ella.
 */
export function asomar(bloques: readonly Franja[], linea: Franja, alto: number, renglon: number): number {
  const cabe = bloques.find(({ arriba, abajo }) => abajo - arriba <= alto);
  if (cabe !== undefined) return cabe.arriba;
  const { arriba, abajo } = bloques.at(-1) ?? linea;
  const enMedio = Math.round((linea.arriba + linea.abajo - alto) / 2 / renglon) * renglon;
  // Si ella sola no cabe, desde donde empieza.
  return Math.min(linea.arriba, Math.max(arriba, linea.abajo - alto, Math.min(abajo - alto, enMedio)));
}

/** Cuánto hay que correr una hoja, y nada más, para que se vea entero lo que ha cambiado. */
export function seguir(corrida: number, cosa: Franja, alto: number): number {
  if (cosa.arriba < corrida) return Math.max(0, cosa.arriba);
  return Math.max(corrida, cosa.abajo - alto);
}

/** Los primeros y los últimos píxeles de la página de lejos llevan a los dos extremos, para no tener que afinar. */
const EXTREMO = 4;
/** Qué parte de lo que queda por correr corresponde a la altura que se ha pulsado, entre 0 y 1. */
export const alPulsar = (altura: number, alto: number): number =>
  Math.min(1, Math.max(0, (altura - EXTREMO) / Math.max(1, alto - 2 * EXTREMO)));

/** Una letra vista de lejos mide esto de ancho, con el renglón de alto 1. */
const LETRA = 0.5;
/** Lo que mide el renglón más largo, para que la hoja tenga siempre el mismo ancho. */
export const ANCHO_DE_LEJOS = 46;

/** Los renglones del programa como se ven de lejos, un rectángulo cada uno. Va en el `d` de un trazo. */
export const deLejos = (renglones: readonly Renglon[]): string =>
  renglones
    .filter(({ texto }) => texto !== '')
    .map(({ numero, sangria, texto }) => {
      const desde = sangria * LETRA;
      const largo = Math.min(ANCHO_DE_LEJOS - desde, texto.length * LETRA);
      return `M${desde} ${numero - 1}h${largo}v.7h${-largo}z`;
    })
    .join('');

interface Punto {
  readonly x: number;
  readonly y: number;
}

/** El trazo que pasa por esos puntos y redondea cada esquina. */
export function redondear(puntos: readonly Punto[], radio: number): string {
  return puntos
    .map((punto, lugar) => {
      const [antes, despues] = [puntos[lugar - 1], puntos[lugar + 1]];
      if (antes === undefined) return `M${punto.x} ${punto.y}`;
      if (despues === undefined) return `L${punto.x} ${punto.y}`;
      const haciaEl = (otro: Punto): Punto => {
        const largo = Math.hypot(otro.x - punto.x, otro.y - punto.y);
        const parte = largo === 0 ? 0 : Math.min(radio, largo / 2) / largo;
        return { x: punto.x + (otro.x - punto.x) * parte, y: punto.y + (otro.y - punto.y) * parte };
      };
      const [entra, sale] = [haciaEl(antes), haciaEl(despues)];
      return `L${entra.x} ${entra.y}Q${punto.x} ${punto.y} ${sale.x} ${sale.y}`;
    })
    .join('');
}

const RADIO = 5;
/** Lo que se separan dos hilos que van por la misma calle, y el primero, de las casillas. */
const ENTRE_HILOS = 3;

export interface Hilo {
  readonly desde: Caja;
  readonly hasta: Caja;
  /** La última fila de la hoja de `main`. Las letras van encima, y entre las dos hay una calle libre. */
  readonly caja: Caja;
  /** De un borde a otro, la hoja de `main`. */
  readonly hoja: Caja;
  /** Qué hilo es, contando desde 0. */
  readonly cual: number;
}

/**
 * El camino de un puntero hasta lo que señala, siempre por el papel que queda libre entre las casillas. A la caja y a
 * las letras se llega por la calle que las separa:
 *
 * - desde la hoja de al lado se sale por la izquierda, y de ahí a la calle;
 * - desde la hoja de debajo se sube a la caja, y a las letras, rodeando la caja por el margen;
 * - si el puntero es de `main`, está encima de las letras y las rodea por el margen.
 */
export function caminoDelHilo({ desde, hasta, caja, hoja, cual }: Hilo): string {
  const separado = ENTRE_HILOS * (cual + 1);
  const [sale, llega] = [desde.x + desde.ancho / 2, hasta.x + hasta.ancho / 2];
  const calle = caja.y - separado;
  const margen = hoja.x + separado - 1;
  const esDeLaCaja = hasta.y >= caja.y;
  const porLaCalle: readonly Punto[] = [
    { x: llega, y: calle },
    { x: llega, y: esDeLaCaja ? hasta.y : hasta.y + hasta.alto },
  ];
  if (desde.x >= hoja.x + hoja.ancho) {
    const medio = desde.y + desde.alto / 2;
    const izquierda = desde.x - ENTRE_HILOS - separado;
    return redondear(
      [{ x: desde.x, y: medio }, { x: izquierda, y: medio }, { x: izquierda, y: calle }, ...porLaCalle],
      RADIO,
    );
  }
  if (desde.y >= caja.y + caja.alto) {
    const debajo = caja.y + caja.alto + separado;
    const hastaDebajo = [
      { x: sale, y: desde.y },
      { x: sale, y: debajo },
    ];
    return redondear(
      esDeLaCaja
        ? [...hastaDebajo, { x: llega, y: debajo }, { x: llega, y: hasta.y + hasta.alto }]
        : [...hastaDebajo, { x: margen, y: debajo }, { x: margen, y: calle }, ...porLaCalle],
      RADIO,
    );
  }
  const suBorde = desde.y + desde.alto;
  const bajoSuRenglon = suBorde + separado - ENTRE_HILOS / 2;
  return redondear(
    [
      { x: sale, y: suBorde },
      { x: sale, y: bajoSuRenglon },
      { x: margen, y: bajoSuRenglon },
      { x: margen, y: calle },
      ...porLaCalle,
    ],
    RADIO,
  );
}

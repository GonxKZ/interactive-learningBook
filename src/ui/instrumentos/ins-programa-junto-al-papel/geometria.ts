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
 * el medio del último, sin partir el renglón de arriba.
 */
export function asomar(bloques: readonly Franja[], linea: Franja, alto: number, renglon: number): number {
  const cabe = bloques.find(({ arriba, abajo }) => abajo - arriba <= alto);
  if (cabe !== undefined) return cabe.arriba;
  const { arriba, abajo } = bloques.at(-1) ?? linea;
  const enMedio = Math.round((linea.arriba + linea.abajo - alto) / 2 / renglon) * renglon;
  // Si ella sola no cabe, desde donde empieza.
  return Math.min(linea.arriba, Math.max(arriba, Math.min(abajo - alto, enMedio)));
}

/** Cuánto hay que correr una hoja, y nada más, para que se vea entero lo que ha cambiado. */
export function seguir(corrida: number, cosa: Franja, alto: number): number {
  if (cosa.arriba < corrida) return Math.max(0, cosa.arriba);
  return Math.max(corrida, cosa.abajo - alto);
}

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
  /** La fila de la memoria que hay encima de las letras, y que un hilo no puede cruzar. */
  readonly caja: Caja;
  /** De un borde a otro, la hoja de `main`. */
  readonly hoja: Caja;
  /** Qué hilo es, contando desde 0. */
  readonly cual: number;
}

/**
 * El camino de un puntero hasta lo que señala, siempre por el papel que queda libre entre las casillas:
 *
 * - si lo que señala está debajo y a la vista, baja, corre de lado y baja;
 * - si está al otro lado de la caja, la rodea por el margen;
 * - si el puntero está en la hoja de al lado, sale por su izquierda y sube o baja desde la calle del medio.
 */
export function caminoDelHilo({ desde, hasta, caja, hoja, cual }: Hilo): string {
  const llega = hasta.x + hasta.ancho / 2;
  const [arriba, bajoLaCaja] = [desde.y + desde.alto, caja.y + caja.alto];
  const separado = ENTRE_HILOS * (cual + 1);
  if (arriba <= caja.y) {
    const sale = desde.x + desde.ancho / 2;
    const calle = caja.y - separado;
    if (hasta.y < bajoLaCaja) {
      return redondear(
        [
          { x: sale, y: arriba },
          { x: sale, y: calle },
          { x: llega, y: calle },
          { x: llega, y: hasta.y },
        ],
        RADIO,
      );
    }
    const margen = hoja.x + ENTRE_HILOS;
    const otraCalle = (bajoLaCaja + hasta.y) / 2;
    return redondear(
      [
        { x: sale, y: arriba },
        { x: sale, y: calle },
        { x: margen, y: calle },
        { x: margen, y: otraCalle },
        { x: llega, y: otraCalle },
        { x: llega, y: hasta.y },
      ],
      RADIO,
    );
  }
  const medio = desde.y + desde.alto / 2;
  const calle = bajoLaCaja + separado;
  const bajada = desde.x - ENTRE_HILOS - separado;
  return redondear(
    [
      { x: desde.x, y: medio },
      { x: bajada, y: medio },
      { x: bajada, y: calle },
      { x: llega, y: calle },
      { x: llega, y: hasta.y < bajoLaCaja ? hasta.y + hasta.alto : hasta.y },
    ],
    RADIO,
  );
}

/** Cada expresión es una curva, y cada ejemplo, un punto por el que tiene que pasar. */
import { CANDIDATAS, calcular } from '#dominio/instrumentos/ins-sintetizar-una-expresion-de-l/expresion.ts';
import type { Expresion } from '#dominio/instrumentos/ins-sintetizar-una-expresion-de-l/expresion.ts';

/** De −4 a 4 caben todos los ejemplos que salen solos, y todos se pueden tocar. */
export const LADO = 4;
export const EQUIS: readonly number[] = Array.from({ length: 2 * LADO + 1 }, (_, i) => i - LADO);

export interface Alto {
  readonly desde: number;
  readonly hasta: number;
}

/** Lo que sube y baja la que se quiere, con sitio debajo para las que van hacia el otro lado. */
export function altoDe(objetivo: Expresion): Alto {
  const suyos = EQUIS.map((x) => calcular(objetivo, x));
  const [menor, mayor] = [Math.min(0, ...suyos), Math.max(1, ...suyos)];
  const largo = mayor - menor;
  return { desde: menor - 0.3 * largo, hasta: mayor + 0.1 * largo };
}

/** Los números del eje de la izquierda: tres o cuatro redondos. */
export function marcasDe({ desde, hasta }: Alto): readonly number[] {
  const salto = [1, 2, 5, 10, 20, 50, 100].find((uno) => (hasta - desde) / uno <= 5) ?? 1000;
  const primera = Math.ceil(desde / salto);
  return Array.from({ length: Math.floor(hasta / salto) - primera + 1 }, (_, i) => (primera + i) * salto);
}

/** Dónde cae, de 0 a 1 y desde abajo. */
export const alturaDe = (y: number, { desde, hasta }: Alto): number => (y - desde) / (hasta - desde);
/** Dónde cae, de 0 a 1 y desde la izquierda. A los lados queda medio número. */
export const anchuraDe = (x: number): number => (x + LADO + 0.5) / EQUIS.length;

/** Un punto en un dibujo de 100 × 100. Lo que se sale mucho se deja en el borde de fuera, que no se ve. */
const punto = (x: number, y: number, alto: Alto): string => {
  const arriba = Math.min(3, Math.max(-2, alturaDe(y, alto)));
  return `${(anchuraDe(x) * 100).toFixed(1)} ${((1 - arriba) * 100).toFixed(1)}`;
};

const trazo = (expresion: Expresion, equis: readonly number[], alto: Alto): string =>
  `M${equis.map((x) => punto(x, calcular(expresion, x), alto)).join('L')}`;

const MENUDAS: readonly number[] = Array.from({ length: 8 * LADO + 5 }, (_, i) => (i - 4 * LADO - 2) / 4);
const DE_UNA_EN_UNA: readonly number[] = Array.from({ length: 2 * LADO + 3 }, (_, i) => i - LADO - 1);

export const curvaDe = (expresion: Expresion, alto: Alto): string => trazo(expresion, MENUDAS, alto);

/** Todas a la vez, en un solo trazo. Muchas son la misma cuenta escrita de otra manera, y se dibuja una. */
export const hazDe = (expresiones: readonly Expresion[], alto: Alto): string =>
  [...new Set(expresiones.map((una) => trazo(una, DE_UNA_EN_UNA, alto)))].join('');

/** Cuántas hay de uno, de dos, de tres y de cuatro números. */
export const POR_LARGO = [3, 27, 486, 10_935] as const;

/** En la regla de las probadas. De un largo al siguiente hay unas veinte veces más, y así caben los cuatro. */
export const enLaRegla = (cuantas: number): number => Math.log1p(cuantas) / Math.log1p(CANDIDATAS.length);

/** Dónde empieza y cuánto ocupa en la regla cada largo. */
export const TRAMOS: readonly { readonly desde: number; readonly largo: number }[] = POR_LARGO.map(
  (cuantas, lugar) => {
    const antes = POR_LARGO.slice(0, lugar).reduce((suma, otras) => suma + otras, 0);
    const desde = enLaRegla(antes);
    return { desde, largo: enLaRegla(antes + cuantas) - desde };
  },
);

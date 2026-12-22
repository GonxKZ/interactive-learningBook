/**
 * Cómo se juntan las franjas de una hoja que se pasa para que no se vea por dónde: cuánto se mete cada una
 * debajo de la siguiente y cómo va la luz de un filo al otro.
 *
 * Las medidas de un recorte van de 0 a 1; lo que sale de aquí está en píxeles y grados, como lo pide CSS.
 */
import type { DeQueHoja, Franja, Plano } from './pasar.ts';

/** La recta por la que una franja se separa de otra. */
export type Filo = readonly [Plano, Plano];

const MISMO = 1e-9;
const enElBorde = ([ax, ay]: Plano, [bx, by]: Plano): boolean =>
  (Math.abs(ax - bx) < MISMO && (ax < MISMO || ax > 1 - MISMO)) ||
  (Math.abs(ay - by) < MISMO && (ay < MISMO || ay > 1 - MISMO));

const medio = (puntos: readonly Plano[]): Plano => [
  puntos.reduce((suma, [x]) => suma + x, 0) / puntos.length,
  puntos.reduce((suma, [, y]) => suma + y, 0) / puntos.length,
];

/** Los dos filos de una franja. Falta el que coincide con el borde de la página. */
export function filosDe(recorte: readonly Plano[]): { readonly lomo?: Filo; readonly fuera?: Filo } {
  const [x, y] = medio(recorte);
  /** Si el papel queda a su derecha. Los filos van de arriba abajo, más o menos inclinados. */
  const daAlLomo = ([[px, py], [qx, qy]]: Filo): boolean => px + ((qx - px) * (y - py)) / (qy - py) < x;
  const filos = recorte.flatMap((p, i): readonly Filo[] => {
    const q = recorte[(i + 1) % recorte.length] ?? p;
    return enElBorde(p, q) ? [] : [[p, q]];
  });
  const lomo = filos.find(daAlLomo);
  const fuera = filos.find((filo) => !daAlLomo(filo));
  return { ...(lomo && { lomo }), ...(fuera && { fuera }) };
}

/** Lo que una franja se mete debajo de la siguiente, en píxeles de la pantalla. Menos deja ver la junta. */
const SOLAPE = 1.5;
/** De una franja que está casi de canto no se estira más de esto, en píxeles de la página. */
const TOPE = 24;

/**
 * El recorte con el filo de fuera un poco más allá, donde lo tapa la franja siguiente. Si la siguiente enseña
 * la otra cara, la junta es el perfil de la hoja y no hay nada que la tape: se queda como está.
 */
export function solapar(
  franja: Franja,
  siguiente: Franja | undefined,
  { ancho }: DeQueHoja,
): readonly Plano[] {
  const { fuera } = filosDe(franja.recorte);
  if (fuera === undefined || siguiente?.cara !== franja.cara) return franja.recorte;
  // Cuánto ocupa en pantalla un píxel de la página puesto a lo ancho.
  const escala = Math.hypot(franja.matriz[0] ?? 0, franja.matriz[1] ?? 0);
  const pelo = Math.min(TOPE, SOLAPE / Math.max(escala, MISMO)) / ancho;
  const [[ax, ay], [bx, by]] = fuera;
  const cuesta = Math.abs(bx - ax) < MISMO ? 0 : (by - ay) / (bx - ax);
  return franja.recorte.map((punto) => {
    if (!fuera.includes(punto)) return punto;
    // Lo que se saldría por el canto de la página resbala por él.
    const x = punto[0] + pelo;
    return x <= 1 ? [x, punto[1]] : [1, Math.min(1, Math.max(0, punto[1] - cuesta * (x - 1)))];
  });
}

export type Sombreado =
  | { readonly clase: 'igual'; readonly luz: number }
  | { readonly clase: 'recto' }
  | {
      /** La hoja es un cono: la luz gira alrededor de su vértice. */
      readonly clase: 'conico';
      readonly centro: Plano;
      /** Ángulo de CSS en el que empieza, y cuánto abarca. */
      readonly desde: number;
      readonly abre: number;
      readonly luz: readonly [alEmpezar: number, alAcabar: number];
    };

/** Por debajo de esto el vértice está tan lejos que las dos rectas son paralelas a la vista. */
const PARALELAS = 0.2;

const GRADOS = 180 / Math.PI;

export function sombreadoDe({ recorte, luz }: Franja, { ancho, alto }: DeQueHoja): Sombreado {
  const { lomo, fuera } = filosDe(recorte);
  if (lomo === undefined || fuera === undefined || luz[0] === luz[1]) {
    return { clase: 'igual', luz: lomo === undefined ? luz[1] : luz[0] };
  }
  const enPixeles = ([x, y]: Plano): Plano => [x * ancho, y * alto];
  const [a, b] = [enPixeles(lomo[0]), enPixeles(lomo[1])];
  const [c, d] = [enPixeles(fuera[0]), enPixeles(fuera[1])];
  const [abx, aby, cdx, cdy] = [b[0] - a[0], b[1] - a[1], d[0] - c[0], d[1] - c[1]];
  const cruz = abx * cdy - aby * cdx;
  if (Math.abs(cruz) < MISMO) return { clase: 'recto' };
  const t = ((c[0] - a[0]) * cdy - (c[1] - a[1]) * cdx) / cruz;
  const centro: Plano = [a[0] + abx * t, a[1] + aby * t];
  /** El de CSS: cero hacia arriba y crece como el reloj. */
  const anguloHacia = (filo: readonly Plano[]): number => {
    const [x, y] = medio(filo);
    return Math.atan2(x - centro[0], centro[1] - y) * GRADOS;
  };
  const [alLomo, aFuera] = [anguloHacia([a, b]), anguloHacia([c, d])];
  const abre = ((((aFuera - alLomo) % 360) + 540) % 360) - 180;
  if (Math.abs(abre) < PARALELAS) return { clase: 'recto' };
  return abre > 0
    ? { clase: 'conico', centro, desde: alLomo, abre, luz }
    : { clase: 'conico', centro, desde: aFuera, abre: -abre, luz: [luz[1], luz[0]] };
}

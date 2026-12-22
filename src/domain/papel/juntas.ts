/**
 * Cómo se juntan las franjas de una hoja que se pasa para que no se vea por dónde: cuánto se mete cada una
 * debajo de la siguiente y cómo va la luz de un filo al otro.
 *
 * Las medidas de un recorte van de 0 a 1; lo que sale de aquí está en píxeles y grados, como lo pide CSS.
 */
import { llevar, PERSPECTIVA } from './pasar.ts';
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

/** Cuánto ocupa en pantalla un píxel de la página puesto a lo ancho. */
const escalaDe = ({ matriz }: Franja): number => Math.hypot(matriz[0] ?? 0, matriz[1] ?? 0);

/** De una franja que está casi de canto no se mueve un filo más de esto, en píxeles de la página. */
const TOPE = 24;
/** Lo que hay que mover en la página para que en la pantalla se mueva `pixeles`, en anchos de página. */
const enAnchos = (pixeles: number, franja: Franja, { ancho }: DeQueHoja): number =>
  Math.min(TOPE, pixeles / Math.max(escalaDe(franja), MISMO)) / ancho;

/** El recorte con uno de sus filos más allá, o más acá. Lo que toca el canto de la página resbala por él. */
function correr(recorte: readonly Plano[], filo: Filo | undefined, cuanto: number): readonly Plano[] {
  if (filo === undefined) return recorte;
  const [[ax, ay], [bx, by]] = filo;
  const cuesta = Math.abs(bx - ax) < MISMO ? 0 : (by - ay) / (bx - ax);
  return recorte.map((punto) => {
    if (!filo.includes(punto)) return punto;
    const x = punto[0] + cuanto;
    if (x <= 1 && punto[0] <= 1 - MISMO) return [x, punto[1]];
    return [1, Math.min(1, Math.max(0, punto[1] - cuesta * (x - 1)))];
  });
}

/** Lo que una franja se mete debajo de la siguiente, en píxeles de la pantalla. Menos deja ver la junta. */
const SOLAPE = 1.5;

/**
 * El recorte con el filo de fuera un poco más allá, donde lo tapa la franja siguiente. Si la siguiente enseña
 * la otra cara, la junta es el perfil de la hoja y no hay nada que la tape: se queda como está.
 */
export function solapar(franja: Franja, siguiente: Franja | undefined, medidas: DeQueHoja): readonly Plano[] {
  if (siguiente?.cara !== franja.cara) return franja.recorte;
  return correr(franja.recorte, filosDe(franja.recorte).fuera, enAnchos(SOLAPE, franja, medidas));
}

/** Lo que se quita al borde de la hoja, en píxeles de la pantalla: por dentro de ahí no llega la sierra. */
const RIBETE = 1;

/**
 * La silueta de la hoja en la pantalla, franja a franja, en píxeles desde lo alto del lomo. El borde de una
 * franja vista de lado sale en dientes de sierra, porque el navegador la pinta de frente y la encoge después.
 * Recortar la hoja entera con esto, un píxel por dentro, deja un borde liso.
 */
export function siluetaDe(franjas: readonly Franja[], medidas: DeQueHoja): readonly (readonly Plano[])[] {
  const { ancho, alto } = medidas;
  const lejos = PERSPECTIVA * alto;
  return franjas.map((franja, i) => {
    const pelo = enAnchos(RIBETE, franja, medidas);
    const { lomo, fuera } = filosDe(franja.recorte);
    const [antes, despues] = [franjas[i - 1], franjas[i + 1]];
    // En las juntas cada franja se mete en la siguiente, o entre las dos quedaría medio píxel sin tapar. El
    // perfil, donde la hoja se da la vuelta, es borde por los dos lados.
    let recorte =
      despues === undefined || despues.cara === franja.cara
        ? solapar(franja, despues, medidas)
        : correr(franja.recorte, fuera, -pelo);
    if (antes !== undefined && antes.cara !== franja.cara) recorte = correr(recorte, lomo, pelo);
    const enPantalla = recorte.map(([x, y]): Plano => {
      const [px, py, pz] = llevar(franja.matriz, [
        Math.min(x, 1 - pelo) * ancho,
        Math.min(alto - RIBETE, Math.max(RIBETE, y * alto)),
      ]);
      const cerca = lejos / (lejos - pz);
      return [px * cerca, alto / 2 + (py - alto / 2) * cerca];
    });
    // Todas en el mismo sentido: así, donde una tapa a otra, el recorte suma y no abre un agujero.
    return alReves(enPantalla) ? enPantalla.toReversed() : enPantalla;
  });
}

function alReves(poligono: readonly Plano[]): boolean {
  const doble = poligono.reduce((suma, [x, y], i) => {
    const [sx, sy] = poligono[(i + 1) % poligono.length] ?? [x, y];
    return suma + x * sy - sx * y;
  }, 0);
  return doble < 0;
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

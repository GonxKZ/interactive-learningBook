/**
 * Cuánto puede crecer un letrero que se queda corto.
 *
 * En una fila de piezas iguales, la letra de las que están más lejos se ve algo más pequeña. Con la página justa, unas
 * llegan a los 9 píxeles y otras se quedan en 8 y medio, y la fila sale a medias. Al letrero que le falta poco se le
 * agranda lo que le falta, si tiene sitio: sin salirse de su cara, sin pisar a otro y sin meterse debajo de una pieza que
 * esté encima.
 *
 * Se mira en todos los pasos de la lámina y vale lo mismo en todos, para que un letrero no cambie de tamaño porque le
 * pase una ficha al lado. Se calcula al construir el libro.
 */
import { cuerposDe } from '../grabado/cuerpos.ts';
import type { Letra } from '../grabado/cuerpos.ts';
import { estaDentro } from '../grabado/geometria.ts';
import { TOPE } from '../grabado/letra.ts';
import { tintaDe } from '../grabado/tinta.ts';
import { largo, por, punto, resta, suma, unidad } from '../montaje/algebra.ts';
import { niveles } from '../montaje/montaje.ts';
import type { Hoja, Impreso, Montaje, Solido, V3 } from '../montaje/montaje.ts';
import { impresosDe } from './legible.ts';
import type { Topes } from './legible.ts';
import { esquinasDe } from './llamadas.ts';

/** Lo que se deja libre alrededor de la letra, en altos de renglón. Con letra de 9 píxeles, medio. */
const AIRE = 0.04;
/** Hasta qué altura sobre la cara, en altos de renglón, una pieza está encima de un letrero y no solo por delante. */
const ENCIMA = 1;
/** Las veces que se parte por la mitad lo que queda por saber. Con cinco se acierta con menos de una centésima. */
const INTENTOS = 5;

type EnLaCara = readonly [x: number, z: number];
/** Un rectángulo en una cara. */
type Caja = readonly [x0: number, x1: number, z0: number, z1: number];

const dice = ({ texto }: Impreso): boolean => texto.trim() !== '';
const seTocan = (a: Caja, b: Caja): boolean => a[0] < b[1] && b[0] < a[1] && a[2] < b[3] && b[2] < a[3];
const conMargen = ([x0, x1, z0, z1]: Caja, cuanto: number): Caja => [
  x0 - cuanto,
  x1 + cuanto,
  z0 - cuanto,
  z1 + cuanto,
];
const esquinas = ([x0, x1, z0, z1]: Caja): readonly EnLaCara[] => [
  [x0, z0],
  [x1, z0],
  [x1, z1],
  [x0, z1],
];

/** Lo que ocupa la letra de un texto `veces` más grande, con el centro de su renglón en `en`. */
function ocupa({ texto, letra, cuerpo }: Impreso, [x, z]: EnLaCara, veces: number): Caja {
  const { ancho, sube, baja } = tintaDe(texto, letra);
  const mide = cuerpo * veces;
  return [x - (ancho / 2) * mide, x + (ancho / 2) * mide, z - sube * mide, z + baja * mide];
}

/** Si una raya entra en una caja, aunque sus dos puntas queden fuera. */
function entra([ax, az]: EnLaCara, [bx, bz]: EnLaCara, [x0, x1, z0, z1]: Caja): boolean {
  let [desde, hasta] = [0, 1];
  for (const [de, va, minimo, maximo] of [
    [ax, bx - ax, x0, x1],
    [az, bz - az, z0, z1],
  ] as const) {
    if (va === 0 && (de <= minimo || de >= maximo)) return false;
    if (va === 0) continue;
    const [t0, t1] = [(minimo - de) / va, (maximo - de) / va];
    desde = Math.max(desde, Math.min(t0, t1));
    hasta = Math.min(hasta, Math.max(t0, t1));
  }
  return desde < hasta;
}

/** Si cabe en una hoja: dentro del recorte, fuera de sus ventanas y sin llegar a ningún doblez. */
function cabeEnLaHoja({ contorno, huecos = [], pliegues = [] }: Hoja, grosor: number, caja: Caja): boolean {
  const suyas = esquinas(caja);
  const tocaElBorde = (borde: readonly EnLaCara[]): boolean =>
    borde.some((a, i) => entra(a, borde[(i + 1) % borde.length] ?? a, caja));
  if (!suyas.every((p) => estaDentro(contorno, p)) || [contorno, ...huecos].some(tocaElBorde)) return false;
  return pliegues.every(({ de, a, ancho = 5 }) => {
    const mide = Math.hypot(a[0] - de[0], a[1] - de[1]) || 1;
    const lados = suyas.map(([x, z]) => ((x - de[0]) * (a[1] - de[1]) - (z - de[1]) * (a[0] - de[0])) / mide);
    const franja = (grosor * ancho) / 2;
    return Math.min(...lados) >= franja || Math.max(...lados) <= -franja;
  });
}

function cabeEnSuCara(solido: Solido, caja: Caja): boolean {
  if (solido.forma === 'hoja') return cabeEnLaHoja(solido.hoja, solido.grosor ?? 0, caja);
  if (!('mide' in solido)) return false;
  const [w, , h] = solido.mide;
  return esquinas(caja).every(([x, z]) =>
    solido.forma === 'caja'
      ? Math.abs(x) <= w / 2 && Math.abs(z) <= h / 2
      : Math.hypot((x / w) * 2, (z / h) * 2) <= 1,
  );
}

/** Lo que ocupa un sólido, y una bola que lo encierra, para descartar los que están lejos. */
interface Bulto {
  readonly solido: Solido;
  /** Sus esquinas. Un hilo puede pasar por encima de muchas cosas sin tocarlas: se mira tramo a tramo. */
  readonly trozos: readonly (readonly V3[])[];
  readonly grueso: number;
  readonly centro: V3;
  readonly radio: number;
}

function bultosDe(solidos: readonly Solido[]): readonly Bulto[] {
  return esquinasDe(solidos, 0).map(({ solido, puntos }) => {
    const centro = por(
      puntos.reduce((total, p) => suma(total, p), [0, 0, 0]),
      1 / puntos.length,
    );
    const grueso = solido.forma === 'hilo' ? solido.radio : 0;
    return {
      solido,
      trozos: solido.forma === 'hilo' ? puntos.slice(1).map((p, i) => [puntos[i] ?? p, p]) : [puntos],
      grueso,
      centro,
      radio: Math.max(...puntos.map((p) => largo(resta(p, centro)))) + grueso,
    };
  });
}

/** Si algo pisa una caja de la cara, que se mide desde el centro del renglón. */
type Pisa = (caja: Caja) => boolean;

/** Lo que tiene encima un letrero, o puede tener si crece. `alcanza` es lo más lejos que llegaría su letra. */
function encimaDe(letra: Letra, suyo: Solido, alcanza: number, bultos: readonly Bulto[]): readonly Pisa[] {
  const { centro, normal, impreso } = letra;
  const [derecha, abajo] = [unidad(letra.derecha), unidad(letra.abajo)];
  return bultos
    .filter((uno) => uno.solido.id !== suyo.id && largo(resta(uno.centro, centro)) <= uno.radio + alcanza)
    .flatMap(({ trozos, grueso }) =>
      trozos.flatMap((puntos): Pisa[] => {
        const vistos = puntos.map((p) => resta(p, centro));
        const alturas = vistos.map((p) => punto(p, normal));
        if (Math.max(...alturas) + grueso <= impreso.cuerpo * 0.02) return [];
        if (Math.min(...alturas) - grueso >= impreso.cuerpo * ENCIMA) return [];
        const [xs, zs] = [vistos.map((p) => punto(p, derecha)), vistos.map((p) => punto(p, abajo))];
        const suya: Caja = [Math.min(...xs), Math.max(...xs), Math.min(...zs), Math.max(...zs)];
        if (puntos.length !== 2) return [(caja) => seTocan(suya, caja)];
        const [[ax = 0, bx = 0], [az = 0, bz = 0]] = [xs, zs];
        return [(caja) => entra([ax, az], [bx, bz], conMargen(caja, grueso))];
      }),
    );
}

/** Lo más que se puede agrandar algo que, si cabe a un tamaño, cabe a todos los menores. */
function loMasQueCabe(cabe: (veces: number) => boolean): number {
  if (cabe(TOPE)) return TOPE;
  let [si, no]: [number, number] = [1, TOPE];
  for (let i = 0; i < INTENTOS; i += 1) {
    const veces = (si + no) / 2;
    if (cabe(veces)) si = veces;
    else no = veces;
  }
  return Math.floor(si * 100) / 100;
}

/** Lo que puede crecer cada letrero de un sólido en un montaje. */
function enUnMontaje(solido: Solido, bultos: readonly Bulto[]): readonly number[] {
  const impresos = impresosDe(solido);
  const letras = cuerposDe(solido).flatMap((cuerpo) => cuerpo.letras);
  const crecen = impresos.map((impreso) => {
    if (!dice(impreso)) return TOPE;
    const aire = AIRE * impreso.cuerpo;
    const [, lejos, , masLejos] = ocupa(impreso, [0, 0], TOPE);
    // Lo que ya lo tapa o lo pisa a su tamaño no cuenta: ahí no se lee, y agrandarlo no cambia nada.
    const encima = letras
      .filter((letra) => letra.impreso === impreso)
      .flatMap((letra) => encimaDe(letra, solido, Math.hypot(lejos, masLejos), bultos))
      .filter((pisa) => !pisa(ocupa(impreso, [0, 0], 1)));
    const otros = impresos.filter(
      (otro) =>
        otro !== impreso && dice(otro) && !seTocan(ocupa(otro, otro.en, 1), ocupa(impreso, impreso.en, 1)),
    );
    return loMasQueCabe((veces) => {
      const suya = ocupa(impreso, impreso.en, veces);
      return (
        cabeEnSuCara(solido, conMargen(suya, aire)) &&
        !otros.some((otro) => seTocan(suya, conMargen(ocupa(otro, otro.en, veces), aire))) &&
        !encima.some((pisa) => pisa(ocupa(impreso, [0, 0], veces)))
      );
    });
  });
  // Los renglones de un mismo letrero crecen todos lo mismo.
  const delMismoCuerpo = Map.groupBy(crecen.keys(), (i) => impresos[i]?.cuerpo.toFixed(4));
  return impresos.map(({ cuerpo }) =>
    Math.min(...(delMismoCuerpo.get(cuerpo.toFixed(4)) ?? []).map((i) => crecen[i] ?? 1)),
  );
}

/** Lo que puede crecer cada letrero en todos estos montajes, que son el del papel y los de cada paso. */
export function topesDe(montajes: Iterable<Montaje>): Topes {
  const peor = new Map<string, readonly number[]>();
  for (const montaje of new Set(montajes))
    for (const { solidos } of niveles(montaje)) {
      const conLetra = solidos.filter((uno) => impresosDe(uno).some(dice));
      if (conLetra.length === 0) continue;
      const bultos = bultosDe(solidos);
      for (const solido of conLetra) {
        const antes = peor.get(solido.id) ?? [];
        const ahora = enUnMontaje(solido, bultos);
        peor.set(
          solido.id,
          ahora.map((uno, i) => Math.min(uno, antes[i] ?? TOPE)),
        );
      }
    }
  return Object.fromEntries([...peor].filter(([, suyos]) => suyos.some((uno) => uno < TOPE)));
}

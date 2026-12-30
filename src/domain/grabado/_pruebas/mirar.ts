/** Mirar una estampa como la mira un lector: qué pieza se ve en cada punto. Y qué debería verse, por rayos. */
import { alReves, cuaternion, girar, resta } from '../../montaje/algebra.ts';
import type { Solido, V3 } from '../../montaje/montaje.ts';
import { estaDentro, rayo } from '../geometria.ts';
import type { Camara, Punto } from '../geometria.ts';

/** Los puntos de un camino, en puntos de la estampa. */
export function leer(d: string): readonly (readonly Punto[])[] {
  return d
    .split('M')
    .slice(1)
    .map((trozo) => {
      const n = [...trozo.matchAll(/-?\d+/gu)].map(([x]) => Number(x) / 10);
      let [x, y] = [0, 0];
      return Array.from({ length: Math.floor(n.length / 2) }, (_, i): Punto => {
        [x, y] = [x + (n[2 * i] ?? NaN), y + (n[2 * i + 1] ?? NaN)];
        return [x, y];
      });
    });
}

/** La pieza que se ve en un punto de la estampa: la última que lo cubre con su papel. */
export function vistaDe(svg: string): (donde: Punto) => string | null {
  const fondos = [...svg.matchAll(/<g data-pieza="([^"]*)">(.*?)<\/g>/gsu)].flatMap(
    ([, pieza = '', dentro = '']) =>
      [...dentro.matchAll(/<path class="f" d="([^"]*)"/gu)].map(([, d = '']) => ({ pieza, zonas: leer(d) })),
  );
  return (donde) =>
    fondos.findLast(({ zonas }) => zonas.some((zona) => estaDentro(zona, donde)))?.pieza ?? null;
}

/** Por dónde entra un rayo en una caja, un cilindro o una esfera. `Infinity`, si no lo toca. */
function entraEn(solido: Extract<Solido, { mide: V3 }>, ojo: V3, hacia: V3): number {
  const enSusEjes = (v: V3): V3 => girar(v, alReves(cuaternion(solido.giro ?? [0, 0, 0])));
  const [ox, oy, oz] = enSusEjes(resta(ojo, solido.en));
  const [dx, dy, dz] = enSusEjes(hacia);
  const [ancho, alto, fondo] = solido.mide;
  let [entra, sale] = [0, Infinity];
  /** Lo que pasa entre dos valores de una recta `o + t·d`. */
  const entre = (o: number, d: number, desde: number, hasta: number): void => {
    const [a, b] = [(desde - o) / d, (hasta - o) / d];
    [entra, sale] = [Math.max(entra, Math.min(a, b)), Math.min(sale, Math.max(a, b))];
  };
  /** Lo que pasa a menos de uno del origen. */
  const enLaBola = (o: readonly number[], d: readonly number[]): void => {
    const por = (a: readonly number[], b: readonly number[]): number =>
      a.reduce((suma, x, i) => suma + x * (b[i] ?? 0), 0);
    const [a, b, c] = [por(d, d), por(o, d), por(o, o) - 1];
    const raiz = Math.sqrt(b * b - a * c);
    [entra, sale] = Number.isNaN(raiz)
      ? [Infinity, 0]
      : [Math.max(entra, (-b - raiz) / a), Math.min(sale, (-b + raiz) / a)];
  };
  const [rx, ry, rz] = [ancho / 2, alto / 2, fondo / 2];
  if (solido.forma === 'esfera') enLaBola([ox / rx, oy / ry - 1, oz / rz], [dx / rx, dy / ry, dz / rz]);
  else {
    entre(oy, dy, 0, alto);
    if (solido.forma === 'caja') {
      entre(ox, dx, -rx, rx);
      entre(oz, dz, -rz, rz);
    } else enLaBola([ox / rx, oz / rz], [dx / rx, dz / rz]);
  }
  return entra < sale ? entra : Infinity;
}

/** A menos de esto, dos caras están en el mismo plano, y tan bien se ve una como la otra. */
const A_LA_PAR = 1e-3;

/** La pieza que se ve de verdad en un punto: la primera que toca el rayo que sale del ojo. `undefined`, si empatan dos. */
export function porRayos(
  c: Camara,
  solidos: readonly Extract<Solido, { mide: V3 }>[],
): (donde: Punto) => string | null | undefined {
  return (donde) => {
    const hacia = rayo(c, donde);
    const tocadas = solidos
      .map((solido) => ({ quien: solido.pieza ?? null, entra: entraEn(solido, c.ojo, hacia) }))
      .filter(({ entra }) => entra < Infinity)
      .toSorted((una, otra) => una.entra - otra.entra);
    const [primera, segunda] = tocadas;
    if (primera === undefined) return null;
    return segunda !== undefined && segunda.entra - primera.entra < A_LA_PAR ? undefined : primera.quien;
  };
}

/**
 * Los puntos de una cuadrícula en los que se ve otra cosa de la que hay. No se miran los que están a menos de dos puntos
 * de un borde, que es lo que se separa un círculo de los veinticuatro lados con los que se graba.
 */
export function equivocados(
  { ancho, alto }: Camara,
  hay: (donde: Punto) => string | null | undefined,
  seVe: (donde: Punto) => string | null,
  cada = 12,
): { readonly mirados: number; readonly mal: readonly string[] } {
  const mal: string[] = [];
  let mirados = 0;
  for (let y = cada / 2; y < alto; y += cada)
    for (let x = cada / 2; x < ancho; x += cada) {
      const debe = hay([x, y]);
      const lados: readonly Punto[] = [
        [x - 2, y],
        [x + 2, y],
        [x, y - 2],
        [x, y + 2],
      ];
      if (debe === undefined || lados.some((lado) => hay(lado) !== debe)) continue;
      mirados += 1;
      const ve = seVe([x, y]);
      if (ve !== debe) mal.push(`en ${String(x)} ${String(y)}: ${ve ?? 'nada'} por ${debe ?? 'nada'}`);
    }
  return { mirados, mal };
}

/** Lo que se le puede preguntar a un montaje sin dibujarlo. */
import type { IdPieza } from '#dominio/compartido/identificadores.ts';
import type { Solido } from '#dominio/montaje/montaje.ts';

interface Hueco {
  readonly id: string;
  readonly desde: readonly [number, number, number];
  readonly hasta: readonly [number, number, number];
}

export const piezasDibujadas = (solidos: readonly Solido[]): ReadonlySet<IdPieza> =>
  new Set(solidos.flatMap(({ pieza }) => (pieza === undefined ? [] : [pieza])));

/** Las cajas rectas, copia a copia. Lo girado, lo redondo y lo hueco se mira a ojo. */
function cajasDe(solido: Solido): readonly Hueco[] {
  if (solido.forma !== 'caja' || solido.giro !== undefined) return [];
  const { id, en, mide, copias } = solido;
  const [nx, ny, nz] = copias?.cuantas ?? [1, 1, 1];
  const [px, py, pz] = copias?.paso ?? [0, 0, 0];
  return Array.from({ length: nx * ny * nz }, (_, i) => {
    const x = en[0] + (i % nx) * px;
    const z = en[2] + (Math.floor(i / nx) % nz) * pz;
    const y = en[1] + Math.floor(i / (nx * nz)) * py;
    return {
      id: copias === undefined ? id : `${id}#${String(i)}`,
      desde: [x - mide[0] / 2, y, z - mide[2] / 2],
      hasta: [x + mide[0] / 2, y + mide[1], z + mide[2] / 2],
    };
  });
}

const seMeten = (una: Hueco, otra: Hueco): boolean =>
  ([0, 1, 2] as const).every(
    (eje) => Math.min(una.hasta[eje], otra.hasta[eje]) - Math.max(una.desde[eje], otra.desde[eje]) > 0.01,
  );

/** Las parejas de cajas que ocupan el mismo sitio. */
export function encimadas(solidos: readonly Solido[]): readonly string[] {
  const cajas = solidos.flatMap(cajasDe);
  return cajas.flatMap((una, puesto) =>
    cajas.slice(puesto + 1).flatMap((otra) => (seMeten(una, otra) ? [`${una.id} y ${otra.id}`] : [])),
  );
}

/** Los letreros que no caben en la cara de su sólido. Una letra ocupa algo más de media vez su cuerpo. */
export const letrasQueSeSalen = (solidos: readonly Solido[]): readonly string[] =>
  solidos.flatMap((solido) =>
    solido.forma === 'caja'
      ? (solido.impresos ?? []).flatMap(({ texto, en, cuerpo }) => {
          const [ancho, , fondo] = solido.mide;
          const cabe =
            Math.abs(en[0]) + texto.length * cuerpo * 0.26 <= ancho / 2 &&
            Math.abs(en[1]) + cuerpo / 2 <= fondo / 2;
          return cabe ? [] : [`«${texto}» en ${solido.id}`];
        })
      : [],
  );

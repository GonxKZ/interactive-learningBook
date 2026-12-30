/** Lo que se le puede preguntar a un montaje sin dibujarlo. */
import type { IdPieza } from '#dominio/compartido/identificadores.ts';
import { LETRAS, PARTE_DE_LETRA } from '#dominio/grabado/letra.ts';
import { camaraDe, proyectar } from '#dominio/montaje/camara.ts';
import { apartado, turnosDe } from '#dominio/montaje/despiece.ts';
import type { Montaje, Solido, V3 } from '#dominio/montaje/montaje.ts';
import { medirTexto } from '#ui/dibujo/letra/tipografias.ts';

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

/** Los letreros que no caben en la cara de su sólido, medidos con la letra con la que se imprimen. */
export const letrasQueSeSalen = (solidos: readonly Solido[]): readonly string[] =>
  solidos.flatMap((solido) =>
    solido.forma === 'caja'
      ? (solido.impresos ?? []).flatMap(({ texto, en, cuerpo, letra = 'interfaz' }) => {
          const [ancho, , fondo] = solido.mide;
          const largo = medirTexto(texto, { letra, peso: LETRAS[letra].peso }, cuerpo) * PARTE_DE_LETRA;
          const cabe = Math.abs(en[0]) + largo / 2 <= ancho / 2 && Math.abs(en[1]) + cuerpo / 2 <= fondo / 2;
          return cabe ? [] : [`«${texto}» en ${solido.id}`];
        })
      : [],
  );

/** Las esquinas de lo que ocupa un sólido, contando sus copias. De un hilo, sus dos puntas. */
function esquinasDe(solido: Solido): readonly V3[] {
  if (solido.forma === 'hilo') return [solido.en, solido.hasta];
  if (solido.forma !== 'caja') return [solido.en];
  const { en, mide, copias } = solido;
  const [nx, ny, nz] = copias?.cuantas ?? [1, 1, 1];
  const [px, py, pz] = copias?.paso ?? [0, 0, 0];
  const equis = [en[0] - mide[0] / 2, en[0] + mide[0] / 2 + (nx - 1) * px];
  const alturas = [en[1], en[1] + mide[1] + (ny - 1) * py];
  const fondos = [en[2] - mide[2] / 2, en[2] + mide[2] / 2 + (nz - 1) * pz];
  return equis.flatMap((x) => alturas.flatMap((y) => fondos.map((z): V3 => [x, y, z])));
}

/**
 * Lo que se sale de un marco de 4:3, el más estrecho en el que se enseña una lámina, armada o desmontada. Al levantarse
 * del papel, el motor se acerca un 5 %.
 */
export function loQueSeSale({ pose, solidos }: Montaje): readonly string[] {
  const turnos = turnosDe(solidos);
  const camara = camaraDe({ ...pose, distancia: pose.distancia * 0.95 }, { ancho: 4, alto: 3 });
  return [0, 1].flatMap((despiece) =>
    solidos.flatMap((solido) => {
      const cuanto = apartado(despiece, turnos.indexOf(solido.turno ?? 0), turnos.length);
      const [ax, ay, az] = solido.aparte ?? [0, 0, 0];
      const fuera = esquinasDe(solido).some(([x, y, z]) => {
        const en = proyectar(camara, [x + ax * cuanto, y + ay * cuanto, z + az * cuanto]);
        return Math.min(en.x, en.y) < 0 || Math.max(en.x, en.y) > 1;
      });
      return fuera ? [`${solido.id}, con despiece ${String(despiece)}`] : [];
    }),
  );
}

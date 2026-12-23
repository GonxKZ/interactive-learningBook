/**
 * La historia como el testigo de un sondeo: una columna de tierra con lo más antiguo abajo. Cada volumen del libro
 * es una veta que la recorre de arriba abajo y cada hito, un punto en su veta y a la altura de su año.
 *
 * Las medidas van en vetas de ancho y en años de alto. Quien dibuja pone los píxeles.
 */
import type { IdHito, NumeroDeVolumen } from '#dominio/compartido/identificadores.ts';
import type { Vinculo } from '#dominio/hipergrafo/consultas.ts';
import type { VistaDelCorte } from './corte.ts';
import { esCausa } from './uniones.ts';

export interface PuntoDelTestigo {
  readonly id: IdHito;
  readonly anio: number;
  readonly titulo: string;
  readonly volumen: NumeroDeVolumen;
  readonly x: number;
  readonly y: number;
}

export interface HiloDelTestigo {
  /** Los dos puntos, por su lugar en la lista. */
  readonly desde: number;
  readonly hacia: number;
  /** Uno llevó al otro. Si no, solo se parecen en algo. */
  readonly causa: boolean;
}

export interface Testigo {
  readonly vetas: readonly { readonly volumen: NumeroDeVolumen; readonly nombre: string }[];
  /** Cuántos años tiene de alto. */
  readonly alto: number;
  /** Del más antiguo al más reciente. */
  readonly puntos: readonly PuntoDelTestigo[];
  readonly hilos: readonly HiloDelTestigo[];
  /** Los años redondos y su altura. */
  readonly decadas: readonly { readonly anio: number; readonly y: number }[];
  readonly eras: readonly {
    readonly desde: number;
    readonly hasta: number;
    readonly nombre: string;
    readonly y: number;
    readonly alto: number;
  }[];
}

export function prepararTestigo(vista: VistaDelCorte, vinculos: readonly Vinculo[]): Testigo {
  const { desde, hasta } = vista.anios;
  const altura = (anio: number): number => hasta - anio + 0.5;
  const veta = new Map(vista.estratos.map(({ volumen, filas }, k) => [volumen, { k, filas }]));
  const puntos = vista.hitos.map(({ id, anio, titulo, estrato, fila }): PuntoDelTestigo => {
    const suya = veta.get(estrato);
    if (suya === undefined) throw new RangeError(`El hito ${id} está en un volumen sin veta: ${estrato}`);
    return { id, anio, titulo, volumen: estrato, x: suya.k + (fila + 0.5) / suya.filas, y: altura(anio) };
  });
  const lugares = new Map(puntos.map(({ id }, lugar) => [id, lugar]));
  const primera = Math.ceil(desde / 10) * 10;
  return {
    vetas: vista.estratos.map(({ volumen, nombre }) => ({ volumen, nombre })),
    alto: hasta - desde + 1,
    puntos,
    hilos: vinculos.flatMap(({ arista, desde: uno, hacia: otro }) => {
      const [a, b] = [lugares.get(uno.id), lugares.get(otro.id)];
      return a === undefined || b === undefined ? [] : [{ desde: a, hacia: b, causa: esCausa(arista) }];
    }),
    decadas: Array.from({ length: Math.floor((hasta - primera) / 10) + 1 }, (_, k) => ({
      anio: primera + 10 * k,
      y: altura(primera + 10 * k),
    })),
    eras: vista.eras.map((era) => {
      const [abajo, arriba] = [Math.max(era.desde, desde), Math.min(era.hasta, hasta)];
      return { ...era, y: hasta - arriba, alto: arriba - abajo + 1 };
    }),
  };
}

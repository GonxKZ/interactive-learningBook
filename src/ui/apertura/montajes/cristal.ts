/**
 * El canal del transistor, visto en el corte. Nanómetros.
 *
 * La puerta está hundida en el silicio y la carga le pasa por debajo. El origen es el centro de la puerta, en su cara
 * de abajo, sobre el plano de corte; lo que se dibuja sobresale tres nanómetros de ese plano, hacia quien mira.
 *
 * El cristal es el del silicio: cubos de 0,5431 nm con ocho átomos, cada uno unido a cuatro. El grueso del óxido es
 * ilustración, porque no tenemos fuente para él. De cada cien electrones se dibuja uno.
 */
import type { Montaje, Solido, V3 } from '#dominio/montaje/montaje.ts';
import { azar, caja, enFila, esfera } from './utiles.ts';

const A = 0.5431;
const CUBOS = { x: 5, y: 9, z: 48 } as const;
const OXIDO = 1.3;
const ATOMOS: readonly V3[] = [
  [0, 0, 0],
  [0, 0.5, 0.5],
  [0.5, 0, 0.5],
  [0.5, 0.5, 0],
  [0.25, 0.25, 0.25],
  [0.25, 0.75, 0.75],
  [0.75, 0.25, 0.75],
  [0.75, 0.75, 0.25],
];
const ENLACES: readonly V3[] = [
  [1, 1, 1],
  [1, -1, -1],
  [-1, 1, -1],
  [-1, -1, 1],
];
const ORIGEN: V3 = [-CUBOS.x * A, -OXIDO - CUBOS.y * A, (-CUBOS.z * A) / 2];
const en = ([x, y, z]: V3, sube = 0): V3 => [ORIGEN[0] + x * A, ORIGEN[1] + y * A + sube, ORIGEN[2] + z * A];

/** Los átomos salen de la cara plana del corte: crecen de nada a su tamaño, cada uno en su sitio. */
const tallar = (sale: number): readonly Solido[] => [
  ...ATOMOS.map((sitio, i) =>
    esfera(`atomo-${i}`, en(sitio, 0.1 * (1 - sale)), [0.2 * sale, 0.2 * sale, 0.2 * sale], 'silicio', {
      pieza: 'cristal',
      tono: 0.5,
      copias: enFila([CUBOS.x, CUBOS.y, CUBOS.z], [A, A, A]),
    }),
  ),
  // Los enlaces salen de los cuatro átomos del interior del cubo, y solo se dibujan en la cara que se ve.
  ...ATOMOS.slice(4).flatMap((sitio, i) =>
    ENLACES.map(([dx, dy, dz], k): Solido => {
      const de = en(sitio, 0.1);
      return {
        id: `enlace-${i}-${k}`,
        pieza: 'cristal',
        forma: 'hilo',
        en: de,
        hasta: [de[0] + (dx * A) / 4, de[1] + (dy * A) / 4, de[2] + (dz * A) / 4],
        radio: 0.028 * sale,
        material: 'silicio',
        copias: enFila([2, CUBOS.y, CUBOS.z], [A, A, A]),
      };
    }),
  ),
  // Entre las filas de átomos se vería el plano de corte, que es claro: detrás del cristal hay más cristal, a oscuras.
  caja('fondo-del-cristal', [-0.02, ORIGEN[1], 0], [0.04, CUBOS.y * A, CUBOS.z * A], 'silicio', {
    pieza: 'cristal',
    tono: -0.95 * sale,
  }),
  caja('oxido-de-la-puerta', [-1.4 * sale, -OXIDO, 0], [2.8 * sale, OXIDO, 19], 'oxido', { pieza: 'oxido' }),
];

let tallado: { readonly sale: number; readonly solidos: readonly Solido[] } | null = null;
/** Una vez fuera, el cristal no cambia: se guarda el último. */
function cristalQueSale(sale: number): readonly Solido[] {
  if (tallado?.sale !== sale) tallado = { sale, solidos: tallar(sale) };
  return tallado.solidos;
}

const ELECTRONES = 300;
/** Qué parte de la carga tiene que pasar para que un electrón cruce de lado a lado. */
const CRUCE = 0.16;

interface EstadoDelCanal {
  /** Tensión de la puerta. */
  readonly palabra: number;
  /** Parte de la carga que ya ha cruzado. */
  readonly pasada: number;
  /** Cuánto sobresale todo del plano de corte. */
  readonly sale: number;
}

/** Todo va de 0 a 1. */
export function cristal({ palabra, pasada, sale }: EstadoDelCanal): Montaje {
  const cruzan = Array.from({ length: ELECTRONES }, (_, i): Solido | null => {
    const f = (pasada - (i / ELECTRONES) * (1 - CRUCE)) / CRUCE;
    if (f <= 0 || f >= 1) return null;
    const baila = Math.sin(f * 40 + i) * 0.12;
    const hondo = 0.3 + azar(i + 700) ** 2 * 1.1 + baila * 0.5;
    return esfera(
      `electron-${i}`,
      [ORIGEN[0] - 0.12 + azar(i) * 0.62, -OXIDO - hondo, 11 - f * 22 + baila],
      [0.26, 0.26, 0.26],
      'dato',
      {
        pieza: 'electron',
        luz: 1,
      },
    );
  }).filter((solido) => solido !== null);
  return {
    metros: 1e-9,
    pose: { mira: [0, -OXIDO, 0], distancia: 13.4, grados: -84, altura: 8 },
    solidos:
      sale < 0.01
        ? []
        : [
            ...cristalQueSale(sale),
            caja('puerta', [-1.4 * sale, 0, 0], [2.8 * sale, 48, 19], 'tungsteno', {
              pieza: 'puerta',
              luz: palabra * 0.14,
            }),
            ...cruzan,
          ],
  };
}

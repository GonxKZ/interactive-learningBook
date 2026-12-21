/**
 * El canal del transistor, partido por la mitad. Nanómetros.
 *
 * El cristal es el del silicio: cubos de 0,5431 nm con ocho átomos, cada uno unido a cuatro. La puerta y el óxido
 * son ilustración, porque no tenemos fuente para sus medidas. Cada bola de luz es un electrón de cada cien.
 */
import type { Solido, V3 } from '#dominio/montaje/montaje.ts';
import { azar, caja, enFila, esfera } from './utiles.ts';
import type { Nivel } from './memoria.ts';

const A = 0.5431;
const CELDAS = { x: 5, y: 9, z: 52 } as const;
const BASE: readonly V3[] = [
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
const COPIAS = enFila([CELDAS.x, CELDAS.y, CELDAS.z], [A, A, A]);
const ORIGEN: V3 = [0.15, -CELDAS.y * A - 0.05, (-CELDAS.z * A) / 2];

const CRISTAL: readonly Solido[] = [
  ...BASE.map(([x, y, z], i) =>
    esfera(
      `atomo-${i}`,
      [ORIGEN[0] + x * A, ORIGEN[1] + y * A, ORIGEN[2] + z * A],
      [0.2, 0.2, 0.2],
      'silicio',
      { pieza: 'cristal', tono: 0.5, copias: COPIAS },
    ),
  ),
  // Los cuatro enlaces salen de los átomos que están en el interior del cubo.
  ...BASE.slice(4).flatMap(([x, y, z], i) =>
    ENLACES.map(([dx, dy, dz], k): Solido => {
      const de: V3 = [ORIGEN[0] + x * A, ORIGEN[1] + y * A + 0.1, ORIGEN[2] + z * A];
      return {
        id: `enlace-${i}-${k}`,
        forma: 'hilo',
        en: de,
        hasta: [de[0] + (dx * A) / 4, de[1] + (dy * A) / 4, de[2] + (dz * A) / 4],
        radio: 0.028,
        material: 'silicio',
        tono: 0,
        copias: enFila([2, CELDAS.y, CELDAS.z], [A, A, A]),
      };
    }),
  ),
];
const FIJOS: readonly Solido[] = [
  ...CRISTAL,
  // El resto del silicio, sin dibujar los átomos.
  caja('silicio-de-abajo', [22, -80, 0], [44, 80 - CELDAS.y * A - 0.1, 120], 'silicio', { tono: -0.5 }),
  caja('silicio-de-detras', [24, -30, 0], [42, 29.95, 120], 'silicio', { tono: -0.5 }),
  caja('oxido', [6, 0.06, 0], [12, 1.3, 17], 'oxido', { pieza: 'oxido', tono: 0.5 }),
  caja('contacto-del-vaso', [6, 0.06, 16.5], [12, 40, 9], 'tungsteno', { pieza: 'contacto' }),
  caja('contacto-de-bit', [6, 0.06, -16.5], [12, 40, 9], 'tungsteno', { pieza: 'contacto' }),
  caja('separador-a', [6, 0.06, 10.2], [12, 30, 3.4], 'oxido', { tono: 0.1 }),
  caja('separador-b', [6, 0.06, -10.2], [12, 30, 3.4], 'oxido', { tono: 0.1 }),
];

const ELECTRONES = 300;

/** `palabra` es la tensión de la puerta; `pasada`, la parte de la carga que ya ha cruzado. Las dos, de 0 a 1. */
export function canal({ palabra, pasada }: { readonly palabra: number; readonly pasada: number }): Nivel {
  const cruzan = Array.from({ length: ELECTRONES }, (_, i): Solido | null => {
    // Cada uno sale cuando le toca y tarda en cruzar lo que tarda en pasar un 6 % de la carga.
    const f = (pasada - (i / ELECTRONES) * 0.94) / 0.06;
    if (f <= 0 || f >= 1) return null;
    const baila = Math.sin(f * 40 + i) * 0.12;
    return esfera(
      `electron-${i}`,
      [0.02 + azar(i) * 0.9, -0.34 - azar(i + 700) ** 2 * 1.1 + baila * 0.5, 13 - f * 26 + baila],
      [0.3, 0.3, 0.3],
      'dato',
      { luz: 1 },
    );
  }).filter((s) => s !== null);
  return {
    metros: 1e-9,
    solidos: [
      ...FIJOS,
      caja('puerta', [6, 1.36, 0], [12, 28, 17], 'tungsteno', {
        pieza: 'puerta',
        tono: -0.1,
        luz: palabra * 0.14,
      }),
      ...cruzan,
    ],
  };
}

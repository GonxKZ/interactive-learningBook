/**
 * La sala de máquinas. Metros.
 *
 * Los armarios miden lo que mide un armario de 42 huecos (0,60 × 1,20 × 2,00 m, con huecos de 44,45 mm) y el
 * suelo es de baldosas de 60 cm. Lo que lleva cada uno dentro es inventado.
 */
import type { Montaje, Solido } from '#dominio/montaje/montaje.ts';
import { azar, caja, cilindro, enFila } from './utiles.ts';
import type { Caja } from './utiles.ts';

export const MESA = { x: 0.35, z: 1.55, alto: 0.74 } as const;
const HUECO = 0.04445;
const POR_FILA = 14;
const FILAS = [-3.7, -1.35] as const;

/** Un aparato de dos huecos, que es lo más corriente, con ocho discos en el frente. */
const DE_DOS = 2 * HUECO;
const APARATOS = 19;
const DISCOS = 8;

/**
 * Un armario por delante. Los discos de todos sus aparatos son una sola cuadrícula, y encima van las chapas lisas de
 * los que no tienen: así cada armario son tres dibujos y no sesenta, y la sala no pesa.
 */
function frente(clave: string, n: number, x: number, z: number): readonly Solido[] {
  const chapas: Caja[] = [];
  for (let i = 0; i < APARATOS; i += 1) {
    const r = azar(n * 97 + i * 13);
    if (r > 0.42) continue;
    const ocupa = Math.min(APARATOS - i, r < 0.12 ? 2 : 1);
    chapas.push(
      caja(
        `${clave}-chapa-${i}`,
        [x, 0.07 + HUECO + i * DE_DOS, z + 0.018],
        [0.482, ocupa * DE_DOS - 0.005, 0.02],
        'papel',
        { pieza: 'armarios', tono: r < 0.2 ? -0.3 : 0.15 },
      ),
    );
    i += ocupa - 1;
  }
  const paso = 0.4 / DISCOS;
  const boca = 0.4 / 24;
  return [
    ...Array.from({ length: APARATOS }, (_, i) =>
      caja(
        `${clave}-aparato-${i}`,
        [x, 0.07 + HUECO + i * DE_DOS, z + 0.012],
        [0.482, DE_DOS - 0.005, 0.016],
        'papel',
        { pieza: 'armarios', tono: 0.1 },
      ),
    ),
    caja(
      `${clave}-discos`,
      [x - 0.2 + paso / 2, 0.078 + HUECO, z + 0.022],
      [paso * 0.78, DE_DOS - 0.021, 0.006],
      'carton',
      { pieza: 'armarios', tono: -0.25, copias: enFila([DISCOS, APARATOS, 1], [paso, DE_DOS, 0]) },
    ),
    ...chapas,
    // Dos conmutadores arriba, con sus 24 bocas cada uno.
    caja(
      `${clave}-conmutadores`,
      [x, 0.07 + 39 * HUECO, z + 0.012],
      [0.482, 2 * HUECO - 0.005, 0.016],
      'papel',
      {
        pieza: 'armarios',
        tono: -0.5,
      },
    ),
    caja(
      `${clave}-bocas`,
      [x - 0.2 + boca / 2, 0.078 + 39 * HUECO, z + 0.022],
      [boca * 0.78, HUECO - 0.021, 0.006],
      'carton',
      { pieza: 'armarios', tono: 0.2, copias: enFila([24, 2, 1], [boca, HUECO, 0]) },
    ),
  ];
}

/** El de la fila de atrás no enseña el frente: lo tapa el de delante. */
function armario(n: number, x: number, z: number, detras: boolean): readonly Solido[] {
  const clave = `armario-${n}`;
  return [
    caja(clave, [x, 0, z - 0.6], [0.594, 2, 1.18], 'carton', { pieza: 'armarios' }),
    ...(detras
      ? []
      : [
          // La rejilla de la tapa, por donde sale el aire caliente.
          caja(`${clave}-rejilla`, [x - 0.2, 2, z - 0.62], [0.03, 0.008, 0.7], 'carton', {
            pieza: 'armarios',
            tono: -0.3,
            copias: enFila([9, 1, 1], [0.05, 0, 0]),
          }),
          caja(`${clave}-puerta`, [x, 0, z], [0.588, 2, 0.014], 'carton', { pieza: 'armarios', tono: -0.15 }),
          ...frente(clave, n, x, z),
        ]),
  ];
}

/** La bandeja de cables que cruza por encima de los armarios. */
function bandeja(z: number, n: number): readonly Solido[] {
  const y = 2.32;
  return [
    caja(`bandeja-${n}-a`, [0, y, z - 0.42], [8.9, 0.06, 0.012], 'carton', { pieza: 'bandejas', tono: -0.1 }),
    caja(`bandeja-${n}-b`, [0, y, z - 0.18], [8.9, 0.06, 0.012], 'carton', { pieza: 'bandejas', tono: -0.1 }),
    caja(`bandeja-${n}-peldanos`, [-4.35, y, z - 0.3], [0.02, 0.012, 0.24], 'carton', {
      pieza: 'bandejas',
      copias: enFila([30, 1, 1], [0.3, 0, 0]),
    }),
    caja(`bandeja-${n}-cables`, [0, y + 0.012, z - 0.36], [8.9, 0.016, 0.014], 'papel', {
      pieza: 'bandejas',
      tono: -0.55,
      copias: enFila([1, 1, 7], [0, 0, 0.02]),
    }),
  ];
}

/** Nada se mueve en la sala, así que se construye una vez. */
const SOLIDOS: readonly Solido[] = [
  caja('suelo', [0, -0.05, -0.6], [12.6, 0.05, 9], 'papel', { pieza: 'suelo' }),
  caja('juntas-x', [-6, 0, -0.6], [0.006, 0.001, 9], 'carton', {
    pieza: 'suelo',
    tono: -0.4,
    copias: enFila([21, 1, 1], [0.6, 0, 0]),
  }),
  caja('juntas-z', [0, 0, -5.1], [12.6, 0.001, 0.006], 'carton', {
    pieza: 'suelo',
    tono: -0.4,
    copias: enFila([1, 1, 16], [0, 0, 0.6]),
  }),
  // Las baldosas perforadas, delante de cada fila: por ahí sube el aire frío.
  ...FILAS.map((z, n) =>
    caja(`perforadas-${n}`, [-3.9, 0.001, z + 0.33], [0.016, 0.0015, 0.016], 'carton', {
      pieza: 'suelo',
      tono: -0.7,
      copias: enFila([130, 1, 9], [0.06, 0, 0.06]),
    }),
  ),
  caja('muro', [0, 0, -5.13], [12.6, 2.9, 0.06], 'papel', { pieza: 'pared', tono: -0.05 }),
  caja('zocalo-del-muro', [0, 0, -5.09], [12.6, 0.12, 0.02], 'carton', { pieza: 'pared' }),
  ...FILAS.flatMap((z, f) => [
    ...Array.from({ length: POR_FILA }, (_, i) =>
      armario(f * 100 + i, (i - (POR_FILA - 1) / 2) * 0.602, z, f === 0),
    ).flat(),
    ...bandeja(z, f),
  ]),
  caja('mesa', [MESA.x, MESA.alto - 0.028, MESA.z], [1.7, 0.028, 0.86], 'carton', {
    pieza: 'mesa',
    tono: 0.25,
  }),
  caja('patas', [MESA.x - 0.8, 0, MESA.z - 0.38], [0.045, MESA.alto - 0.027, 0.045], 'carton', {
    pieza: 'mesa',
    tono: -0.2,
    copias: enFila([2, 1, 2], [1.6, 0, 0.76]),
  }),
  cilindro('taburete', [MESA.x + 0.12, 0.45, MESA.z + 0.78], [0.36, 0.05, 0.36], 'carton', {
    pieza: 'taburete',
    tono: -0.2,
  }),
  cilindro('taburete-pie', [MESA.x + 0.12, 0.02, MESA.z + 0.78], [0.045, 0.43, 0.045], 'carton', {
    pieza: 'taburete',
    tono: -0.4,
  }),
  cilindro('taburete-base', [MESA.x + 0.12, 0, MESA.z + 0.78], [0.42, 0.02, 0.42], 'carton', {
    pieza: 'taburete',
    tono: -0.4,
  }),
];

/** En papel, tantos agujeros tan juntos y tan lejos no se distinguen: son una mancha. */
const SIN_AGUJEROS = SOLIDOS.filter(({ id }) => !id.startsWith('perforadas'));

/** Encima de la mesa está el ordenador, que es otro nivel, en centímetros. */
export const sala = (ordenador: Montaje, enPapel = false): Montaje => ({
  metros: 1,
  pose: { mira: [0, 0.7, -0.6], distancia: 11.5, grados: -24, altura: 27 },
  solidos: enPapel ? SIN_AGUJEROS : SOLIDOS,
  dentro: { pieza: 'mesa', en: [MESA.x, MESA.alto, MESA.z], montaje: ordenador },
});

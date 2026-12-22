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

/** Lo que hay en el frente de un armario: qué hueco empieza y cuántos ocupa cada aparato. */
function aparatos(
  armario: number,
): readonly { readonly hueco: number; readonly ocupa: number; readonly clase: 0 | 1 | 2 }[] {
  const lista: { hueco: number; ocupa: number; clase: 0 | 1 | 2 }[] = [
    { hueco: 40, ocupa: 1, clase: 2 },
    { hueco: 39, ocupa: 1, clase: 2 },
  ];
  for (let hueco = 1; hueco < 38;) {
    const r = azar(armario * 97 + hueco * 13);
    const ocupa = Math.min(38 - hueco, r < 0.14 ? 4 : r < 0.6 ? 2 : 1);
    if (r < 0.92) lista.push({ hueco, ocupa, clase: ocupa === 4 ? 0 : 1 });
    hueco += ocupa;
  }
  return lista;
}

function armario(n: number, x: number, z: number): readonly Solido[] {
  const clave = `armario-${n}`;
  const frente: Caja[] = [
    caja(`${clave}-puerta`, [x, 0, z], [0.588, 2, 0.014], 'carton', { pieza: 'armarios', tono: -0.15 }),
  ];
  for (const { hueco, ocupa, clase } of aparatos(n)) {
    const y = 0.07 + hueco * HUECO;
    frente.push(
      caja(`${clave}-aparato-${hueco}`, [x, y, z + 0.012], [0.482, ocupa * HUECO - 0.005, 0.016], 'papel', {
        pieza: 'armarios',
        tono: clase === 2 ? -0.5 : 0.1,
      }),
    );
    // Bahías de disco, o las 24 bocas de un conmutador.
    const bahias = clase === 2 ? 24 : ocupa === 4 ? 12 : ocupa === 2 ? 8 : 6;
    const paso = 0.4 / bahias;
    frente.push(
      caja(
        `${clave}-bahias-${hueco}`,
        [x - 0.2 + paso / 2, y + 0.008, z + 0.022],
        [paso * 0.78, ocupa * HUECO - 0.021, 0.006],
        'carton',
        { pieza: 'armarios', tono: clase === 2 ? 0.2 : -0.25, copias: enFila([bahias, 1, 1], [paso, 0, 0]) },
      ),
    );
  }
  return [
    caja(clave, [x, 0, z - 0.6], [0.594, 2, 1.18], 'carton', { pieza: 'armarios' }),
    // La rejilla de la tapa, por donde sale el aire caliente.
    caja(`${clave}-rejilla`, [x - 0.2, 2, z - 0.62], [0.03, 0.008, 0.7], 'carton', {
      pieza: 'armarios',
      tono: -0.3,
      copias: enFila([9, 1, 1], [0.05, 0, 0]),
    }),
    ...frente,
  ];
}

/** La bandeja de cables que cruza por encima de los armarios. */
function bandeja(z: number, n: number): readonly Solido[] {
  const y = 2.32;
  return [
    caja(`bandeja-${n}-a`, [0, y, z - 0.42], [8.9, 0.06, 0.012], 'carton', { tono: -0.1 }),
    caja(`bandeja-${n}-b`, [0, y, z - 0.18], [8.9, 0.06, 0.012], 'carton', { tono: -0.1 }),
    caja(`bandeja-${n}-peldanos`, [-4.35, y, z - 0.3], [0.02, 0.012, 0.24], 'carton', {
      copias: enFila([30, 1, 1], [0.3, 0, 0]),
    }),
    caja(`bandeja-${n}-cables`, [0, y + 0.012, z - 0.36], [8.9, 0.016, 0.014], 'papel', {
      tono: -0.55,
      copias: enFila([1, 1, 7], [0, 0, 0.02]),
    }),
  ];
}

/** Nada se mueve en la sala, así que se construye una vez. */
const SOLIDOS: readonly Solido[] = [
  caja('suelo', [0, -0.05, -0.6], [12.6, 0.05, 9], 'papel'),
  caja('juntas-x', [-6, 0, -0.6], [0.006, 0.001, 9], 'carton', {
    tono: -0.4,
    copias: enFila([21, 1, 1], [0.6, 0, 0]),
  }),
  caja('juntas-z', [0, 0, -5.1], [12.6, 0.001, 0.006], 'carton', {
    tono: -0.4,
    copias: enFila([1, 1, 16], [0, 0, 0.6]),
  }),
  // Las baldosas perforadas, delante de cada fila: por ahí sube el aire frío.
  ...FILAS.map((z, n) =>
    caja(`perforadas-${n}`, [-3.9, 0.001, z + 0.33], [0.016, 0.0015, 0.016], 'carton', {
      tono: -0.7,
      copias: enFila([130, 1, 9], [0.06, 0, 0.06]),
    }),
  ),
  caja('muro', [0, 0, -5.13], [12.6, 2.9, 0.06], 'papel', { tono: -0.05 }),
  caja('zocalo-del-muro', [0, 0, -5.09], [12.6, 0.12, 0.02], 'carton'),
  ...FILAS.flatMap((z, f) => [
    ...Array.from({ length: POR_FILA }, (_, i) =>
      armario(f * 100 + i, (i - (POR_FILA - 1) / 2) * 0.602, z),
    ).flat(),
    ...bandeja(z, f),
  ]),
  caja('mesa', [MESA.x, MESA.alto - 0.028, MESA.z], [1.7, 0.028, 0.86], 'carton', {
    pieza: 'mesa',
    tono: 0.25,
  }),
  caja('patas', [MESA.x - 0.8, 0, MESA.z - 0.38], [0.045, MESA.alto - 0.027, 0.045], 'carton', {
    tono: -0.2,
    copias: enFila([2, 1, 2], [1.6, 0, 0.76]),
  }),
  cilindro('taburete', [MESA.x + 0.12, 0.45, MESA.z + 0.78], [0.36, 0.05, 0.36], 'carton', { tono: -0.2 }),
  cilindro('taburete-pie', [MESA.x + 0.12, 0.02, MESA.z + 0.78], [0.045, 0.43, 0.045], 'carton', {
    tono: -0.4,
  }),
  cilindro('taburete-base', [MESA.x + 0.12, 0, MESA.z + 0.78], [0.42, 0.02, 0.42], 'carton', { tono: -0.4 }),
];

/** Encima de la mesa está el ordenador, que es otro nivel, en centímetros. */
export const sala = (ordenador: Montaje): Montaje => ({
  metros: 1,
  pose: { mira: [0, 0.7, -0.6], distancia: 11.5, grados: -24, altura: 27 },
  solidos: SOLIDOS,
  dentro: { pieza: 'mesa', en: [MESA.x, MESA.alto, MESA.z], montaje: ordenador },
});

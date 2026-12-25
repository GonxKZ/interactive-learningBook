/**
 * La placa base, con el procesador, los cuatro zócalos y las pistas que los unen. Milímetros.
 *
 * El tamaño (244 × 244 mm) es el de una placa micro ATX. El procesador, los zócalos y las pistas están donde
 * suelen estar; el dibujo no copia ninguna placa concreta.
 */
import type { Montaje, Solido, V3 } from '#dominio/montaje/montaje.ts';
import { azar, caja, cilindro, enFila, limitar, recordando } from './utiles.ts';

export interface EstadoDeLaPlaca {
  /** Del conector al procesador, de 0 a 1. `null` si no va nada. */
  readonly entrada: number | null;
  /** Cuánto tiene encendido el procesador. */
  readonly procesador: number;
  /** Del procesador, en 0, al zócalo, en 1. */
  readonly bus: { readonly por: number; readonly lineas: 'ordenes' | 'datos' } | null;
  /** De 0, en su sitio, a 1, apartado: el disipador que tapa el procesador. */
  readonly disipador: number;
}

export const ZOCALOS_Z = [-66, -76, -86, -96] as const;
const [PRIMERO] = ZOCALOS_Z;
/** El centro del módulo pinchado: 30 mm de alto, con 4 dentro del zócalo. */
export const MODULO_EN: V3 = [0, 20, PRIMERO];

type Punto = readonly [x: number, z: number];
/** Un trozo de pista apagado, y a qué parte del recorrido está. */
interface Trozo {
  readonly apagado: Solido;
  readonly en: number;
}

/** Una pista: tramos rectos, partidos en trozos para que la luz corra por ellos. */
function pista(id: string, puntos: readonly Punto[], ancho: number): readonly Trozo[] {
  const largos = puntos
    .slice(1)
    .map(([x, z], i) => Math.hypot(x - (puntos[i]?.[0] ?? x), z - (puntos[i]?.[1] ?? z)));
  const total = largos.reduce((a, b) => a + b, 0);
  let recorrido = 0;
  return largos.flatMap((largo, i) => {
    const a = puntos[i] ?? [0, 0];
    const b = puntos[i + 1] ?? a;
    const trozos = Math.max(1, Math.round(largo / 5));
    const antes = recorrido;
    recorrido += largo;
    return Array.from({ length: trozos }, (_, k): Trozo => {
      const u = (k + 0.5) / trozos;
      return {
        en: (antes + largo * u) / total,
        apagado: caja(
          `${id}-${i}-${k}`,
          [a[0] + (b[0] - a[0]) * u, 0, a[1] + (b[1] - a[1]) * u],
          [largo / trozos + ancho * 0.6, 0.16, ancho],
          'cobre',
          { giro: [0, (Math.atan2(a[1] - b[1], b[0] - a[0]) * 180) / Math.PI, 0], pieza: 'pistas', luz: 0 },
        ),
      };
    });
  });
}

/** Enciende lo que la luz acaba de pasar. `cola` es lo larga que es la estela, de 0 a 1. Lo demás ni se toca. */
const recorrer = (trozos: readonly Trozo[], por: number | null, cola: number): readonly Solido[] =>
  trozos.map(({ apagado, en }) => {
    const luz = por === null || en > por ? 0 : limitar(1 - (por - en) / cola);
    return luz === 0 ? apagado : { ...apagado, luz };
  });

const LINEAS = 64;
const lineaDelBus = (i: number): readonly Punto[] => {
  const n = i - (LINEAS - 1) / 2;
  const xa = n * 0.62,
    xb = n * 1.78,
    dx = Math.abs(xb - xa);
  return [
    [xa, 2],
    [xa, -8 - (36 - dx) * 0.35],
    [xb, -8 - (36 - dx) * 0.35 - dx],
    [xb, PRIMERO + 4],
  ];
};

const ENTRADAS = [
  pista(
    'entrada-a',
    [
      [98, -40],
      [74, -40],
      [50, 8],
      [31, 20],
    ],
    0.9,
  ),
  pista(
    'entrada-b',
    [
      [98, -38.4],
      [74.8, -38.4],
      [51, 9.6],
      [31, 21.8],
    ],
    0.9,
  ),
];
const BUS = Array.from({ length: LINEAS }, (_, i) => pista(`bus-${i}`, lineaDelBus(i), 0.5));
/** Las que llevan órdenes van en medio. */
const esOrden = (i: number): boolean => i >= 20 && i < 44;

const FIJOS: readonly Solido[] = [
  caja('placa', [0, -1.6, 0], [244, 1.6, 244], 'laca', { pieza: 'placa', tono: -0.55 }),
  ...ZOCALOS_Z.flatMap((z, i): readonly Solido[] => [
    caja(`zocalo-${i}`, [0, 0, z], [141, 9, 6.4], 'plastico', {
      pieza: 'zocalo',
      tono: i % 2 === 0 ? -0.8 : 0,
    }),
    caja(`zocalo-${i}-ranura`, [0, 9, z], [134, 0.05, 1.6], 'plastico', { pieza: 'zocalo', tono: -1 }),
    caja(`zocalo-${i}-lenguetas`, [-73, 0, z], [6, 17, 6.2], 'plastico', {
      pieza: 'zocalo',
      tono: 0.6,
      copias: enFila([2, 1, 1], [146, 0, 0]),
    }),
  ]),
  // El procesador en su zócalo.
  caja('zocalo-cpu', [0, 0, 24], [62, 2.4, 62], 'plastico', { pieza: 'procesador', tono: -0.8 }),
  caja('marco-cpu', [0, 2.4, 24], [54, 0.8, 54], 'aluminio', { pieza: 'procesador', tono: -0.2 }),
  // Bobinas y condensadores de la alimentación, en ele alrededor del procesador.
  caja('bobinas-a', [-48, 0, -6], [8, 8, 8], 'plastico', {
    pieza: 'regulador',
    tono: -0.4,
    copias: enFila([1, 1, 6], [0, 0, 10.5]),
  }),
  caja('bobinas-b', [-32, 0, 68], [8, 8, 8], 'plastico', {
    pieza: 'regulador',
    tono: -0.4,
    copias: enFila([6, 1, 1], [10.5, 0, 0]),
  }),
  cilindro('condensadores-a', [-38, 0, -6], [6.3, 11, 6.3], 'aluminio', {
    pieza: 'regulador',
    copias: enFila([1, 1, 7], [0, 0, 9]),
  }),
  cilindro('condensadores-b', [-34, 0, 60], [6.3, 11, 6.3], 'aluminio', {
    pieza: 'regulador',
    copias: enFila([8, 1, 1], [9, 0, 0]),
  }),
  caja('transistores', [-58, 0, -6], [5, 1, 6], 'resina', {
    pieza: 'regulador',
    tono: -0.4,
    copias: enFila([1, 1, 8], [0, 0, 8]),
  }),
  // Conectores del lado derecho.
  caja('puertos', [108, 0, -40], [22, 16, 15], 'aluminio', {
    pieza: 'puertos',
    copias: enFila([1, 1, 5], [0, 0, 22]),
  }),
  caja('puertos-huecos', [119.2, 3, -40], [0.4, 10, 12], 'plastico', {
    pieza: 'puertos',
    tono: -1,
    copias: enFila([1, 1, 5], [0, 0, 22]),
  }),
  // Tarjetas, chip de la placa, pila y alimentación.
  caja('pcie', [18, 0, 92], [90, 11, 7], 'plastico', {
    pieza: 'ranuras',
    tono: -0.9,
    copias: enFila([1, 1, 2], [0, 0, 20]),
  }),
  caja('chip-de-la-placa', [-62, 0, 92], [38, 3, 38], 'aluminio', { pieza: 'chip-de-la-placa', tono: -0.5 }),
  caja('aletas', [-78.5, 3, 92], [1, 7, 38], 'aluminio', {
    pieza: 'chip-de-la-placa',
    tono: -0.2,
    copias: enFila([12, 1, 1], [3, 0, 0]),
  }),
  cilindro('pila', [84, 0, 84], [20, 3.4, 20], 'aluminio', { pieza: 'pila', tono: 0.5 }),
  caja('alimentacion', [-112, 0, -30], [10, 14, 52], 'plastico', { pieza: 'alimentacion', tono: 0.7 }),
  caja('alimentacion-huecos', [-114.4, 14, -52], [3.2, 0.05, 3.2], 'plastico', {
    pieza: 'alimentacion',
    tono: -1,
    copias: enFila([2, 1, 12], [4.4, 0, 4.2]),
  }),
  // Resistencias y condensadores pequeños.
  ...Array.from({ length: 150 }, (_, i): Solido => {
    const x = -104 + azar(i * 3) * 200,
      z = -56 + azar(i * 3 + 1) * 166;
    const tapado = Math.abs(x) < 66 && z < 62;
    return caja(
      `pasivo-${i}`,
      [tapado ? 72 + azar(i) * 22 : x, 0, z],
      azar(i * 3 + 2) > 0.5 ? [2, 0.8, 1.2] : [1.2, 0.8, 2],
      azar(i) > 0.5 ? 'ceramica' : 'resina',
      { pieza: 'pasivos', canto: 0.1 },
    );
  }),
];

/** Lo larga que es la estela de cada luz, en partes de su pista. */
const ESTELA = { entrada: 0.55, bus: 0.6 } as const;

const solidosDe = recordando(
  (estado: EstadoDeLaPlaca) => JSON.stringify(estado),
  ({ entrada, procesador, bus, disipador }): readonly Solido[] => {
    const lejos = disipador * 420;
    return [
      ...FIJOS,
      // Encendido, la luz se le escapa por los lados.
      caja('sustrato-cpu', [0, 3.2, 24], [46, 1.2, 46], 'resina', {
        pieza: 'procesador',
        tono: 0.3,
        luz: procesador * 0.35,
      }),
      caja('procesador', [0, 4.4, 24], [37.5, 2.6, 37.5], 'aluminio', {
        pieza: 'procesador',
        tono: 0.1,
        impresos: [{ texto: 'procesador', en: [0, 0], cuerpo: 4 }],
      }),
      ...ENTRADAS.flatMap((trozos) => recorrer(trozos, entrada, ESTELA.entrada)),
      ...BUS.flatMap((trozos, i) =>
        recorrer(trozos, bus !== null && (bus.lineas === 'datos' || esOrden(i)) ? bus.por : null, ESTELA.bus),
      ),
      ...(disipador < 1
        ? [
            caja('disipador-base', [0, 7 + lejos, 24], [70, 6, 70], 'aluminio', {
              pieza: 'disipador',
              tono: -0.1,
            }),
            caja('disipador-aletas', [-34, 13 + lejos, 24], [0.9, 26, 70], 'aluminio', {
              pieza: 'disipador',
              copias: enFila([24, 1, 1], [3, 0, 0]),
            }),
            cilindro('ventilador', [0, 39 + lejos, 24], [68, 14, 68], 'plastico', {
              pieza: 'disipador',
              tono: -0.8,
            }),
          ]
        : []),
    ];
  },
);

export function placa(estado: EstadoDeLaPlaca, memoria?: Montaje): Montaje {
  const { bus } = estado;
  // Cuando la luz ya ha salido de la pista da igual por dónde vaya.
  const enLaPista = bus !== null && bus.por > 0 && bus.por < 1 + ESTELA.bus;
  return {
    metros: 1e-3,
    pose: { mira: [0, 4, 0], distancia: 420, grados: -24, altura: 44 },
    ...(memoria !== undefined && {
      dentro: { pieza: 'modulo', en: MODULO_EN, giro: [90, 0, 0], montaje: memoria },
    }),
    solidos: solidosDe({ ...estado, bus: enLaPista ? bus : null }),
  };
}

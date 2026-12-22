/**
 * Una celda SRAM, con sus seis transistores tumbados en el silicio.
 *
 * Los transistores están donde se cruza una tira de silicio con una puerta. Las tiras de fuera son de nMOS (el acceso
 * y el que baja la salida) y las de dentro, de pMOS. Cada salida cruza por el metal hasta la puerta del otro lado, y
 * esos dos cruces son el anillo. Las líneas de bit van en una capa y la de palabra, encima y en perpendicular.
 *
 * El reparto en cuatro tiras y las alturas son una ilustración. La lámina avisa de que ninguna fuente da medidas.
 */
import type { DeQuien, Punto } from '#dominio/circuitos/en-relieve.ts';
import { suPaso, suRecorrido } from '#dominio/montaje/contrato.ts';
import type { EstadoDelPaso } from '#dominio/montaje/contrato.ts';
import type { Montaje, Solido, V3 } from '#dominio/montaje/montaje.ts';

/** Tensión de cada cable, de 0 a 1. */
export interface Estado {
  readonly palabra: number;
  readonly bit: number;
  readonly bitNegada: number;
  readonly q: number;
  readonly qBarra: number;
}

/** Aislada, con un 1 guardado y las dos líneas de bit cargadas, como están antes de leer. */
export const REPOSO: Estado = { palabra: 0, bit: 1, bitNegada: 1, q: 1, qBarra: 0 };

const seguido = (cambios: readonly Partial<Estado>[]): readonly Estado[] =>
  cambios.reduce<readonly Estado[]>(
    (pasos, cambio) => [...pasos, { ...(pasos.at(-1) ?? REPOSO), ...cambio }],
    [],
  );

/** Un estado por cada paso escrito en la lámina. */
export const PASOS = {
  leer: seguido([{}, { palabra: 1 }, { bitNegada: 0.8 }, { bitNegada: 0.6 }, { palabra: 0 }]),
  escribir: seguido([
    { bit: 0, bitNegada: 1 },
    { palabra: 1 },
    { q: 0.5 },
    { q: 0.3, qBarra: 0.7 },
    { q: 0, qBarra: 1, palabra: 0 },
  ]),
} satisfies Readonly<Record<string, readonly Estado[]>>;

export const estadoDelPaso = ((recorrido, paso) =>
  suPaso<Estado>(PASOS[suRecorrido(PASOS, recorrido)], paso)) satisfies EstadoDelPaso<Estado>;

const TIRA = { alto: 1.4, suelo: 0.5 } as const;
const PUERTA = { alto: 1.1, fondo: 2.2, y: TIRA.suelo + TIRA.alto + 0.15 } as const;
const PRIMER_METAL = 5;
const LINEAS_DE_BIT = 8;
const PALABRA = 12;

/** Cuánto y cuándo se aparta cada capa: la de arriba sale primero y sube más. */
const CAPA = {
  palabra: { aparte: [0, 11, 0], turno: 0 },
  bit: { aparte: [0, 8.5, 0], turno: 0.25 },
  alimentacion: { aparte: [0, 6.4, 0], turno: 0.4 },
  cruces: { aparte: [0, 4.4, 0], turno: 0.6 },
  puertas: { aparte: [0, 2.2, 0], turno: 0.8 },
} as const satisfies Readonly<Record<string, Pick<Solido, 'aparte' | 'turno'>>>;

type Caja = Extract<Solido, { readonly forma: 'caja' | 'cilindro' | 'esfera' }>;
const caja = (
  id: string,
  en: V3,
  mide: V3,
  resto: DeQuien & Pick<Caja, 'luz' | 'material' | 'tono'>,
): Solido => ({
  id,
  forma: 'caja',
  en,
  mide,
  ...resto,
});

const FIJOS: readonly Solido[] = [
  caja('oblea', [0, -2.5, 0], [32, 2.5, 28], { material: 'silicio', tono: -0.35 }),
  // El óxido que separa una tira de otra.
  caja('oxido', [0, 0, 0], [32, TIRA.suelo, 28], { material: 'oxido', tono: 0.2 }),
];

interface Transistor {
  readonly id: 'm1' | 'm2' | 'm3' | 'm4' | 'm5' | 'm6';
  readonly en: Punto;
  readonly ancho: number;
  /** Deja pasar la corriente con un 1 en la puerta (nMOS) o con un 0 (pMOS). */
  readonly conUn: 0 | 1;
  readonly puerta: (estado: Estado) => number;
}

const N = 2.6;
const P = 1.8;

export const TRANSISTORES: readonly Transistor[] = [
  { id: 'm5', en: [-10, -5], ancho: N, conUn: 1, puerta: ({ palabra }) => palabra },
  { id: 'm1', en: [-10, 5], ancho: N, conUn: 1, puerta: ({ q }) => q },
  { id: 'm2', en: [-3.6, 5], ancho: P, conUn: 0, puerta: ({ q }) => q },
  { id: 'm4', en: [3.6, -5], ancho: P, conUn: 0, puerta: ({ qBarra }) => qBarra },
  { id: 'm3', en: [10, -5], ancho: N, conUn: 1, puerta: ({ qBarra }) => qBarra },
  { id: 'm6', en: [10, 5], ancho: N, conUn: 1, puerta: ({ palabra }) => palabra },
];

/** Cuánto conduce, de 0 a 1. */
export const conduce = ({ conUn, puerta }: Transistor, estado: Estado): number =>
  conUn === 1 ? puerta(estado) : 1 - puerta(estado);

function transistor(cual: Transistor, estado: Estado): readonly Solido[] {
  const {
    id,
    en: [x, z],
    ancho,
  } = cual;
  return [
    // El canal: el trozo de tira que queda debajo de la puerta, y un poco a cada lado.
    caja(`${id}-canal`, [x, TIRA.suelo, z], [ancho, TIRA.alto, 6], {
      pieza: id,
      material: 'silicio',
      tono: cual.conUn === 1 ? 0.35 : 0,
      luz: conduce(cual, estado) * 0.6,
    }),
    {
      ...caja(`${id}-puerta`, [x, PUERTA.y, z], [ancho + 2.2, PUERTA.alto, PUERTA.fondo], {
        pieza: id,
        material: 'electrodo',
        luz: cual.puerta(estado),
        ...CAPA.puertas,
      }),
      impresos: [{ texto: id.toUpperCase(), en: [0, 0], cuerpo: 1.3, letra: 'codigo' }],
    },
  ];
}

/** Un pilar de tungsteno que une dos alturas. */
const pilar = (id: string, [x, z]: Punto, de: number, a: number, quien: DeQuien, luz: number): Solido => ({
  ...quien,
  id,
  forma: 'cilindro',
  en: [x, de, z],
  mide: [1, a - de, 1],
  material: 'tungsteno',
  luz,
});

/** La salida de un inversor: une sus dos transistores y sigue hasta la puerta del otro. */
function lado(cual: 'izquierdo' | 'derecho', vale: number, entra: number): readonly Solido[] {
  // El lado derecho es el izquierdo girado media vuelta.
  const s = cual === 'izquierdo' ? 1 : -1;
  const [pieza, id] = [`inversor-${cual}`, cual];
  const metal = { material: 'cobre', luz: vale, ...CAPA.cruces } as const;
  const tira = TIRA.suelo + TIRA.alto;
  return [
    caja(`${id}-salida`, [-6.8 * s, PRIMER_METAL, -1.1 * s], [8.4, 0.8, 1.2], { pieza, ...metal }),
    pilar(`${id}-pilar-n`, [-10 * s, -1.1 * s], tira, PRIMER_METAL, { pieza, ...CAPA.cruces }, vale),
    pilar(`${id}-pilar-p`, [-3.6 * s, -1.1 * s], tira, PRIMER_METAL, { pieza, ...CAPA.cruces }, vale),
    // Une las puertas de los dos transistores de este inversor, que miran lo mismo.
    caja(`${id}-entrada`, [-6.6 * s, PUERTA.y, 5 * s], [2, PUERTA.alto, PUERTA.fondo], {
      pieza,
      material: 'electrodo',
      luz: entra,
      ...CAPA.puertas,
    }),
    // De aquí en adelante es el cruce: lo que hace anillo de los dos inversores.
    caja(`${id}-cruce`, [-0.8 * s, PRIMER_METAL, -1.1 * s], [3.6, 0.8, 1.2], { pieza: 'anillo', ...metal }),
    caja(`${id}-cruce-al-fondo`, [1 * s, PRIMER_METAL, -3.2 * s], [1.2, 0.8, 4.6], {
      pieza: 'anillo',
      ...metal,
    }),
    pilar(
      `${id}-pilar-puerta`,
      [1 * s, -5 * s],
      PUERTA.y + PUERTA.alto,
      PRIMER_METAL,
      { pieza: 'anillo', ...CAPA.cruces },
      vale,
    ),
    caja(`${id}-toma`, [1 * s, PUERTA.y, -5 * s], [1.2, PUERTA.alto, PUERTA.fondo], {
      pieza: 'anillo',
      material: 'electrodo',
      luz: vale,
      ...CAPA.puertas,
    }),
  ];
}

const LARGO = 34;

/** Una línea de bit y el pilar por el que llega a su transistor de acceso. */
function lineaDeBit(
  pieza: 'linea-de-bit' | 'linea-de-bit-negada',
  s: 1 | -1,
  vale: number,
): readonly Solido[] {
  return [
    caja(pieza, [10 * s, LINEAS_DE_BIT, 0], [2.2, 1, LARGO], {
      pieza,
      material: 'cobre',
      luz: vale,
      ...CAPA.bit,
    }),
    pilar(
      `${pieza}-pilar`,
      [10 * s, 10.5 * s],
      TIRA.suelo + TIRA.alto,
      LINEAS_DE_BIT,
      { pieza, ...CAPA.bit },
      vale,
    ),
  ];
}

/** Los dos cables fijos: la alimentación, siempre a 1, y tierra, siempre a 0. */
function fijos(s: 1 | -1): readonly Solido[] {
  const tira = TIRA.suelo + TIRA.alto;
  const lado = s === 1 ? 'derecho' : 'izquierdo';
  return [
    pilar(
      `alimentacion-pilar-${lado}`,
      [3.6 * s, -10.5 * s],
      tira,
      PRIMER_METAL,
      { pieza: 'alimentacion', ...CAPA.alimentacion },
      1,
    ),
    caja(`alimentacion-${lado}`, [1.8 * s, PRIMER_METAL, -10.5 * s], [5.2, 0.8, 1.4], {
      pieza: 'alimentacion',
      material: 'cobre',
      luz: 1,
      ...CAPA.alimentacion,
    }),
    pilar(
      `alimentacion-subida-${lado}`,
      [0, -10.5 * s],
      PRIMER_METAL + 0.8,
      LINEAS_DE_BIT,
      { pieza: 'alimentacion', ...CAPA.alimentacion },
      1,
    ),
    pilar(
      `tierra-pilar-${lado}`,
      [10 * s, -10.5 * s],
      tira,
      PRIMER_METAL,
      { pieza: 'tierra', ...CAPA.alimentacion },
      0,
    ),
    caja(`tierra-${lado}`, [12.4 * s, PRIMER_METAL, -10.5 * s], [6.6, 0.8, 1.4], {
      pieza: 'tierra',
      material: 'cobre',
      tono: -0.5,
      ...CAPA.alimentacion,
    }),
    caja(`tierra-linea-${lado}`, [15 * s, LINEAS_DE_BIT, 0], [1.4, 1, LARGO], {
      pieza: 'tierra',
      material: 'cobre',
      tono: -0.5,
      ...CAPA.alimentacion,
    }),
    pilar(
      `tierra-subida-${lado}`,
      [15 * s, -10.5 * s],
      PRIMER_METAL + 0.8,
      LINEAS_DE_BIT,
      { pieza: 'tierra', ...CAPA.alimentacion },
      0,
    ),
  ];
}

/** Lo que queda de cada tira fuera de los transistores: por ahí entra y sale la corriente. */
const TIRAS: readonly Solido[] = ([-1, 1] as const).flatMap((s) => [
  ...[-10.2, 0, 10.2].map((z, i) =>
    caja(`tira-n-${s}-${i}`, [10 * s, TIRA.suelo, z], [N, TIRA.alto, i === 1 ? 4 : 4.4], {
      material: 'silicio',
      tono: 0.35,
    }),
  ),
  ...[-10.2, -0.1].map((z, i) =>
    caja(`tira-p-${s}-${i}`, [3.6 * s, TIRA.suelo, z * s], [P, TIRA.alto, i === 1 ? 3.8 : 4.4], {
      material: 'silicio',
    }),
  ),
]);

export function montaje(estado: Estado): Montaje {
  const { palabra, bit, bitNegada, q, qBarra } = estado;
  const deLaPalabra = {
    pieza: 'linea-de-palabra',
    material: 'aluminio',
    luz: palabra,
    ...CAPA.palabra,
  } as const;
  return {
    metros: 1e-8,
    pose: { mira: [1, 5.7, 0.5], distancia: 100, grados: -32, altura: 38 },
    solidos: [
      ...FIJOS,
      ...TIRAS,
      ...TRANSISTORES.flatMap((cual) => transistor(cual, estado)),
      ...lado('izquierdo', qBarra, q),
      ...lado('derecho', q, qBarra),
      ...fijos(-1),
      ...fijos(1),
      caja('alimentacion-linea', [0, LINEAS_DE_BIT, 0], [1.8, 1, LARGO], {
        pieza: 'alimentacion',
        material: 'cobre',
        luz: 1,
        ...CAPA.alimentacion,
      }),
      ...lineaDeBit('linea-de-bit-negada', -1, bitNegada),
      ...lineaDeBit('linea-de-bit', 1, bit),
      caja('linea-de-palabra', [0, PALABRA, 0], [LARGO, 1.2, 2.2], deLaPalabra),
      ...([-1, 1] as const).flatMap((s): readonly Solido[] => [
        caja(`palabra-brazo-${s}`, [13.1 * s, PALABRA, 3.45 * s], [1.4, 1.2, 4.7], deLaPalabra),
        pilar(
          `palabra-pilar-${s}`,
          [13.1 * s, 5 * s],
          PUERTA.y + PUERTA.alto,
          PALABRA,
          { pieza: 'linea-de-palabra', ...CAPA.palabra },
          palabra,
        ),
        caja(`palabra-toma-${s}`, [13.1 * s, PUERTA.y, 5 * s], [1.4, PUERTA.alto, PUERTA.fondo], {
          pieza: 'linea-de-palabra',
          material: 'electrodo',
          luz: palabra,
          ...CAPA.puertas,
        }),
      ]),
    ],
  };
}

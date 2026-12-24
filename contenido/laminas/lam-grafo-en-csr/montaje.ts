/**
 * El grafo al fondo y los dos arrays delante. De cada casilla del primero sale un hilo hasta el sitio del segundo en el
 * que empiezan los vecinos de ese vértice, y allí cae una marca. Los de uno son los que quedan entre su marca y la de al
 * lado. Si las dos caen juntas, no tiene ninguno.
 */
import type { EstadoDelPaso } from '#dominio/montaje/contrato.ts';
import { bandeja, caja, conCamara, flecha, letra, pasosDe } from '#dominio/montaje/formas.ts';
import type { Montaje, Solido, V3 } from '#dominio/montaje/montaje.ts';

const VERTICES = 6;
/** Las aristas, en el orden del array: primero las que salen del 0, después las del 1… */
const ARISTAS: readonly (readonly [de: number, a: number])[] = [
  [0, 1],
  [0, 3],
  [0, 4],
  [1, 2],
  [1, 4],
  [3, 0],
  [3, 4],
  [4, 5],
  [4, 2],
];
/** En qué casilla empiezan los de cada uno: cuántas aristas salen de los de antes. El último es el total. */
const INICIO = Array.from({ length: VERTICES + 1 }, (_, v) => ARISTAS.filter(([de]) => de < v).length);

type Encendido = `dibujo/v${number}` | `inicio/i${number}` | `vecinos/k${number}`;
export interface Estado {
  /** Las casillas del primer array que ya han dejado caer su marca en el segundo. */
  readonly marcas: readonly number[];
  readonly enciende: Encendido | null;
}

export const REPOSO: Estado = { marcas: INICIO.map((_, i) => i), enciende: null };

const PASOS: Readonly<Record<string, readonly Estado[]>> = {
  'los-del-tres': [
    { marcas: [], enciende: 'dibujo/v3' },
    { marcas: [3], enciende: 'inicio/i3' },
    { marcas: [3, 4], enciende: 'inicio/i4' },
    { marcas: [3, 4], enciende: 'vecinos/k5' },
    { marcas: [3, 4], enciende: 'vecinos/k6' },
  ],
  'uno-sin-nadie': [
    { marcas: [], enciende: 'dibujo/v2' },
    { marcas: [2], enciende: 'inicio/i2' },
    { marcas: [2, 3], enciende: 'inicio/i3' },
  ],
};
export const estadoDelPaso = pasosDe(PASOS) satisfies EstadoDelPaso<Estado>;

const SUELO = 0.4;
const Z = { atras: -10.6, delante: -4.8, inicio: 1.8, vecinos: 7 } as const;
const CASILLA = 2.3;
const RADIO = 1.35;
/** Tres al fondo y tres delante. Así no se cruza ninguna arista. */
const donde = (v: number): V3 => [((v % 3) - 1) * 8.6, SUELO, v < 3 ? Z.atras : Z.delante];

/** Delante de la primera casilla de cada vértice hay un hueco, que es en el que caen las marcas. */
const HUECO = 1.2;
const huecosHasta = (k: number): number => new Set(INICIO.filter((empieza) => empieza <= k)).size;
const LARGO = ARISTAS.length * CASILLA + huecosHasta(ARISTAS.length) * HUECO;
/** El borde izquierdo de una casilla del segundo array. */
const bordeDe = (k: number): number => k * CASILLA + huecosHasta(k) * HUECO - LARGO / 2;
const enVecinos = (k: number): number => bordeDe(k) + CASILLA / 2;
const enInicio = (i: number): number => (i - VERTICES / 2) * 3.4;

/** Dónde cae la marca de una casilla. Si dos caen en el mismo hueco, una al lado de otra. */
function enElHueco(i: number): number {
  const empieza = INICIO[i] ?? 0;
  const juntas = INICIO.flatMap((otro, cual) => (otro === empieza ? [cual] : []));
  return bordeDe(empieza) - HUECO / 2 + (juntas.indexOf(i) - (juntas.length - 1) / 2) * 0.5;
}

function dibujo({ enciende }: Estado): readonly Solido[] {
  const vertices = Array.from({ length: VERTICES }, (_, v): Solido => {
    const pieza = `dibujo/v${String(v)}`;
    return {
      id: `vertice-${String(v)}`,
      pieza,
      forma: 'cilindro',
      en: donde(v),
      mide: [2 * RADIO, 0.7, 2 * RADIO],
      material: 'papel',
      luz: enciende === pieza ? 1 : 0,
      impresos: [letra(String(v), 1.7)],
      aparte: [0, 1.6, 0],
      turno: 0.4,
    };
  });
  const aristas = ARISTAS.flatMap(([de, a], k) => {
    const [x0, , z0] = donde(de);
    const [x1, , z1] = donde(a);
    const largo = Math.hypot(x1 - x0, z1 - z0);
    const [ux, uz] = [(x1 - x0) / largo, (z1 - z0) / largo];
    // Entre el 0 y el 3 hay una en cada sentido, y van cada una por su lado.
    const doble = ARISTAS.some(([otro, suyo]) => otro === a && suyo === de) ? 0.5 : 0;
    const punto = (x: number, z: number, corre: number): V3 => [
      x + ux * corre - uz * doble,
      SUELO + 0.45,
      z + uz * corre + ux * doble,
    ];
    const encendida =
      enciende === `vecinos/k${String(k)}` ||
      enciende === `dibujo/v${String(de)}` ||
      (enciende === 'dibujo/v2' && a === 2);
    return flecha(
      `arista-${String(k)}`,
      'dibujo',
      punto(x0, z0, RADIO + 0.05),
      punto(x1, z1, -RADIO - 0.25),
      { arco: 0.3, radio: 0.12 },
      { luz: encendida ? 1 : 0, aparte: [0, 0.8, 0], turno: 0.4 },
    );
  });
  return [
    bandeja('suelo-del-grafo', 'dibujo', vertices, { margen: 0.8, grosor: SUELO }),
    ...vertices,
    ...aristas,
  ];
}

const nombre = (pieza: string, texto: string, en: V3, ancho: number): Solido =>
  caja(`nombre-${pieza}`, pieza, en, [ancho, 0.25, 2], 'papel', {
    impresos: [letra(texto, 1.35, [0, 0], { letra: 'interfaz' })],
  });

/** Una casilla por vértice, y otra. El número de cada una va detrás, del lado del grafo. */
function inicio({ enciende }: Estado): readonly Solido[] {
  const casillas = INICIO.map((empieza, i) => {
    const pieza = `inicio/i${String(i)}`;
    return caja(`inicio-${String(i)}`, pieza, [enInicio(i), SUELO, Z.inicio], [2.4, 0.8, 2.3], 'cobre', {
      luz: enciende === pieza ? 1 : 0,
      impresos: [letra(String(empieza), 1.7)],
      aparte: [0, 1.4, 0],
      turno: 0.2,
    });
  });
  return [
    bandeja('suelo-de-inicio', 'inicio', casillas, { margen: 0.4, grosor: SUELO }),
    ...casillas,
    ...INICIO.map((_, i) =>
      caja(`cual-inicio-${String(i)}`, 'inicio', [enInicio(i), 0, Z.inicio - 3], [1.8, 0.2, 1.4], 'papel', {
        impresos: [letra(String(i), 1.1)],
        aparte: [0, 1.4, 0],
        turno: 0.2,
      }),
    ),
    nombre('inicio', 'inicio', [enInicio(0) - 4.6, 0, Z.inicio], 5),
  ];
}

function vecinos({ enciende }: Estado): readonly Solido[] {
  const casillas = ARISTAS.map(([, a], k) => {
    const pieza = `vecinos/k${String(k)}`;
    const suya = enciende === pieza;
    return caja(
      `vecino-${String(k)}`,
      pieza,
      [enVecinos(k), SUELO + (suya ? 0.7 : 0), Z.vecinos],
      [CASILLA - 0.15, 0.8, 2.3],
      'papel',
      {
        tono: k % 2 === 0 ? 0 : -0.12,
        luz: suya ? 1 : 0,
        impresos: [letra(String(a), 1.7)],
        aparte: [0, 1.4, 0],
        turno: 0,
      },
    );
  });
  return [
    caja('suelo-de-vecinos', 'vecinos', [0, 0, Z.vecinos], [LARGO + HUECO + 0.4, SUELO, 3.1], 'carton'),
    ...casillas,
    ...ARISTAS.map((_, k) =>
      caja(
        `cual-vecino-${String(k)}`,
        'vecinos',
        [enVecinos(k), 0, Z.vecinos + 2.35],
        [1.8, 0.2, 1.4],
        'papel',
        {
          impresos: [letra(String(k), 1.1)],
        },
      ),
    ),
    nombre('vecinos', 'vecinos', [0, 0, Z.vecinos + 4.3], 8),
  ];
}

/** El hilo de cada casilla y su marca, que va por él hasta el hueco. Sin preguntar, está guardada en la casilla. */
const marcas = ({ marcas: caidas, enciende }: Estado): readonly Solido[] =>
  INICIO.flatMap((_, i) => {
    const pieza = `inicio/i${String(i)}`;
    const caida = caidas.includes(i);
    const luz = enciende === pieza ? 1 : 0;
    const [x, alli] = [enInicio(i), enElHueco(i)];
    return [
      {
        id: `hilo-${String(i)}`,
        pieza,
        forma: 'hilo' as const,
        en: [x, SUELO + 0.2, Z.inicio + 1.15] as const,
        hasta: caida
          ? ([alli, SUELO + 0.5, Z.vecinos - 1.5] as const)
          : ([x, SUELO + 0.2, Z.inicio + 1.17] as const),
        radio: caida ? 0.12 : 0.01,
        arco: caida ? 0.4 : 0,
        material: 'cobre' as const,
        luz,
      },
      caja(
        `marca-${String(i)}`,
        pieza,
        caida ? [alli, SUELO, Z.vecinos] : [x, SUELO + 0.1, Z.inicio],
        caida ? [0.3, 1.7, 2.9] : [0.3, 0.5, 1.6],
        'cobre',
        { luz: caida ? luz : 0 },
      ),
    ];
  });

const solidosDe = (estado: Estado): readonly Solido[] => [
  ...dibujo(estado),
  ...inicio(estado),
  ...vecinos(estado),
  ...marcas(estado),
];

/** La misma en todos los pasos: si se calculara en cada uno, la lámina daría saltos. */
const POSE = conCamara(solidosDe(REPOSO), { grados: -8, altura: 48 }).pose;

export const montaje = (estado: Estado): Montaje => ({
  metros: 1e-2,
  pose: POSE,
  solidos: solidosDe(estado),
});

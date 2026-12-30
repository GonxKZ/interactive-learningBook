/**
 * Una regla de medir con todas las direcciones del proceso. De cada tramo sale una cinta hasta la memoria a la que lleva.
 * Delante están los cuatro punteros, cada uno con su aguja clavada en una raya y un renglón en blanco. Un cursor corre por la
 * regla, y lo que contesta CUDA de cada dirección se va escribiendo en ese renglón. La copia solo tiene que leerlos.
 */
import type { EstadoDelPaso } from '#dominio/montaje/contrato.ts';
import {
  caja,
  cartela,
  conCamara,
  enFila,
  flecha,
  medidaDe,
  pasosDe,
  tarjeta,
} from '#dominio/montaje/formas.ts';
import type { Montaje, Solido, V3 } from '#dominio/montaje/montaje.ts';

type Tramo = 'monton' | 'fijada' | 'gpu';
type Puntero = 'malloc' | 'registrado' | 'fijado' | 'cudamalloc';

interface SuPuntero {
  readonly id: Puntero;
  readonly pieza: string;
  readonly nombre: string;
  /** Lo que contesta CUDA si se le pregunta por él. */
  readonly dice: string;
  /** La raya en la que está clavado. */
  readonly raya: number;
  readonly tramo: Tramo;
}

const PUNTEROS: readonly SuPuntero[] = [
  {
    id: 'malloc',
    pieza: 'proceso/cpu/malloc',
    nombre: 'malloc',
    dice: 'no es de CUDA',
    raya: -13,
    tramo: 'monton',
  },
  {
    id: 'registrado',
    pieza: 'proceso/cpu/registrado',
    nombre: 'cudaHostRegister',
    dice: 'CPU, fijada',
    raya: -5,
    tramo: 'monton',
  },
  {
    id: 'fijado',
    pieza: 'proceso/cpu/fijado',
    nombre: 'cudaMallocHost',
    dice: 'CPU, fijada',
    raya: 3,
    tramo: 'fijada',
  },
  {
    id: 'cudamalloc',
    pieza: 'proceso/gpu/cudamalloc',
    nombre: 'cudaMalloc',
    dice: 'GPU',
    raya: 12,
    tramo: 'gpu',
  },
];

/** El cuerpo de las tarjetas, y el hueco entre una y la siguiente. */
const CUERPO = 0.86;
const HUECO = 0.5;
/** Miden desde el principio lo que van a necesitar cuando se escriba la respuesta. */
const anchoDe = ({ nombre, dice }: SuPuntero): number =>
  medidaDe({ renglones: [nombre, dice], cuerpo: CUERPO })[0];
const LARGO = PUNTEROS.reduce((suma, uno) => suma + anchoDe(uno) + HUECO, -HUECO);
/** El centro de cada una. */
const xDe = (cual: number): number =>
  PUNTEROS.slice(0, cual).reduce((suma, uno) => suma + anchoDe(uno) + HUECO, -LARGO / 2) +
  (PUNTEROS.slice(cual, cual + 1).map(anchoDe)[0] ?? 0) / 2;

export interface Estado {
  /** Los punteros por los que ya se ha preguntado, contando desde la izquierda. */
  readonly sabidos: number;
  /** Aquel por el que se pregunta ahora. */
  readonly mira: number | null;
  readonly copia: boolean;
}

export const REPOSO: Estado = { sabidos: 0, mira: null, copia: false };

export const estadoDelPaso = pasosDe<Estado>({
  'de-quien-es': [
    ...PUNTEROS.map((_, i) => ({ sabidos: i + 1, mira: i, copia: false })),
    { sabidos: PUNTEROS.length, mira: null, copia: true },
  ],
}) satisfies EstadoDelPaso<Estado>;

const ALTO = 0.7;
/** Por dónde pasan, a lo hondo, los tramos de la regla. Las rayas van delante de ellos. */
const TRAMO_Z = -0.75;
const RAYA_Z = 0.75;
const MEMORIA_Z = -6.6;
const TRAMOS = [
  { id: 'monton', pieza: 'proceso/cpu', de: -15.6, a: -1.4, material: 'cobre' },
  { id: 'fijada', pieza: 'proceso/cpu', de: -0.4, a: 5.4, material: 'cobre' },
  { id: 'gpu', pieza: 'proceso/gpu', de: 7.6, a: 15.6, material: 'silicio' },
] as const;

function regla({ mira }: Estado): readonly Solido[] {
  const suyo = mira === null ? undefined : PUNTEROS[mira]?.tramo;
  return [
    caja('regla', 'proceso', [0, 0, 0], [32.6, ALTO, 3.2], 'aluminio'),
    // Una raya cada unidad, y cada cinco, una larga.
    {
      ...caja('rayas', 'proceso', [-15, ALTO, 1.2], [0.07, 0.03, 0.6], 'plastico'),
      copias: { cuantas: [31, 1, 1], paso: [1, 1, 1] },
    },
    {
      ...caja('rayas-largas', 'proceso', [-15, ALTO, 1], [0.13, 0.035, 1], 'plastico'),
      copias: { cuantas: [7, 1, 1], paso: [5, 1, 1] },
    },
    ...TRAMOS.flatMap(({ id, pieza, de, a, material }): readonly Solido[] => {
      const luz = id === suyo ? 0.6 : 0;
      const x = (de + a) / 2;
      return [
        caja(`tramo/${id}`, pieza, [x, ALTO, TRAMO_Z], [a - de, 0.16, 1.4], material, { luz }),
        // La cinta sube de la mesa a la regla por detrás y se mete debajo de la memoria.
        caja(`cinta/${id}`, pieza, [x, 0.04, -3.3], [a - de - 1.2, 0.14, 3.6], 'papel', {
          luz,
          tono: pieza === 'proceso/gpu' ? -0.35 : 0,
        }),
      ];
    }),
  ];
}

/** Las dos memorias, detrás, con lo que se va a copiar y el sitio donde va a caer. */
function memorias({ copia }: Estado): readonly Solido[] {
  const chips = (id: string, pieza: string, x: number, cuantos: number, paso: number): Solido => ({
    ...caja(
      id,
      pieza,
      [x - ((cuantos - 1) * paso) / 2, 0.35, MEMORIA_Z],
      [paso - 0.45, 0.45, 2.6],
      'plastico',
    ),
    copias: { cuantas: [cuantos, 1, 1], paso: [paso, 1, 1] },
  });
  const datos = (id: string, pieza: string, x: number, luz: number): readonly Solido[] =>
    enFila(4, 1.15, [x, 0.8, MEMORIA_Z]).map((en, i) =>
      caja(`${id}/${String(i)}`, pieza, en, [0.95, 0.45, 1.7], 'papel', {
        luz,
        aparte: [0, 1, 0],
        turno: 0.3,
      }),
    );
  return [
    caja('placa-ram', 'proceso/cpu', [-5, 0, MEMORIA_Z], [22, 0.35, 3.8], 'laca', { tono: 0.15 }),
    chips('chips-ram', 'proceso/cpu', -5, 8, 2.65),
    caja('placa-gpu', 'proceso/gpu', [11.6, 0, MEMORIA_Z], [8.8, 0.35, 3.8], 'laca', { tono: -0.4 }),
    chips('chips-gpu', 'proceso/gpu', 11.6, 3, 2.75),
    ...datos('origen', 'proceso/cpu/malloc', -12.6, 1),
    ...datos('destino', 'proceso/gpu/cudamalloc', 11.6, copia ? 1 : 0),
  ];
}

/** La tarjeta de un puntero y su aguja, que va del borde de arriba a la raya. */
function puntero(cual: number, { sabidos, mira }: Estado): readonly Solido[] {
  const uno = PUNTEROS[cual];
  if (uno === undefined) return [];
  const { id, pieza, nombre, dice, raya } = uno;
  const x = xDe(cual);
  const ahora = mira === cual;
  const fijada = id === 'registrado' || id === 'fijado';
  return [
    ...cartela(
      `tarjeta/${id}`,
      pieza,
      [x, 0, 4.3],
      { renglones: [nombre, cual < sabidos ? dice : ''], cuerpo: CUERPO, ancho: anchoDe(uno) },
      { luz: ahora ? 0.85 : 0, aparte: [0, 0, 1.2], turno: 0.6 },
    ),
    {
      id: `clavo/${id}`,
      pieza,
      forma: 'cilindro',
      en: [raya, ALTO, RAYA_Z],
      mide: [0.55, 0.9, 0.55],
      material: fijada ? 'oro' : 'estaño',
    },
    ...flecha(
      `aguja/${id}`,
      pieza,
      [x, 1.15, 3.5],
      [raya, ALTO + 0.9, RAYA_Z],
      { arco: 0.45, radio: 0.1, material: fijada ? 'oro' : 'estaño' },
      { luz: ahora ? 1 : 0 },
    ),
  ];
}

/** El cursor, como el de una regla de cálculo: un marco sin cristal, que rodea la dirección por la que se pregunta. */
function cursor({ mira, copia }: Estado): readonly Solido[] {
  const x = PUNTEROS[mira ?? (copia ? PUNTEROS.length - 1 : 0)]?.raya ?? 0;
  const lado = (id: string, en: V3, mide: V3): Solido =>
    caja(`cursor/${id}`, 'proceso', en, mide, 'oxido', { luz: mira === null ? 0 : 0.7 });
  return [
    lado('izquierda', [x - 1, 0, 0], [0.3, ALTO + 0.45, 3.9]),
    lado('derecha', [x + 1, 0, 0], [0.3, ALTO + 0.45, 3.9]),
    lado('detras', [x, 0, -1.8], [1.7, ALTO + 0.45, 0.3]),
    lado('delante', [x, 0, 1.8], [1.7, ALTO + 0.45, 0.3]),
  ];
}

/** La copia lleva un hilo a cada una de sus dos tarjetas. Con lo que dicen, sabe de qué memoria a qué memoria va. */
function copiar({ copia }: Estado): readonly Solido[] {
  const Z = 8;
  // Se atan a la esquina de fuera de cada tarjeta, por debajo de la letra.
  const hilo = (id: string, lado: -1 | 1, cual: number): readonly Solido[] => {
    const esquina = xDe(cual) + lado * (PUNTEROS.slice(cual, cual + 1).map(anchoDe)[0] ?? 0) * 0.42;
    return flecha(
      id,
      'copia',
      [lado * 9.8, 0.5, Z - 0.5],
      [esquina, 0.2, 5.5],
      { arco: 0.6, radio: 0.11 },
      {
        luz: copia ? 1 : 0,
      },
    );
  };
  return [
    tarjeta(
      'copia',
      'copia',
      [0, 0, Z],
      {
        renglones: [copia ? 'cudaMemcpy: de la CPU a la GPU' : 'cudaMemcpy(destino, origen)'],
        cuerpo: 1.15,
        ancho: 23,
        grosor: 0.5,
        material: 'carton',
      },
      { luz: copia ? 0.6 : 0 },
    ),
    ...hilo('hilo-origen', -1, 0),
    ...hilo('hilo-destino', 1, 3),
  ];
}

export const montaje = (estado: Estado): Montaje =>
  conCamara(
    [
      ...regla(estado),
      ...memorias(estado),
      ...PUNTEROS.flatMap((_, i) => puntero(i, estado)),
      ...cursor(estado),
      ...copiar(estado),
    ],
    { grados: -10, altura: 44 },
  );

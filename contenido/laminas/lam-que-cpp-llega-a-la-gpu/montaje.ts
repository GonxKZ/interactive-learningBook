/**
 * Tres atriles que bajan hacia el chip, con una ficha por cada parte de C++. En el de arriba está lo que `nvcc` no deja
 * pasar. En el de en medio, lo que baja con condiciones: a cada ficha la sujetan dos clavijas doradas, y al hundirse le dejan
 * el paso. Abajo, ya en el chip, lo que se ha resuelto al compilar.
 */
import type { EstadoDelPaso } from '#dominio/montaje/contrato.ts';
import { caja, conCamara, flecha, letra, medidaDe, pasosDe } from '#dominio/montaje/formas.ts';
import type { Montaje, Solido, V3 } from '#dominio/montaje/montaje.ts';

type Repisa = 'igual' | 'condiciones' | 'no-esta';

export interface Estado {
  /** La repisa de la que se habla. */
  readonly mira: Repisa | 'de-la-cpu' | null;
}

export const REPOSO: Estado = { mira: null };

export const estadoDelPaso = pasosDe<Estado>({
  'antes-de-usar-algo': (['igual', 'condiciones', 'no-esta', 'de-la-cpu'] as const).map((mira) => ({ mira })),
}) satisfies EstadoDelPaso<Estado>;

interface Cosa {
  readonly id: string;
  readonly dice: string;
}

const COSAS: Readonly<Record<Repisa, readonly Cosa[]>> = {
  'no-esta': [
    { id: 'excepciones', dice: 'throw' },
    { id: 'rtti', dice: 'typeid' },
    { id: 'corutinas', dice: 'co_await' },
    { id: 'por-hilo', dice: 'thread_local' },
  ],
  condiciones: [
    { id: 'lambdas', dice: '[=] {}' },
    { id: 'virtuales', dice: 'virtual' },
    { id: 'memoria', dice: 'new' },
    { id: 'recursion', dice: 'f → f' },
    { id: 'de-la-cpu', dice: 'std::' },
  ],
  igual: [
    { id: 'plantillas', dice: 'template' },
    { id: 'constexpr', dice: 'constexpr' },
  ],
};

/** El sitio de cada atril: lo alto de su tabla, el centro a lo hondo y el hueco entre una ficha y la siguiente. */
const SITIO: Readonly<Record<Repisa, { readonly y: number; readonly z: number; readonly hueco: number }>> = {
  'no-esta': { y: 3.6, z: -4.6, hueco: 0.5 },
  condiciones: { y: 1.7, z: -0.2, hueco: 0.7 },
  igual: { y: 0.6, z: 4.8, hueco: 1.4 },
};
/** Lo que miden de ancho los atriles, que llevan debajo la fila entera, y la placa del chip. */
const ANCHO = { atril: 32.4, placa: 30 } as const;
const FONDO = 2.6;
const CUERPO = 1.25;
/** Una ficha: su grueso, lo que mide de alto y lo que se recuesta, en grados. */
const FICHA = { grueso: 0.42, alto: 2, recostada: 42 } as const;
const [SENO, COSENO] = [
  Math.sin((FICHA.recostada * Math.PI) / 180),
  Math.cos((FICHA.recostada * Math.PI) / 180),
];

const anchoDe = ({ dice }: Cosa): number => Math.max(4, medidaDe({ renglones: [dice], cuerpo: CUERPO })[0]);

/** Unos detrás de otros y centrados, que unos nombres son largos y otros cortos. En el chip dejan sitio para lo que baje. */
function enSuSitio(repisa: Repisa): readonly V3[] {
  const { y, z, hueco } = SITIO[repisa];
  const corridos = repisa === 'igual' ? -1.5 : 0;
  const anchos = COSAS[repisa].map(anchoDe);
  const hasta = (cuantos: number): number =>
    anchos.slice(0, cuantos).reduce((suma, ancho) => suma + ancho + hueco, 0);
  const izquierda = corridos - (hasta(anchos.length) - hueco) / 2;
  return anchos.map((ancho, i): V3 => [izquierda + hasta(i) + ancho / 2, y, z]);
}

/** Un atril: la tabla, el respaldo en el que se recuestan las fichas, el listón que no las deja resbalar y los pies. */
function atril(repisa: Exclude<Repisa, 'igual'>, { mira }: Estado): readonly Solido[] {
  const { y, z } = SITIO[repisa];
  const tono = repisa === 'no-esta' ? -0.35 : 0.1;
  const luz = mira === repisa ? 0.35 : 0;
  const parte = (id: string, en: V3, mide: V3, giro?: V3): Solido =>
    caja(`atril/${repisa}/${id}`, repisa, en, mide, 'carton', {
      tono,
      luz,
      ...(giro !== undefined && { giro }),
    });
  return [
    parte('tabla', [0, y - 0.3, z], [ANCHO.atril, 0.3, FONDO]),
    parte('respaldo', [0, y + SENO - 0.4, z - 0.25], [ANCHO.atril, 0.2, 2.2], [FICHA.recostada, 0, 0]),
    // El de arriba lleva un listón entero, y de ahí no pasa nada.
    ...(repisa === 'no-esta' ? [parte('liston', [0, y, z + 1.1], [ANCHO.atril, 0.32, 0.3])] : []),
    ...([-1, 1] as const).map((lado) =>
      caja(
        `atril/${repisa}/pie/${String(lado)}`,
        repisa,
        [lado * (ANCHO.atril / 2 - 0.5), -0.3, z],
        [0.5, y, FONDO - 0.4],
        'aluminio',
      ),
    ),
  ];
}

const MATERIAL = { 'no-esta': 'oxido', condiciones: 'papel', igual: 'papel' } as const;

/** Una ficha con su nombre, recostada en el atril o tumbada en el chip. */
function ficha(repisa: Repisa, cosa: Cosa, [x, y, z]: V3, { mira }: Estado): readonly Solido[] {
  const { id, dice } = cosa;
  const pieza = `${repisa}/${id}`;
  const ancho = anchoDe(cosa);
  const suya = mira === repisa;
  const deLaCpu = id === 'de-la-cpu';
  // Con la opción puesta, `std::` baja al chip. Compila, y llega partida.
  const rota = deLaCpu && mira === 'de-la-cpu';
  const luz = suya ? 0.85 : rota ? 0.9 : 0;
  const recostada = repisa !== 'igual' && !rota;
  const mas = { luz, aparte: [0, 1, 0.6] as V3, turno: 0.3 };
  const material = MATERIAL[repisa];
  const trozo = (cual: string, texto: string, corrido: number, largo: number, torcido: number): Solido =>
    caja(
      `${cual}/${id}`,
      pieza,
      recostada
        ? [x + corrido, y + SENO * (FICHA.alto / 2), z + 0.1]
        : rota
          ? [10.9 + corrido * 1.2, SITIO.igual.y, SITIO.igual.z + corrido * 0.25]
          : [x + corrido, y, z],
      [largo, FICHA.grueso, FICHA.alto],
      material,
      {
        ...mas,
        ...(recostada && { giro: [FICHA.recostada, 0, 0] as V3 }),
        ...(rota && { giro: [0, torcido, 0] as V3 }),
        impresos: [
          letra(texto, CUERPO, [0, recostada ? -0.26 : 0], {
            tinta: repisa === 'no-esta' ? 'claro' : 'tinta',
          }),
        ],
      },
    );
  return [
    ...(deLaCpu
      ? [
          trozo('ficha', 'std', -ancho * 0.2, ancho * 0.6, 13),
          trozo('trozo', '::', ancho * 0.3, ancho * 0.4, -16),
        ]
      : [trozo('ficha', dice, 0, ancho, 0)]),
    ...(repisa === 'condiciones'
      ? ([-1, 1] as const).map((lado): Solido => ({
          id: `condicion/${id}/${String(lado)}`,
          pieza,
          forma: 'cilindro',
          en: [x + lado * (ancho / 2 - 0.35), y, z + COSENO + 0.35],
          mide: [0.45, suya || rota ? 0.1 : 0.75, 0.45],
          material: 'oro',
          luz: suya ? 0.8 : 0,
        }))
      : []),
  ];
}

/** El chip al que se quiere llegar, con dos zócalos para lo que ya viene resuelto. */
function chip({ mira }: Estado): readonly Solido[] {
  const { y, z } = SITIO.igual;
  const luz = mira === 'igual' ? 0.4 : 0;
  return [
    caja('placa', 'igual', [0, -0.3, z], [ANCHO.placa, 0.3, 4.4], 'laca', { tono: -0.2 }),
    caja('chip', 'igual', [0, 0, z], [ANCHO.placa - 1.6, y, 3.2], 'silicio', { luz }),
    {
      ...caja('patas', 'igual', [-13.2, 0, z + 1.8], [0.5, 0.25, 0.6], 'estaño'),
      copias: { cuantas: [23, 1, 1], paso: [1.2, 1, 1] },
    },
    caja('letrero-de-la-gpu', 'igual', [-13, y, z], [3.9, 0.2, 2.1], 'aluminio', {
      impresos: [letra('GPU', 1.45)],
    }),
  ];
}

/** Por dónde baja cada cosa: de la repisa de en medio al chip, si se le da lo que pide. De la de arriba no baja nada. */
const bajadas = ({ mira }: Estado): readonly Solido[] =>
  enSuSitio('condiciones').flatMap(([x, y, z], i) =>
    flecha(
      `baja/${String(i)}`,
      'condiciones',
      [x, y - 0.15, z + FONDO / 2],
      [x * 0.9, SITIO.igual.y, SITIO.igual.z - 1.3],
      { arco: 0.5, radio: 0.09 },
      { luz: mira === 'condiciones' || (mira === 'de-la-cpu' && i === 4) ? 1 : 0 },
    ),
  );

export const montaje = (estado: Estado): Montaje =>
  conCamara(
    [
      ...atril('no-esta', estado),
      ...atril('condiciones', estado),
      ...chip(estado),
      ...(['no-esta', 'condiciones', 'igual'] as const).flatMap((repisa) =>
        enSuSitio(repisa).flatMap((en, i) => {
          const cosa = COSAS[repisa][i];
          return cosa === undefined ? [] : ficha(repisa, cosa, en, estado);
        }),
      ),
      ...bajadas(estado),
    ],
    { grados: -10, altura: 42 },
  );

/**
 * Los tres terrenos como tres bancales de cartón, uno más abajo que otro. En cada uno hay carteles con preguntas, y
 * cada cartel lleva dos solapas, «sí» y «no». Una solapa levantada quiere decir que hay un programa que confirma esa
 * respuesta siempre que sea la buena. Con las dos levantadas, la pregunta es decidible.
 *
 * Las flechas van de cada pregunta a la que se saca de ella cambiando el programa. Quien contestara la segunda
 * contestaría la primera. Al elegir una respuesta se encienden las solapas que la confirman.
 *
 * Ejes del motor: x a la derecha, y hacia arriba, z hacia quien mira. Una unidad es un centímetro de papel.
 */
import type { Montaje, Solido, V3 } from '#dominio/montaje/montaje.ts';
import lamina from './lamina.ts';

export type Respuesta = 'si' | 'no';

export interface Estado {
  /** La respuesta que se quiere ver confirmada, o `null` si no se ha elegido. Con las dos, las que se contestan siempre. */
  readonly respuesta: Respuesta | 'las-dos' | null;
}

export const REPOSO: Estado = { respuesta: null };

const TERRENOS = ['decidible', 'semidecidible', 'ni-eso'] as const;
type Terreno = (typeof TERRENOS)[number];

interface Pregunta {
  readonly id: string;
  readonly terreno: Terreno;
  readonly renglones: readonly string[];
  /** Las respuestas que confirma siempre algún programa. */
  readonly seConfirma: readonly Respuesta[];
}

/**
 * Las dos preguntas del último bancal son las contrarias de dos del segundo, así que su «no» es el «sí» de aquellas
 * y se puede confirmar. Hay preguntas en las que no se confirma ninguna de las dos respuestas, y aquí no salen.
 */
export const PREGUNTAS: readonly Pregunta[] = [
  {
    id: 'decidible/goto',
    terreno: 'decidible',
    renglones: ['¿Contiene', 'algún goto?'],
    seConfirma: ['si', 'no'],
  },
  {
    id: 'decidible/mil-pasos',
    terreno: 'decidible',
    renglones: ['¿Se para antes', 'de mil pasos?'],
    seConfirma: ['si', 'no'],
  },
  {
    id: 'decidible/un-kib',
    terreno: 'decidible',
    renglones: ['¿Se para, si solo', 'usa 1 KiB?'],
    seConfirma: ['si', 'no'],
  },
  { id: 'parada', terreno: 'semidecidible', renglones: ['¿Se para?'], seConfirma: ['si'] },
  {
    id: 'semidecidible/escribe',
    terreno: 'semidecidible',
    renglones: ['¿Escribirá algo', 'en la pantalla?'],
    seConfirma: ['si'],
  },
  {
    id: 'semidecidible/sin-valor',
    terreno: 'semidecidible',
    renglones: ['¿Usará una', 'variable sin valor?'],
    seConfirma: ['si'],
  },
  {
    id: 'ni-eso/no-se-para',
    terreno: 'ni-eso',
    renglones: ['¿Seguirá en marcha', 'para siempre?'],
    seConfirma: ['no'],
  },
  {
    id: 'ni-eso/nunca-sin-valor',
    terreno: 'ni-eso',
    renglones: ['¿Está libre de', 'variables sin valor?'],
    seConfirma: ['no'],
  },
];

const BANCAL: Readonly<
  Record<Terreno, { readonly alto: number; readonly z: number; readonly titulo: string }>
> = {
  decidible: { alto: 9, z: -9.5, titulo: 'Decidible' },
  semidecidible: { alto: 4.8, z: 0, titulo: 'Semidecidible' },
  'ni-eso': { alto: 0.6, z: 9.5, titulo: 'Ni siquiera semidecidible' },
};
const FONDO = 9.5;
const ANCHO = 36;
/** Cada pregunta debajo de aquella de la que sale. */
const X: Readonly<Record<string, number>> = {
  'decidible/un-kib': -11.5,
  'decidible/mil-pasos': 0,
  'decidible/goto': 11.5,
  parada: -11.5,
  'semidecidible/escribe': 0,
  'semidecidible/sin-valor': 11.5,
  'ni-eso/no-se-para': -11.5,
  'ni-eso/nunca-sin-valor': 11.5,
};
const CARTEL = { ancho: 9.4, alto: 3.4, pata: 0.3 };
const SOLAPA = { ancho: 2.1, alto: 1.3 };

type Puntos = readonly (readonly [x: number, z: number])[];

const rectangulo = (x: number, z: number, ancho: number, alto: number): Puntos => [
  [x - ancho / 2, z - alto / 2],
  [x + ancho / 2, z - alto / 2],
  [x + ancho / 2, z + alto / 2],
  [x - ancho / 2, z + alto / 2],
];

/** Lo que se separa un bancal de los otros dos, y lo que suben de él sus carteles y los hilos que salen de ellos. */
const seAparta = (nivel: number, sube = 0): V3 => [0, (1 - nivel) * 2.2 + sube, (nivel - 1) * 2];
const SUBE_EL_CARTEL = 1.8;

/** Un bancal de cinco capas de cartón, con el borde de delante cortado a mano, y su nombre en el suelo. */
function bancal(terreno: Terreno, nivel: number): readonly Solido[] {
  const { alto, z, titulo } = BANCAL[terreno];
  const capas = terreno === 'ni-eso' ? 1 : 5;
  const grueso = alto / capas;
  const borde = (x: number, capa: number): number =>
    0.22 * Math.sin(x * 0.9 + capa * 1.7) + (capas - 1 - capa) * 0.16;
  return Array.from({ length: capas }, (_, capa): Solido => {
    const arriba = capa === capas - 1;
    return {
      id: `${terreno}-capa-${capa}`,
      pieza: terreno,
      forma: 'hoja',
      en: [0, capa * grueso, z],
      hoja: {
        contorno: [
          [-ANCHO / 2, -FONDO / 2],
          [ANCHO / 2, -FONDO / 2],
          ...Array.from({ length: 25 }, (__, i) => {
            const x = ANCHO / 2 - (i / 24) * ANCHO;
            return [x, FONDO / 2 + borde(x, capa)] as const;
          }),
        ],
        impresos: arriba ? [{ texto: titulo, en: [0, 1.4], cuerpo: 1.15 }] : [],
      },
      grosor: grueso * 0.97,
      material: 'carton',
      tono: (arriba ? 0.3 : -0.25 + capa * 0.1) - nivel * 0.18,
      aparte: seAparta(nivel),
      turno: 0,
    };
  });
}

/** El cartel de una pregunta, de pie en su bancal, con sus dos solapas debajo del texto. */
function cartel({ id, terreno, renglones, seConfirma }: Pregunta, { respuesta }: Estado): readonly Solido[] {
  const { alto, z } = BANCAL[terreno];
  const [x, nivel] = [X[id] ?? 0, TERRENOS.indexOf(terreno)];
  const suelo: V3 = [x, alto + CARTEL.pata, z - 1.4];
  const total = CARTEL.alto + SOLAPA.alto + 0.4;
  const aparte = seAparta(nivel, SUBE_EL_CARTEL);
  return [
    {
      id,
      pieza: id,
      forma: 'hoja',
      en: suelo,
      giro: [84, 0, 0],
      hoja: {
        contorno: rectangulo(0, -total / 2, CARTEL.ancho, total),
        huecos: [-1, 1].map((lado) =>
          rectangulo(lado * 2.2, -0.35 - SOLAPA.alto / 2, SOLAPA.ancho - 0.3, SOLAPA.alto - 0.3),
        ),
        impresos: renglones.map((texto, i) => ({
          texto,
          en: [0, -total + CARTEL.alto / 2 + (i - (renglones.length - 1) / 2) * 1.15 + 0.1] as const,
          cuerpo: 0.72,
        })),
      },
      grosor: 0.12,
      material: 'papel',
      tono: 0.55,
      aparte,
      turno: 0.5,
    },
    ...([-1, 1] as const).map((lado): Solido => {
      const cual: Respuesta = lado === -1 ? 'si' : 'no';
      const abierta = seConfirma.includes(cual);
      return {
        id: `${id}-${cual}`,
        pieza: id,
        forma: 'hoja',
        en: [x + lado * 2.2, suelo[1] + 0.35 + SOLAPA.alto, suelo[2] + 0.12],
        giro: [abierta ? 28 : 84, 0, 0],
        hoja: {
          contorno: rectangulo(0, SOLAPA.alto / 2, SOLAPA.ancho, SOLAPA.alto),
          impresos: [{ texto: cual === 'si' ? 'sí' : 'no', en: [0, SOLAPA.alto / 2], cuerpo: 0.85 }],
        },
        material: 'papel',
        tono: abierta ? 0.35 : -0.35,
        luz: (respuesta === 'las-dos' ? seConfirma.length === 2 : abierta && respuesta === cual) ? 1 : 0,
        aparte: [aparte[0], aparte[1], aparte[2] + 1.6],
        turno: 0.5,
      };
    }),
  ];
}

/** El borde de arriba de un cartel, que está un poco echado hacia atrás. */
const bordeDe = (id: string): V3 | null => {
  const pregunta = PREGUNTAS.find((una) => una.id === id);
  if (pregunta === undefined) return null;
  const { alto, z } = BANCAL[pregunta.terreno];
  const total = CARTEL.alto + SOLAPA.alto + 0.4;
  return [X[id] ?? 0, alto + CARTEL.pata + total, z - 1.4 - total * Math.cos((84 * Math.PI) / 180)];
};

const bancalDe = (id: string): number =>
  TERRENOS.findIndex((terreno) => PREGUNTAS.some((una) => una.id === id && una.terreno === terreno));

/** Una flecha por cada pregunta que se convierte en otra. Las da la lámina, y todas se quedan en su bancal. */
const FLECHAS: readonly Solido[] = lamina.relaciones
  .filter(({ tipo }) => tipo === 'transforma')
  .flatMap(({ desde, hacia }, i): readonly Solido[] => {
    const [en, hasta] = [bordeDe(desde), bordeDe(hacia)];
    if (en === null || hasta === null) return [];
    const arco = 0.8 + i * 0.3;
    const comun = {
      material: 'papel',
      tono: -0.6,
      aparte: seAparta(bancalDe(desde), SUBE_EL_CARTEL),
      turno: 0.5,
    } as const;
    return [
      { ...comun, id: `cambio-${i}`, forma: 'hilo', en, hasta, arco, radio: 0.08 },
      {
        ...comun,
        id: `punta-${i}`,
        forma: 'hoja',
        en: hasta,
        // Sigue la dirección con la que llega el hilo.
        giro: [90, 0, (Math.atan2(hasta[1] - en[1] - 4 * arco, hasta[0] - en[0]) * 180) / Math.PI],
        hoja: {
          contorno: [
            [0.2, 0],
            [-1.3, 0.6],
            [-0.9, 0],
            [-1.3, -0.6],
          ],
        },
        grosor: 0.1,
      },
    ];
  });

const BANCALES = TERRENOS.flatMap(bancal);

export const montaje = (estado: Estado): Montaje => ({
  metros: 0.01,
  pose: { mira: [1, 5, 1.5], distancia: 90, grados: -12, altura: 33 },
  solidos: [...BANCALES, ...PREGUNTAS.flatMap((una) => cartel(una, estado)), ...FLECHAS],
});

const RESPUESTAS: Readonly<Record<string, readonly Estado['respuesta'][]>> = {
  'de-arriba-abajo': ['las-dos', 'si', 'no'],
  'del-compilador': ['si', 'no'],
};

/** En qué estado está el dibujo en cada paso de los recorridos: levantada, la respuesta que acaba llegando. */
export function estadoDelPaso(recorrido: string, paso: number): Estado {
  const respuesta = RESPUESTAS[recorrido]?.[paso];
  if (respuesta === undefined)
    throw new RangeError(`El montaje no conoce el paso ${String(paso + 1)} de «${recorrido}»`);
  return { respuesta };
}

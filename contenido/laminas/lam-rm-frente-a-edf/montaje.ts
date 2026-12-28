/**
 * Dos vías de 35 milisegundos, una por regla, con un bloque por cada milisegundo de trabajo. Los bloques se levantan según
 * corre el tiempo. En medio, las dos tiras de llegadas, que valen para las dos vías. Detrás de los bloques, en bajo, el
 * trabajo que ya ha llegado y está esperando.
 */
import type { EstadoDelPaso } from '#dominio/montaje/contrato.ts';
import { caja, cartela, conCamara, letra, pasosDe } from '#dominio/montaje/formas.ts';
import type { Montaje, Solido } from '#dominio/montaje/montaje.ts';

/** Quién corre en cada milisegundo, copiado de la salida del programa del capítulo. */
const CORRE = {
  rm: 'AABBBAABBBAAB.BAABBBAABBBAABBBAABB.',
  edf: 'AABBBBAABBBBAABAABBBAABBBBAABBAABB.',
} as const;
type Regla = keyof typeof CORRE;
/** Cada cuánto llega un trabajo de cada tarea y lo que pide, en milisegundos. */
const TAREAS = { A: { cada: 5, pide: 2 }, B: { cada: 7, pide: 4 } } as const;
type Tarea = keyof typeof TAREAS;
const TODO = 35;

export interface Estado {
  /** Los milisegundos que han pasado en cada vía. */
  readonly rm: number;
  readonly edf: number;
  readonly enciende: string | null;
}
export const REPOSO: Estado = { rm: TODO, edf: TODO, enciende: null };

export const estadoDelPaso = pasosDe<Estado>({
  'perder-el-7': [
    { rm: 2, edf: 2, enciende: 'rm-a' },
    { rm: 5, edf: 5, enciende: 'rm-b1' },
    { rm: 5, edf: 5, enciende: 'instante-5' },
    { rm: 6, edf: 5, enciende: 'regla-rm' },
    { rm: 7, edf: 5, enciende: 'rm-fallo' },
  ],
  'salvar-el-7': [
    { rm: 7, edf: 5, enciende: 'instante-5' },
    { rm: 7, edf: 5.5, enciende: 'regla-edf' },
    { rm: 7, edf: 6, enciende: 'edf-b1' },
    { rm: 7, edf: 8, enciende: 'edf-a' },
    { rm: 7, edf: 12, enciende: 'edf-b2' },
  ],
}) satisfies EstadoDelPaso<Estado>;

const MS = 0.86;
/** Las tiras se alargan por la izquierda, y ahí va la tarjeta de su tarea. */
const NOMBRE = 6.6;
const xDe = (ms: number): number => (ms - TODO / 2) * MS + NOMBRE / 2;
const VIA: Readonly<Record<Regla, number>> = { rm: -2.75, edf: 2.75 };
/** En cada vía, los bloques van delante: detrás no tapan nada, porque lo que espera está casi a ras. */
const [DELANTE, DETRAS] = [0.55, -0.85];
const SUELO = 0.35;
const MATERIAL = { A: 'cobre', B: 'laca' } as const;

const luzDe = ({ enciende }: Estado, pieza: string, cuanta = 0.65): number =>
  enciende === pieza ? cuanta : 0;

/** La pieza a la que pertenece lo que hace una tarea en un milisegundo. */
const piezaDe = (regla: Regla, tarea: Tarea, ms: number): string =>
  tarea === 'A' ? `${regla}-a` : `${regla}-b${String(Math.floor(ms / TAREAS.B.cada) + 1)}`;

/** Si a esa hora la tarea tiene trabajo por hacer. Al empezar otro, lo que quedara del anterior se ha tirado. */
function leQueda(regla: Regla, tarea: Tarea, ms: number): boolean {
  const { cada, pide } = TAREAS[tarea];
  const llega = Math.floor(ms / cada) * cada;
  return Array.from(CORRE[regla].slice(llega, ms)).filter((quien) => quien === tarea).length < pide;
}

const milisegundos = Array.from({ length: TODO }, (_, ms) => ms);

function via(estado: Estado, regla: Regla): readonly Solido[] {
  const z = VIA[regla];
  const pasados = estado[regla];
  const cronograma = `cronograma-${regla}`;
  return [
    caja(`${regla}/via`, cronograma, [xDe(TODO / 2), 0, z], [TODO * MS + 0.5, SUELO, 2.9], 'carton', {
      luz: luzDe(estado, cronograma, 0.2),
    }),
    ...milisegundos.flatMap((ms): readonly Solido[] => {
      const corre = CORRE[regla][ms];
      const ya = ms < pasados;
      const quien = corre === 'A' || corre === 'B' ? corre : null;
      return [
        ...(quien === null
          ? []
          : [
              caja(
                `${regla}/${String(ms)}`,
                piezaDe(regla, quien, ms),
                [xDe(ms + 0.5), SUELO, z + DELANTE],
                [MS - 0.07, ya ? (quien === 'A' ? 1.1 : 0.8) : 0.06, 1.3],
                MATERIAL[quien],
                {
                  ...(ya && { impresos: [letra(quien, 0.62, [0, 0], { tinta: 'claro' })] }),
                  tono: ya ? 0 : 0.35,
                  luz: ya ? luzDe(estado, piezaDe(regla, quien, ms)) : 0,
                  turno: 0.1 + ms * 0.02,
                },
              ),
            ]),
        // Lo que espera, si ya ha llegado y corre la otra.
        ...(['A', 'B'] as const)
          .filter((tarea) => ya && tarea !== quien && leQueda(regla, tarea, ms))
          .map((tarea) =>
            caja(
              `${regla}/espera/${tarea}/${String(ms)}`,
              piezaDe(regla, tarea, ms),
              [xDe(ms + 0.5), SUELO, z + DETRAS],
              [MS - 0.07, 0.16, 0.75],
              MATERIAL[tarea],
              { tono: -0.3, turno: 0.1 + ms * 0.02 },
            ),
          ),
      ];
    }),
  ];
}

/** El milisegundo que B no llega a hacer: espera desde que A lo interrumpe y se cae de la vía en su plazo. */
function fallo(estado: Estado): readonly Solido[] {
  const cae = estado.rm >= 7;
  const interrumpido = estado.rm > 5;
  const z = VIA.rm;
  return [
    caja('fallo/liston', 'rm-fallo', [xDe(7), SUELO, z], [0.12, cae ? 1.5 : 0.1, 2.9], 'oxido', {
      luz: luzDe(estado, 'rm-fallo'),
    }),
    ...(interrumpido
      ? [
          caja(
            'fallo/resto',
            'rm-fallo',
            cae ? [xDe(7.6), 0, z - 2.3] : [xDe(6), SUELO + 0.16, z + DETRAS],
            [MS - 0.07, 0.8, 0.9],
            'laca',
            {
              impresos: [letra('B', 0.62, [0, 0], { tinta: 'claro' })],
              tono: -0.35,
              giro: cae ? [0, 32, 0] : [0, 0, 0],
              luz: luzDe(estado, 'rm-fallo', 0.8),
            },
          ),
        ]
      : []),
  ];
}

/** Cuándo llega cada trabajo, que es también cuándo vence el anterior. Delante, lo que pide su tarea. */
const llegadas = (estado: Estado): readonly Solido[] =>
  (['A', 'B'] as const).flatMap((tarea) => {
    const { cada, pide } = TAREAS[tarea];
    const pieza = tarea === 'A' ? 'tarea-a' : 'tarea-b';
    const [ancho, centro] = [TODO * MS + NOMBRE + 0.8, xDe(TODO / 2) - NOMBRE / 2];
    const z = tarea === 'A' ? -0.6 : 0.6;
    return [
      caja(`llega/${tarea}`, null, [centro, 0, z], [ancho, 0.3, 1.1], MATERIAL[tarea], {
        tono: -0.35,
        impresos: Array.from({ length: TODO / cada + 1 }, (_, i) =>
          // El cero, corrido a la izquierda: detrás del primer bloque no se vería.
          letra(String(i * cada), 0.8, [xDe(i * cada) - (i === 0 ? 0.7 : 0) - centro, 0], { tinta: 'claro' }),
        ),
      }),
      ...cartela(
        pieza,
        pieza,
        [xDe(0) - NOMBRE / 2 - 0.7, 0, tarea === 'A' ? -2.3 : 2.9],
        { renglones: [`${tarea}: ${String(pide)} de ${String(cada)}`], cuerpo: 1, ancho: 6.4 },
        { luz: luzDe(estado, pieza) },
      ),
    ];
  });

/** Un listón que cruza cada vía en un instante, entre dos bloques. */
const liston = (id: string, ms: number, material: 'estaño' | 'oro', luz: number): readonly Solido[] =>
  (['rm', 'edf'] as const).map((regla) =>
    caja(
      `${id}/${regla}`,
      id,
      [xDe(ms), SUELO, VIA[regla]],
      [0.1, material === 'oro' ? 1 : 1.55, 2.9],
      material,
      { luz },
    ),
  );

const letreros = (estado: Estado): readonly Solido[] => {
  const pierde = (regla: Regla): string => {
    const cuantos = regla === 'rm' ? 1 : 0;
    return estado[regla] < (regla === 'rm' ? 7 : TODO) ? 'pierde …' : `pierde ${String(cuantos)} de 12`;
  };
  // Corridos a la derecha, para dejar a la vista el trozo que se cae.
  const [enMedio, derecha] = [xDe(16.3), xDe(TODO) - 3.7];
  return (
    [
      ['rm', -6],
      ['edf', 6],
    ] as const
  ).flatMap(([regla, z]) => [
    ...cartela(
      `dice/${regla}`,
      `regla-${regla}`,
      [enMedio, 0, z],
      {
        renglones: [regla === 'rm' ? 'RM: la más frecuente' : 'EDF: la que vence antes'],
        cuerpo: 0.95,
        ancho: 14.3,
      },
      { luz: luzDe(estado, `regla-${regla}`) },
    ),
    ...cartela(
      `cuenta/${regla}`,
      `cronograma-${regla}`,
      [derecha, 0, z],
      { renglones: [pierde(regla)], cuerpo: 0.95, ancho: 9.2 },
      { luz: luzDe(estado, `cronograma-${regla}`) },
    ),
  ]);
};

export const montaje = (estado: Estado): Montaje =>
  conCamara(
    [
      ...via(estado, 'rm'),
      ...via(estado, 'edf'),
      ...fallo(estado),
      ...llegadas(estado),
      ...liston('instante-5', 5, 'estaño', luzDe(estado, 'instante-5', 0.9)),
      ...liston('coincidencia', TODO, 'oro', luzDe(estado, 'coincidencia', 0.9)),
      ...letreros(estado),
    ],
    { grados: -7, altura: 46 },
  );

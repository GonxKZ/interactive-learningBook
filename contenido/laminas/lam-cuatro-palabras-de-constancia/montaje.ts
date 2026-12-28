/**
 * Un tablero con una regleta por palabra, y la palabra en medio. A la izquierda está lo que se podrá hacer después y a la
 * derecha, lo que pasa al compilar. Cada respuesta es una ficha, y su altura dice cuál es antes de leerla: el sí
 * sobresale, el no está casi a ras y lo que depende se queda a medias. Las funciones no tienen ficha a la izquierda,
 * porque no guardan ningún valor que cambiar. En cada paso, una cinta va de la ficha a su palabra.
 */
import type { EstadoDelPaso } from '#dominio/montaje/contrato.ts';
import { caja, conCamara, letra, pasosDe } from '#dominio/montaje/formas.ts';
import type { Mas } from '#dominio/montaje/formas.ts';
import type { Material, Montaje, Solido } from '#dominio/montaje/montaje.ts';

const PREGUNTAS = ['cambiar', 'puede', 'obliga'] as const;
type Pregunta = (typeof PREGUNTAS)[number];
type Palabra = 'const' | 'constexpr' | 'constinit' | 'funcion' | 'consteval';
type Respuesta = `${Palabra}/${Pregunta}`;

export interface Estado {
  readonly mira?: Respuesta;
  /** Las que ya han salido en este recorrido. Siguen un poco encendidas para poder compararlas. */
  readonly vistas: readonly Respuesta[];
  /** Las palabras que se comparan. Suben, y las demás se quedan donde estaban. */
  readonly suben: readonly Palabra[];
}

const seguidas = (cuales: readonly Respuesta[], suben: readonly Palabra[] = []): readonly Estado[] =>
  cuales.map((mira, i) => ({ mira, vistas: cuales.slice(0, i), suben }));

export const REPOSO: Estado = { vistas: [], suben: [] };
export const estadoDelPaso = pasosDe<Estado>({
  'quien-obliga': seguidas(['constexpr/obliga', 'constinit/obliga', 'consteval/obliga', 'funcion/obliga']),
  'las-dos-que-se-confunden': seguidas(
    ['constexpr/obliga', 'constinit/obliga', 'constexpr/cambiar', 'constinit/cambiar', 'constinit/puede'],
    ['constexpr', 'constinit'],
  ),
}) satisfies EstadoDelPaso<Estado>;

const SUELO = 0.4;
const REGLETA = 0.4;
const PASO = 2.15;
const HONDO = 2;

/** Las cuatro columnas, con la palabra entre las respuestas. */
const X = {
  cambiar: { en: -9.95, ancho: 5.8 },
  palabra: { en: -3.3, ancho: 7.5 },
  puede: { en: 3.75, ancho: 6.6 },
  obliga: { en: 9.95, ancho: 5.8 },
} as const;
const ANCHO = 25.7;

/** Un sí, un no, o depende, y lo que pone encima. */
type Ficha = readonly [cual: 'si' | 'no' | 'depende', texto: string];
interface Fila {
  readonly id: Palabra;
  readonly palabra: string;
  readonly z: number;
  readonly fichas: Readonly<Partial<Record<Pregunta, Ficha>>>;
}
const VARIABLES = -4;
/** Entre las variables y las funciones hay sitio para el rótulo de las segundas. */
const FUNCIONES = VARIABLES + 3 * PASO + 1.9;
const FILAS: readonly Fila[] = [
  {
    id: 'const',
    palabra: 'const',
    z: VARIABLES,
    fichas: { cambiar: ['no', 'no'], puede: ['depende', 'a veces'], obliga: ['no', 'no'] },
  },
  {
    id: 'constexpr',
    palabra: 'constexpr',
    z: VARIABLES + PASO,
    fichas: { cambiar: ['no', 'no'], puede: ['si', 'sí'], obliga: ['si', 'sí'] },
  },
  {
    id: 'constinit',
    palabra: 'constinit',
    z: VARIABLES + 2 * PASO,
    fichas: { cambiar: ['si', 'sí'], puede: ['no', 'no'], obliga: ['si', 'al nacer'] },
  },
  {
    id: 'funcion',
    palabra: 'constexpr',
    z: FUNCIONES,
    fichas: { puede: ['depende', 'a veces'], obliga: ['no', 'no'] },
  },
  {
    id: 'consteval',
    palabra: 'consteval',
    z: FUNCIONES + PASO,
    fichas: { puede: ['si', 'sí'], obliga: ['si', 'cada vez'] },
  },
];
const FORMA = {
  si: { alto: 0.7, material: 'laca', tinta: 'claro' },
  depende: { alto: 0.4, material: 'ceramica', tinta: undefined },
  no: { alto: 0.15, material: 'papel', tinta: undefined },
} as const satisfies Record<Ficha[0], { alto: number; material: Material; tinta: 'claro' | undefined }>;

/** Lo de delante se ve más grande. La letra mengua lo justo para que en el papel mida lo mismo en todas las filas. */
const cuerpoEn = (z: number): number => 1.18 - 0.022 * z;

const SUBE: Mas = { aparte: [0, 1.3, 0], turno: 0.4 };
const SUBE_MAS: Mas = { aparte: [0, 1.9, 0], turno: 0.4 };

/** Por delante de la regleta, de la ficha que se mira a la palabra. Las demás están recogidas dentro de la regleta. */
function cinta(
  pieza: Respuesta,
  pregunta: Pregunta,
  [y, z]: readonly [y: number, z: number],
  tendida: boolean,
): Solido {
  const lado = Math.sign(X[pregunta].en - X.palabra.en);
  const ficha = X[pregunta].en + lado * (X[pregunta].ancho / 2 - 0.4);
  const palabra = X.palabra.en - lado * (X.palabra.ancho / 2 - 0.3);
  return caja(
    `cinta-${pieza}`,
    pieza,
    tendida ? [(ficha + palabra) / 2, y, z + HONDO / 2 - 0.18] : [X[pregunta].en, y - 0.2, z],
    [tendida ? Math.abs(ficha - palabra) : 0.01, 0.08, 0.2],
    'cobre',
    { luz: tendida ? 1 : 0, ...SUBE },
  );
}

function fila({ id, palabra, z, fichas }: Fila, { mira, vistas, suben }: Estado): readonly Solido[] {
  const y = SUELO + (suben.includes(id) ? 0.3 : 0);
  return [
    caja(`regleta-${id}`, id, [0, y, z], [ANCHO, REGLETA, HONDO], 'carton', {
      tono: 0.3,
      luz: mira?.startsWith(`${id}/`) === true ? 0.35 : 0,
      impresos: [letra(palabra, cuerpoEn(z) * 1.06, [X.palabra.en, 0])],
      ...SUBE,
    }),
    ...PREGUNTAS.flatMap((pregunta): readonly Solido[] => {
      const ficha = fichas[pregunta];
      if (ficha === undefined) return [];
      const pieza: Respuesta = `${id}/${pregunta}`;
      const { alto, material, tinta } = FORMA[ficha[0]];
      return [
        caja(
          `respuesta-${id}-${pregunta}`,
          pieza,
          [X[pregunta].en, y + REGLETA, z],
          [X[pregunta].ancho - 0.7, alto, HONDO - 0.6],
          material,
          {
            luz: mira === pieza ? 1 : vistas.includes(pieza) ? 0.35 : 0,
            impresos: [
              letra(ficha[1], cuerpoEn(z), [0, 0], {
                letra: 'interfaz',
                ...(tinta !== undefined && { tinta }),
              }),
            ],
            ...SUBE_MAS,
          },
        ),
        cinta(pieza, pregunta, [y + REGLETA, z], mira === pieza),
      ];
    }),
  ];
}

const ROTULOS = {
  cambiar: ['¿puede', 'cambiar?'],
  puede: ['¿vale al', 'compilar?'],
  obliga: ['¿es una', 'orden?'],
} as const satisfies Record<Pregunta, readonly string[]>;
const DETRAS = VARIABLES - PASO / 2 - 1.7;

/** Las preguntas, al fondo de cada columna. La que se está contestando se enciende con su respuesta. */
const preguntas = ({ mira }: Estado): readonly Solido[] => [
  caja('suelo-preguntas', 'preguntas', [0, 0, DETRAS], [ANCHO + 0.6, SUELO, 3.2], 'carton'),
  ...PREGUNTAS.map((cual) =>
    caja(
      `pregunta-${cual}`,
      `preguntas/${cual}`,
      [X[cual].en, SUELO, DETRAS],
      [X[cual].ancho - 0.2, 0.4, 2.9],
      'papel',
      {
        luz: mira?.endsWith(`/${cual}`) === true ? 0.35 : 0,
        impresos: ROTULOS[cual].map((texto, i) =>
          letra(texto, 1.48, [0, (i - 0.5) * 1.45], { letra: 'interfaz' }),
        ),
        ...SUBE_MAS,
      },
    ),
  ),
];

/** De qué se habla: de una variable o de una función. El rótulo va encima de sus palabras. */
function grupo(
  id: 'variables' | 'funciones',
  de: number,
  cuantas: number,
  rotulo: number,
): readonly Solido[] {
  const delante = de + (cuantas - 0.5) * PASO + 0.15;
  const detras = id === 'variables' ? de - PASO / 2 : rotulo - 0.9;
  return [
    caja(
      `suelo-${id}`,
      null,
      [0, 0, (delante + detras) / 2],
      [ANCHO + 0.6, SUELO, delante - detras],
      'carton',
    ),
    caja(`rotulo-${id}`, null, [X.palabra.en, SUELO, rotulo], [X.palabra.ancho - 0.2, 0.15, 1.6], 'carton', {
      tono: 0.3,
      impresos: [letra(id, 1.27, [0, 0], { letra: 'interfaz' })],
      ...SUBE,
    }),
  ];
}

const solidos = (estado: Estado): readonly Solido[] => [
  ...preguntas(estado),
  ...grupo('variables', VARIABLES, 3, DETRAS + 0.55),
  ...grupo('funciones', FUNCIONES, 2, FUNCIONES - PASO / 2 - 0.85),
  ...FILAS.flatMap((una) => fila(una, estado)),
];

/** La misma en todos los pasos: si se calculara en cada uno, la lámina daría saltos. */
const { metros, pose } = conCamara(solidos(REPOSO), { grados: -7, altura: 54 });

export const montaje = (estado: Estado): Montaje => ({ metros, pose, solidos: solidos(estado) });

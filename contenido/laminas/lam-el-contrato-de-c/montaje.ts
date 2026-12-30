/**
 * Una columna por cada valor de `x`. La norma pide un 1 en todas menos en la última, donde solo hay un agujero. Cada
 * traducción es un peine con sus respuestas, y un 1 es un diente alto y un 0, uno bajo. Las tres cumplen: donde la norma
 * pide algo van iguales, y donde no pide nada cada una pone lo que le sale.
 */
import type { EstadoDelPaso } from '#dominio/montaje/contrato.ts';
import { caja, conCamara, flecha, letra, pasosDe } from '#dominio/montaje/formas.ts';
import type { Mas } from '#dominio/montaje/formas.ts';
import type { Montaje, Solido, V3 } from '#dominio/montaje/montaje.ts';

export interface Estado {
  readonly mira: readonly string[];
}
export const REPOSO: Estado = { mira: [] };
const PASOS: Readonly<Record<string, readonly Estado[]>> = {
  'quien-manda': [
    { mira: ['programa'] },
    { mira: ['maquina/caben'] },
    { mira: ['maquina/el-mayor'] },
    { mira: ['sin-optimizar/suma', 'sin-optimizar/4'] },
    { mira: ['optimizada', 'optimizada/4', 'sin-optimizar/4'] },
  ],
};
export const estadoDelPaso = pasosDe(PASOS) satisfies EstadoDelPaso<Estado>;

const CLARO = 0.35;
const SUELO = 0.4;
const CUERPO = 1.5;

/* — Las columnas ————————————————————————————————————————————————————————————————— */

/** Unos cuantos de los que caben, y el mayor. */
const EQUIS = ['−5', '0', '1', '2', '2147483647'] as const;
const EL_MAYOR = EQUIS.length - 1;
const ANCHO = 3.6;
const DEL_MAYOR = 8.4;
const TITULO = 9.4;
const IZQUIERDA = -15.6;
const anchoDe = (columna: number): number => (columna === EL_MAYOR ? DEL_MAYOR : ANCHO);
const columnaX = (columna: number): number =>
  IZQUIERDA + TITULO + 1.1 + columna * ANCHO + (columna === EL_MAYOR ? 0.7 : 0) + anchoDe(columna) / 2;
const DERECHA = columnaX(EL_MAYOR) + DEL_MAYOR / 2 + 0.4;

/* — Los renglones, de detrás adelante —————————————————————————————————————————————— */

const FONDO = 2.9;
interface Peine {
  readonly pieza: string;
  readonly titulo: string;
  readonly z: number;
  readonly respuestas: readonly ('0' | '1')[];
}
const NORMA_Z = -3.6;
const PEINES: readonly Peine[] = [
  { pieza: 'sin-optimizar', titulo: '-O0', z: 0.9, respuestas: ['1', '1', '1', '1', '0'] },
  { pieza: 'optimizada', titulo: '-O2', z: 4.4, respuestas: ['1', '1', '1', '1', '1'] },
  { pieza: 'con-otra-regla', titulo: '-O2 -fwrapv', z: 7.9, respuestas: ['1', '1', '1', '1', '0'] },
];

const lomo = (pieza: string, titulo: string, z: number, luz: number): readonly Solido[] => [
  caja(
    `lomo-${pieza}`,
    pieza,
    [(IZQUIERDA + DERECHA) / 2, 0, z],
    [DERECHA - IZQUIERDA, SUELO, FONDO],
    'carton',
    { luz: luz * 0.4 },
  ),
  caja(
    `titulo-${pieza}`,
    pieza,
    [IZQUIERDA + TITULO / 2 + 0.2, SUELO, z],
    [TITULO - 0.4, 0.14, FONDO - 0.6],
    'carton',
    {
      tono: CLARO,
      luz,
      impresos: [letra(titulo, CUERPO)],
    },
  ),
];

/** Lo que mide de alto un diente. Uno alto tapa lo de detrás, y por eso los renglones van sueltos. */
const ALTO = { '1': 1.3, '0': 0.35 } as const;

function norma({ mira }: Estado): readonly Solido[] {
  const mas: Mas = { aparte: [0, 1.2, 0], turno: 0.1 };
  const caben = mira.includes('maquina/caben') ? 1 : 0;
  const mayor = mira.includes('maquina/el-mayor') ? 1 : 0;
  return [
    ...lomo('maquina', 'la norma', NORMA_Z, 0),
    ...EQUIS.slice(0, EL_MAYOR).map((_, i) =>
      caja(
        `norma-${String(i)}`,
        'maquina/caben',
        [columnaX(i), SUELO, NORMA_Z],
        [ANCHO - 0.4, ALTO['1'], 2],
        'papel',
        {
          ...mas,
          luz: caben,
          impresos: [letra('1', CUERPO)],
        },
      ),
    ),
    // Un marco sin fondo: aquí la norma no pide nada.
    ...(
      [
        [0, -0.85, DEL_MAYOR, 0.3],
        [0, 0.85, DEL_MAYOR, 0.3],
        [-(DEL_MAYOR - 0.3) / 2, 0, 0.3, 1.4],
        [(DEL_MAYOR - 0.3) / 2, 0, 0.3, 1.4],
      ] as const
    ).map(([dx, dz, ancho, fondo], i) =>
      caja(
        `sin-respuesta-${String(i)}`,
        'maquina/el-mayor',
        [columnaX(EL_MAYOR) + dx, SUELO, NORMA_Z + dz],
        [ancho, 0.7, fondo],
        'papel',
        { ...mas, luz: mayor },
      ),
    ),
    caja(
      'fondo-sin-respuesta',
      'maquina/el-mayor',
      [columnaX(EL_MAYOR), SUELO, NORMA_Z],
      [DEL_MAYOR - 0.7, 0.04, 1.4],
      'carton',
      {
        tono: -0.45,
        luz: mayor * 0.5,
      },
    ),
  ];
}

const peines = ({ mira }: Estado): readonly Solido[] =>
  PEINES.flatMap(({ pieza, titulo, z, respuestas }, turno) => {
    const luz = mira.includes(pieza) ? 1 : 0;
    return [
      ...lomo(pieza, titulo, z, luz),
      ...respuestas.map((dice, i) =>
        caja(
          `${pieza}-${String(i)}`,
          pieza,
          [columnaX(i), SUELO, z],
          [anchoDe(i) - 0.4, ALTO[dice], 2],
          'papel',
          {
            aparte: [0, 1.2, 0],
            turno: 0.3 + turno * 0.15,
            luz: mira.includes(`${pieza}/${String(i)}`) ? 1 : luz * 0.5,
            impresos: [letra(dice, CUERPO)],
          },
        ),
      ),
    ];
  });

/* — Encima, la pregunta y los valores de `x` ——————————————————————————————————————— */

const PREGUNTA_Z = -10.6;
/** Lejos de la norma, que sus unos son altos y taparían los números. */
const EQUIS_Z = -7.1;

const pregunta = ({ mira }: Estado): readonly Solido[] => [
  caja('programa', 'programa', [(IZQUIERDA + DERECHA) / 2 - 1, 0, PREGUNTA_Z], [21, 0.9, 2.6], 'papel', {
    aparte: [0, 1.2, 0],
    turno: 0,
    luz: mira.includes('programa') ? 1 : 0,
    impresos: [letra('return x + 1 > x;', 2)],
  }),
  // De nadie: solo dicen qué es cada columna.
  caja('equis', null, [IZQUIERDA + TITULO / 2 + 0.2, 0, EQUIS_Z], [TITULO - 0.4, 0.3, 1.9], 'carton', {
    tono: CLARO,
    impresos: [letra('con x =', CUERPO)],
  }),
  ...EQUIS.map((cual, i) =>
    caja(`equis-${String(i)}`, null, [columnaX(i), 0, EQUIS_Z], [anchoDe(i) - 0.4, 0.3, 1.9], 'carton', {
      tono: CLARO,
      impresos: [letra(cual, i === EL_MAYOR ? 1.3 : CUERPO)],
    }),
  ),
];

/* — De dónde sale el 0 ——————————————————————————————————————————————————————————— */

const [SIN_OPTIMIZAR] = PEINES;
const SUMA: V3 = [DERECHA + 5.1, 0, SIN_OPTIMIZAR?.z ?? 0];

function suma({ mira }: Estado): readonly Solido[] {
  const luz = mira.includes('sin-optimizar/suma') ? 1 : 0;
  return [
    caja('suma', 'sin-optimizar/suma', SUMA, [7.4, 0.7, 4.2], 'papel', {
      aparte: [0, 1.2, 0],
      turno: 0.45,
      luz,
      impresos: [letra('add', CUERPO, [0, -1]), letra('−2147483648', 1.3, [0, 0.9])],
    }),
    ...flecha(
      'da-la-vuelta',
      'sin-optimizar/suma',
      [SUMA[0] - 3.4, 0.6, SUMA[2]],
      [columnaX(EL_MAYOR) + 2.6, SUELO + ALTO['0'], SUMA[2]],
      { arco: 0.9, radio: 0.12 },
      { luz },
    ),
  ];
}

const solidos = (estado: Estado): readonly Solido[] => [
  ...pregunta(estado),
  ...norma(estado),
  ...peines(estado),
  ...suma(estado),
];

const POSE = conCamara(solidos(REPOSO), { grados: 0, altura: 56 }).pose;
// La misma en todos los pasos, para que el dibujo no dé saltos.
export const montaje = (estado: Estado): Montaje => ({ metros: 1e-2, pose: POSE, solidos: solidos(estado) });

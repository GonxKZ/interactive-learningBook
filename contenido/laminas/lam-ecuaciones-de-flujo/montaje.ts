/**
 * Una columna por variable, y en cada bloque tres renglones: lo que hace falta al entrar, lo que lee y lo que escribe.
 * Lo que hace falta detrás sube por su columna hasta el bloque de delante, menos donde hay un muro, que es donde se
 * escribe. Por eso `i.limite`, que nadie escribe en el bucle, da la vuelta entera.
 */
import type { EstadoDelPaso } from '#dominio/montaje/contrato.ts';
import { caja, conCamara, flecha, letra, pasosDe } from '#dominio/montaje/formas.ts';
import type { Mas } from '#dominio/montaje/formas.ts';
import type { Montaje, Solido, V3 } from '#dominio/montaje/montaje.ts';

const BLOQUES = ['entrada', 'mira', 'vuelta', 'fin'] as const;
type Bloque = (typeof BLOQUES)[number];
const VARIABLES = ['s', 'hasta', 'i.cuenta', 'i.limite'] as const;
type Variable = (typeof VARIABLES)[number];
type Vivas = Readonly<Record<Bloque, readonly Variable[]>>;

/** Lo que cada bloque lee antes de haberlo escrito, y lo que escribe. `i` no sale: nadie la necesita al entrar. */
const ECUACION: Readonly<
  Record<Bloque, { readonly lee: readonly Variable[]; readonly escribe: readonly Variable[] }>
> = {
  entrada: { lee: ['hasta'], escribe: ['s', 'i.cuenta', 'i.limite'] },
  mira: { lee: ['i.cuenta', 'i.limite'], escribe: [] },
  vuelta: { lee: ['s', 'i.cuenta'], escribe: ['s', 'i.cuenta'] },
  fin: { lee: ['s'], escribe: [] },
};

type Camino = 'vuelta-a-mira' | 'fin-a-mira' | 'da-la-vuelta';
export interface Estado {
  readonly vivas: Vivas;
  /** Los renglones de los que se habla. */
  readonly mira?: readonly string[];
  readonly caminos?: readonly Camino[];
}

const PRIMERA: Vivas = { entrada: [], mira: [], vuelta: ['s', 'i.cuenta'], fin: ['s'] };
const DESPUES: Vivas = {
  ...PRIMERA,
  entrada: ['hasta'],
  mira: ['s', 'i.cuenta', 'i.limite'],
};
const FINAL: Vivas = { ...DESPUES, vuelta: ['s', 'i.cuenta', 'i.limite'] };
export const REPOSO: Estado = { vivas: FINAL };
const PASOS: Readonly<Record<string, readonly Estado[]>> = {
  'el-limite-llega-tarde': [
    {
      vivas: PRIMERA,
      mira: ['vuelta/vivas/s', 'vuelta/vivas/i.cuenta', 'vuelta/lee/s', 'vuelta/lee/i.cuenta'],
    },
    { vivas: PRIMERA, mira: ['fin/vivas/s', 'fin/lee/s'] },
    {
      vivas: { ...DESPUES, entrada: [] },
      mira: [
        'mira/lee/i.cuenta',
        'mira/lee/i.limite',
        'mira/vivas/s',
        'mira/vivas/i.cuenta',
        'mira/vivas/i.limite',
      ],
      caminos: ['vuelta-a-mira', 'fin-a-mira'],
    },
    { vivas: DESPUES, mira: ['mira/vivas/i.limite'], caminos: ['da-la-vuelta'] },
    { vivas: FINAL, mira: ['vuelta/vivas/s', 'vuelta/vivas/i.cuenta', 'vuelta/vivas/i.limite'] },
  ],
};
export const estadoDelPaso = pasosDe(PASOS) satisfies EstadoDelPaso<Estado>;

const CLARO = 0.35;
const SUELO = 0.4;
const CUERPO = 1.3;
const DE_BLOQUE = 1.5;

/* — Las columnas ————————————————————————————————————————————————————————————————— */

const ANCHOS: Readonly<Record<Variable, number>> = { s: 6.2, hasta: 4.9, 'i.cuenta': 7, 'i.limite': 7 };
const ENTRE = 0.25;
const NOMBRE = 7.2;
const MARGEN = 0.4;
const IZQUIERDA = -10.6;
const DERECHA =
  IZQUIERDA + 2 * MARGEN + NOMBRE + VARIABLES.reduce((suma, una) => suma + ANCHOS[una] + ENTRE, 0);
const COLUMNAS = new Map(
  VARIABLES.map((una, i) => {
    const antes = VARIABLES.slice(0, i).reduce((suma, otra) => suma + ANCHOS[otra] + ENTRE, 0);
    return [una, IZQUIERDA + MARGEN + NOMBRE + ENTRE + antes + ANCHOS[una] / 2] as const;
  }),
);

/** `fin` va a un lado de la vuelta, porque a los dos se llega desde `mira`. Solo tiene la columna que usa. */
const FIN = { nombre: 3.6, ancho: 3.6 + ENTRE + ANCHOS.s + 2 * MARGEN } as const;
const FIN_X = IZQUIERDA - 1.4 - FIN.ancho;
const columnaX = (bloque: Bloque, variable: Variable): number =>
  bloque === 'fin' ? FIN_X + MARGEN + FIN.nombre + ENTRE + ANCHOS.s / 2 : (COLUMNAS.get(variable) ?? 0);

/* — Los bloques, uno detrás de otro ——————————————————————————————————————————————— */

const FONDO = 6;
const HUECO = 1.5;
const CABECERA_Z = -11.6;
const ARRIBA: Readonly<Record<Bloque, number>> = {
  entrada: CABECERA_Z + 1.1,
  mira: CABECERA_Z + 1.1 + FONDO + HUECO,
  vuelta: CABECERA_Z + 1.1 + 2 * (FONDO + HUECO),
  fin: CABECERA_Z + 1.1 + 2 * (FONDO + HUECO),
};
/** A qué altura de su bloque va cada renglón. El muro va más suelto, para no tapar lo de detrás. */
const RENGLONES = { vivas: 1, lee: 2.9, escribe: 5.05 } as const;
const renglonZ = (bloque: Bloque, cual: keyof typeof RENGLONES): number => ARRIBA[bloque] + RENGLONES[cual];
const nombreDe = (bloque: Bloque): { readonly x: number; readonly ancho: number } =>
  bloque === 'fin'
    ? { x: FIN_X + MARGEN + FIN.nombre / 2, ancho: FIN.nombre }
    : { x: IZQUIERDA + MARGEN + NOMBRE / 2, ancho: NOMBRE };

function bloque(cual: Bloque, turno: number, { vivas, mira = [] }: Estado): readonly Solido[] {
  const [desde, hasta] = cual === 'fin' ? [FIN_X, FIN_X + FIN.ancho] : [IZQUIERDA, DERECHA];
  const mas: Mas = { aparte: [0, 1.2, 0], turno: turno * 0.15 };
  const luz = (id: string): number => (mira.includes(id) ? 1 : 0);
  const suyas = cual === 'fin' ? (['s'] as const) : VARIABLES;
  const { x, ancho } = nombreDe(cual);
  return [
    caja(
      `mesa-${cual}`,
      cual,
      [(desde + hasta) / 2, 0, ARRIBA[cual] + FONDO / 2],
      [hasta - desde, SUELO, FONDO],
      'carton',
    ),
    caja(`nombre-${cual}`, cual, [x, SUELO, ARRIBA[cual] + FONDO / 2], [ancho, 0.14, FONDO - 0.6], 'carton', {
      ...mas,
      tono: CLARO,
      impresos: [letra(cual, DE_BLOQUE)],
    }),
    ...suyas.flatMap((variable): readonly Solido[] => {
      const lugar = (renglon: keyof typeof RENGLONES): V3 => [
        columnaX(cual, variable),
        SUELO,
        renglonZ(cual, renglon),
      ];
      const viva = vivas[cual].includes(variable);
      const { lee, escribe } = ECUACION[cual];
      return [
        caja(
          `${cual}/vivas/${variable}`,
          `${cual}/vivas`,
          lugar('vivas'),
          [ANCHOS[variable], viva ? 0.7 : 0.06, 1.7],
          viva ? 'papel' : 'carton',
          {
            ...mas,
            tono: viva ? 0 : -0.25,
            luz: luz(`${cual}/vivas/${variable}`),
            impresos: viva ? [letra(variable, CUERPO)] : [],
          },
        ),
        ...(lee.includes(variable)
          ? [
              caja(
                `${cual}/lee/${variable}`,
                `${cual}/ecuacion`,
                lugar('lee'),
                [ANCHOS[variable] - 0.6, 0.35, 1.5],
                'papel',
                { ...mas, luz: luz(`${cual}/lee/${variable}`), impresos: [letra('lee', CUERPO)] },
              ),
            ]
          : []),
        // De pie y de lado a lado de la columna: por aquí no pasa nada de lo de delante.
        ...(escribe.includes(variable)
          ? [
              caja(
                `${cual}/escribe/${variable}`,
                `${cual}/ecuacion`,
                lugar('escribe'),
                [ANCHOS[variable], 0.95, 1.5],
                'carton',
                { ...mas, tono: -0.12, impresos: [letra('escribe', CUERPO)] },
              ),
            ]
          : []),
      ];
    }),
  ];
}

/** Los nombres de las columnas, encima de la primera mesa. No son de ningún bloque. */
const cabecera: readonly Solido[] = VARIABLES.map((variable) =>
  caja(
    `columna-${variable}`,
    null,
    [columnaX('mira', variable), 0, CABECERA_Z - 0.1],
    [ANCHOS[variable], 0.3, 1.8],
    'carton',
    { tono: CLARO, impresos: [letra(variable, CUERPO)] },
  ),
);

/* — Por dónde se va, y por dónde llega lo que hace falta ——————————————————————————— */

/** Un hilo con codos, tendido por la mesa y con la bola en la punta. Recogido, espera donde acaba. */
function porElPasillo(
  id: string,
  pieza: string | null,
  puntos: readonly V3[],
  { tendido, radio, luz = 0 }: { readonly tendido: boolean; readonly radio: number; readonly luz?: number },
): readonly Solido[] {
  const [x, y, z] = puntos.at(-1) ?? [0, 0, 0];
  const recogido: V3 = [x, y - 0.1, z];
  const comun = { ...(pieza !== null && { pieza }), material: 'cobre', luz: tendido ? luz : 0 } as const;
  return puntos.slice(1).flatMap((hasta, i): readonly Solido[] => {
    const de = tendido ? (puntos[i] ?? recogido) : recogido;
    const a: V3 = tendido ? hasta : [x, y - 0.09, z];
    const bola = tendido ? radio * (i === puntos.length - 2 ? 4 : 2) : 0.002;
    return [
      { ...comun, id: `${id}-${String(i)}`, forma: 'hilo', en: de, hasta: a, radio: tendido ? radio : 0.001 },
      {
        ...comun,
        id: `${id}-${String(i)}/codo`,
        forma: 'esfera',
        en: [a[0], a[1] - bola / 2, a[2]],
        mide: [bola, bola, bola],
      },
    ];
  });
}

const PASILLO = DERECHA + 1.5;

function caminos({ mira = [], caminos: abiertos = [] }: Estado): readonly Solido[] {
  // Mientras sube lo que hace falta se quitan las flechas del programa, que van al revés.
  const programa = abiertos.length === 0;
  const alto = SUELO + 0.25;
  const x = nombreDe('mira').x;
  const baja = (id: string, pieza: Bloque, de: V3, a: V3): readonly Solido[] =>
    flecha(id, pieza, de, a, { arco: 0.7, radio: 0.1, tendida: programa }, { luz: 0 });
  const sube = (
    id: string,
    camino: Camino,
    pieza: string,
    de: V3,
    a: V3,
    arco: number,
  ): readonly Solido[] => {
    const tendida = abiertos.includes(camino);
    return flecha(id, pieza, de, a, { arco, radio: 0.12, tendida }, { luz: tendida ? 1 : 0 });
  };
  const deVuelta = (variable: Variable, hasta: number): readonly Solido[] =>
    sube(
      `vuelta-a-mira-${variable}`,
      'vuelta-a-mira',
      'vuelta/vivas',
      [columnaX('vuelta', variable), SUELO + 0.7, renglonZ('vuelta', 'vivas') - 0.7],
      [columnaX('mira', variable), SUELO + 0.1, hasta],
      0.7,
    );
  const enLaSalida = ARRIBA.mira + FONDO - 0.9;
  return [
    ...baja(
      'entrada-a-mira',
      'entrada',
      [x, alto, ARRIBA.entrada + FONDO - 0.6],
      [x, alto, ARRIBA.mira + 0.6],
    ),
    ...baja('mira-a-vuelta', 'mira', [x, alto, ARRIBA.mira + FONDO - 0.6], [x, alto, ARRIBA.vuelta + 0.6]),
    ...baja(
      'mira-a-fin',
      'mira',
      [IZQUIERDA + 1.2, alto, ARRIBA.mira + FONDO - 0.6],
      [nombreDe('fin').x, alto, ARRIBA.fin + 0.6],
    ),
    ...porElPasillo(
      'vuelta-a-mira-otra-vez',
      'vuelta',
      [
        [DERECHA - 0.2, SUELO, renglonZ('vuelta', 'lee')],
        [PASILLO, 0.2, renglonZ('vuelta', 'lee')],
        [PASILLO, 0.2, renglonZ('mira', 'lee')],
        [DERECHA - 0.2, SUELO, renglonZ('mira', 'lee')],
      ],
      { tendido: programa, radio: 0.1 },
    ),
    ...deVuelta('s', enLaSalida),
    ...deVuelta('i.cuenta', enLaSalida),
    ...sube(
      'fin-a-mira-s',
      'fin-a-mira',
      'fin/vivas',
      [columnaX('fin', 's') + 1.6, SUELO + 0.7, renglonZ('fin', 'vivas') - 0.7],
      [columnaX('mira', 's') - 1.8, SUELO + 0.1, enLaSalida],
      0.9,
    ),
    // Entra por la salida de la vuelta, y en su columna no hay ningún muro.
    ...porElPasillo(
      'el-limite-da-la-vuelta',
      'vuelta/ecuacion',
      [
        [columnaX('mira', 'i.limite') + 3.2, SUELO + 0.7, renglonZ('mira', 'vivas')],
        [PASILLO, 0.2, renglonZ('mira', 'vivas')],
        [PASILLO, 0.2, ARRIBA.vuelta + FONDO + 1],
        [columnaX('vuelta', 'i.limite'), 0.2, ARRIBA.vuelta + FONDO + 1],
        [columnaX('vuelta', 'i.limite'), SUELO + 0.15, renglonZ('vuelta', 'vivas') + 1.2],
      ],
      { tendido: abiertos.includes('da-la-vuelta'), radio: 0.14, luz: mira.length > 0 ? 1 : 0 },
    ),
  ];
}

const solidos = (estado: Estado): readonly Solido[] => [
  ...cabecera,
  ...BLOQUES.flatMap((cual, turno) => bloque(cual, turno, estado)),
  ...caminos(estado),
];

const POSE = conCamara(solidos(REPOSO), { grados: 0, altura: 58 }).pose;
// La misma en todos los pasos, para que el dibujo no dé saltos.
export const montaje = (estado: Estado): Montaje => ({ metros: 1e-2, pose: POSE, solidos: solidos(estado) });

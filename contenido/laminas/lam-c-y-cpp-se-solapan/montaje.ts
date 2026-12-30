/**
 * Dos chapas encajadas por sus dientes. La de cobre es C y la de aluminio es C++. Detrás, lo que solo pisa cobre; delante,
 * lo que solo pisa aluminio, y en medio, lo que se apoya en las dos. En cada frontera hay un letrero del lenguaje que
 * empieza o que acaba ahí, y es donde contesta su compilador cuando un programa no puede pasar. Las flechas llevan a lo
 * común, cambiando el programa.
 *
 * En medio hay un tablero oscuro: ahí lo que se escribe vale en los dos y no hace lo mismo.
 */
import type { EstadoDelPaso } from '#dominio/montaje/contrato.ts';
import { caja, conCamara, flecha, pasosDe, tarjeta } from '#dominio/montaje/formas.ts';
import type { Mas, Tarjeta } from '#dominio/montaje/formas.ts';
import type { Montaje, Solido, V3 } from '#dominio/montaje/montaje.ts';

/** Los que se pueden llevar a lo común cambiándoles algo. */
type Llevado = 'molde' | 'typedef' | 'constexpr';
type Rechazado = 'solo-c/malloc' | 'solo-c/color' | 'solo-cpp/punto' | 'solo-cpp/const';

export interface Estado {
  readonly mira?: string;
  /** El programa al que está contestando el compilador del otro lenguaje. */
  readonly rechaza?: Rechazado;
  /** Los que todavía no están en lo común. */
  readonly faltan: readonly Llevado[];
  /** De los que ya están, las flechas que cuentan de dónde salen. */
  readonly flechas: readonly Llevado[];
}

const TODO_PUESTO = { faltan: [], flechas: [] } as const;
export const REPOSO: Estado = { faltan: [], flechas: ['molde', 'typedef', 'constexpr'] };
export const estadoDelPaso = pasosDe<Estado>({
  'las-cuatro-zonas': [
    { mira: 'comun', ...TODO_PUESTO },
    { mira: 'solo-c/malloc', rechaza: 'solo-c/malloc', ...TODO_PUESTO },
    { mira: 'solo-cpp/punto', rechaza: 'solo-cpp/punto', ...TODO_PUESTO },
    { mira: 'distinto/letra', ...TODO_PUESTO },
  ],
  'llevar-a-lo-comun': [
    {
      mira: 'solo-c/malloc',
      rechaza: 'solo-c/malloc',
      faltan: ['molde', 'typedef', 'constexpr'],
      flechas: [],
    },
    { mira: 'comun/molde', faltan: ['typedef', 'constexpr'], flechas: ['molde'] },
    {
      mira: 'solo-cpp/punto',
      rechaza: 'solo-cpp/punto',
      faltan: ['typedef', 'constexpr'],
      flechas: ['molde'],
    },
    { mira: 'comun/typedef', faltan: ['constexpr'], flechas: ['molde', 'typedef'] },
    {
      mira: 'solo-cpp/const',
      rechaza: 'solo-cpp/const',
      faltan: ['constexpr'],
      flechas: ['molde', 'typedef'],
    },
    { mira: 'comun/constexpr', faltan: [], flechas: ['molde', 'typedef', 'constexpr'] },
  ],
  'lo-que-movio-c23': [
    { mira: 'comun/vacio', faltan: ['constexpr'], flechas: [] },
    { mira: 'comun/constexpr', ...TODO_PUESTO },
    { mira: 'solo-c/color', rechaza: 'solo-c/color', ...TODO_PUESTO },
  ],
}) satisfies EstadoDelPaso<Estado>;

/* Las dos chapas ----------------------------------------------------------------------------------- */

const CHAPA = 0.6;
const ANCHO = 32;
/** De detrás adelante: acaba lo de C, empieza y acaba lo común, y acaba lo de C++. */
const Z = { detras: -15.8, entraCpp: -8.5, comun: -6, acabaComun: 6.8, acabaC: 8.7, delante: 13.4 } as const;
/** De cada diente al siguiente hay uno de la otra. */
const DIENTES = 6;

const luzSi = (cierto: boolean, cuanta = 1): number => (cierto ? cuanta : 0);
const APARTE: Mas = { aparte: [0, 1.1, 0], turno: 0.2 };

type Placa = Omit<Tarjeta, 'ancho' | 'fondo'> & { readonly mide: readonly [ancho: number, fondo: number] };
/** Una tarjeta que mide lo que se le dice, aunque la letra quede justa. Al despiezar suben todas a la vez. */
function placa(
  id: string,
  pieza: string | null,
  en: V3,
  { mide: [ancho, fondo], grosor = 0.3, material = 'papel', ...que }: Placa,
  luz = 0,
): Solido {
  const { impresos = [] } = tarjeta(id, pieza, en, que);
  return caja(id, pieza, en, [ancho, grosor, fondo], material, { ...APARTE, luz, impresos });
}

function chapas({ mira }: Estado): readonly Solido[] {
  const diente = ANCHO / DIENTES;
  return [
    caja(
      'chapa-c',
      'solo-c',
      [0, 0, (Z.detras + Z.entraCpp) / 2],
      [ANCHO, CHAPA, Z.entraCpp - Z.detras],
      'cobre',
      { luz: luzSi(mira === 'solo-c', 0.5) },
    ),
    caja(
      'chapa-cpp',
      'solo-cpp',
      [0, 0, (Z.acabaC + Z.delante) / 2],
      [ANCHO, CHAPA, Z.delante - Z.acabaC],
      'aluminio',
      { luz: luzSi(mira === 'solo-cpp', 0.5) },
    ),
    ...Array.from({ length: DIENTES }, (_, i) =>
      caja(
        `diente-${String(i)}`,
        'comun',
        [(i - (DIENTES - 1) / 2) * diente, 0, (Z.entraCpp + Z.acabaC) / 2],
        [diente, CHAPA, Z.acabaC - Z.entraCpp],
        i % 2 === 0 ? 'cobre' : 'aluminio',
        { luz: luzSi(mira === 'comun', 0.35) },
      ),
    ),
  ];
}

/* Los programas ------------------------------------------------------------------------------------ */

interface Programa {
  readonly id: string;
  readonly renglones: readonly string[];
  readonly x: number;
  readonly ancho: number;
}
interface Fila {
  readonly z: number;
  readonly fondo: number;
  readonly cuerpo: number;
  readonly programas: readonly Programa[];
}

const FILAS = {
  solosEnC: [
    {
      z: -14.15,
      fondo: 2.3,
      cuerpo: 1.51,
      programas: [
        { id: 'solo-c/orden', renglones: ['{.y = 2, .x = 1}'], x: -8.8, ancho: 13.2 },
        { id: 'solo-c/restrict', renglones: ['int *restrict p'], x: 4.4, ancho: 12.4 },
      ],
    },
    {
      z: -10.75,
      fondo: 3.7,
      cuerpo: 1.46,
      programas: [
        { id: 'solo-c/malloc', renglones: ['int *p =', 'malloc(8);'], x: -11.3, ancho: 8.2 },
        { id: 'solo-c/color', renglones: ['enum color c', '= 5;'], x: -1.85, ancho: 9.7 },
        { id: 'solo-c/variable', renglones: ['int fila[n];'], x: 8.35, ancho: 9.7 },
      ],
    },
  ],
  comunes: [
    {
      z: -3.75,
      fondo: 3.7,
      cuerpo: 1.3,
      programas: [
        { id: 'comun/molde', renglones: ['int *p =', '(int *)malloc(8);'], x: -8.85, ancho: 13.1 },
        { id: 'comun/vacio', renglones: ['int f();'], x: 1.5, ancho: 6.6 },
      ],
    },
    {
      z: 4.55,
      fondo: 3.7,
      cuerpo: 1.27,
      programas: [
        { id: 'comun/typedef', renglones: ['typedef struct', 'punto {…} punto;'], x: -9.35, ancho: 12.1 },
        { id: 'comun/constexpr', renglones: ['constexpr', 'int N = 4;'], x: 0.9, ancho: 7.8 },
      ],
    },
  ],
  solosEnCpp: [
    {
      z: 11.05,
      fondo: 3.7,
      cuerpo: 1.23,
      programas: [
        { id: 'solo-cpp/punto', renglones: ['punto p;'], x: -12.35, ancho: 6.1 },
        { id: 'solo-cpp/const', renglones: ['const int N = 4;', 'int t[N];'], x: -3.15, ancho: 11.5 },
        { id: 'solo-cpp/dos', renglones: ['int f(int);', 'double f(double);'], x: 9.2, ancho: 12.4 },
      ],
    },
  ],
} as const satisfies Readonly<Record<string, readonly Fila[]>>;

const tarjetas = (filas: readonly Fila[], { mira, faltan }: Estado): readonly Solido[] =>
  filas.flatMap(({ z, fondo, cuerpo, programas }) =>
    programas.map(({ id, renglones, x, ancho }) => {
      const falta = faltan.some((uno) => id === `comun/${uno}`);
      // El que todavía no está deja su sitio marcado.
      return falta
        ? caja(id, id, [x, CHAPA, z], [ancho, 0.06, fondo], 'carton')
        : placa(
            id,
            id,
            [x, CHAPA, z],
            { renglones, cuerpo, mide: [ancho, fondo], grosor: 0.4 },
            luzSi(mira === id),
          );
    }),
  );

/** Lo que llegó a C con C23. */
const etiquetas = ({ mira, faltan }: Estado): readonly Solido[] =>
  (
    [
      ['vacio', 1.5, -1.05],
      ['constexpr', 0.9, 1.85],
    ] as const
  ).flatMap(([cual, x, z]) =>
    faltan.some((uno) => uno === cual)
      ? []
      : [
          placa(
            `c23-${cual}`,
            `comun/${cual}`,
            [x, CHAPA, z],
            { renglones: ['C23'], cuerpo: 1.24, mide: [3.4, 1.5], material: 'oro' },
            luzSi(mira === `comun/${cual}`, 0.6),
          ),
        ],
  );

/* Los letreros de las fronteras ----------------------------------------------------------------------- */

interface Rechazo {
  readonly frontera: 'entra' | 'acaba';
  readonly dice: readonly string[];
  /** Dónde empieza el letrero. */
  readonly desde: number;
}
/** Lo que contestan GCC y G++ 15 a cada uno. */
const RECHAZOS: Readonly<Record<Rechazado, Rechazo>> = {
  'solo-c/malloc': {
    frontera: 'entra',
    dice: ['invalid conversion', 'from ‘void*’ to ‘int*’'],
    desde: -15.4,
  },
  'solo-c/color': { frontera: 'entra', dice: ['invalid conversion', 'from ‘int’ to ‘color’'], desde: -10 },
  'solo-cpp/punto': { frontera: 'acaba', dice: ['unknown type name ‘punto’'], desde: -15.4 },
  'solo-cpp/const': { frontera: 'acaba', dice: ['variably modified ‘t’ at file scope'], desde: -8.9 },
};

const FRONTERAS = [
  { id: 'entra', dice: 'aquí empieza C++', material: 'aluminio', z: -7.25, cuerpo: 1.4 },
  { id: 'acaba', dice: 'aquí acaba C', material: 'cobre', z: 7.75, cuerpo: 1.24 },
] as const;

const fronteras = ({ rechaza }: Estado): readonly Solido[] =>
  FRONTERAS.map(({ id, dice, material, z, cuerpo: suyo }) => {
    const rechazo = rechaza === undefined ? undefined : RECHAZOS[rechaza];
    const habla = rechazo?.frontera === id ? rechazo : undefined;
    const renglones = habla?.dice ?? [dice];
    // En dos renglones, un poco menor, para que quepa entre una fila y la otra.
    const cuerpo = renglones.length === 1 ? suyo : 1.33;
    const ancho =
      habla === undefined ? 12.4 : Math.max(...renglones.map((uno) => uno.length)) * 0.52 * cuerpo + 1;
    return placa(
      `frontera-${id}`,
      habla === undefined ? 'comun' : (rechaza ?? null),
      [habla === undefined ? 8.4 : habla.desde + ancho / 2, CHAPA, z],
      {
        renglones,
        cuerpo,
        mide: [ancho, renglones.length === 1 ? 1.7 : 3.1],
        material,
        letra: habla === undefined ? 'interfaz' : 'codigo',
      },
      luzSi(habla !== undefined, 0.5),
    );
  });

/* Las flechas a lo común ------------------------------------------------------------------------------ */

const FLECHAS = [
  { cual: 'molde', de: [-11.3, -8.9], a: [-10, -5.6] },
  { cual: 'typedef', de: [-12.3, 9.2], a: [-10.6, 6.4] },
  { cual: 'constexpr', de: [-3.1, 9.2], a: [-0.4, 6.4] },
] as const;
const aLoComun = ({ mira, flechas }: Estado): readonly Solido[] =>
  FLECHAS.filter(({ cual }) => flechas.includes(cual)).flatMap(({ cual, de, a }) =>
    flecha(
      `se-lleva-${cual}`,
      `comun/${cual}`,
      [de[0], CHAPA + 0.4, de[1]],
      [a[0], CHAPA + 0.4, a[1]],
      { radio: 0.16, arco: 0.4, material: 'oro' },
      { ...APARTE, luz: luzSi(mira === `comun/${cual}`) },
    ),
  );

/* Lo que no significa lo mismo -------------------------------------------------------------------------- */

const TABLERO = { x: 10.6, ancho: 9.9, desde: -5.8, hasta: 6.6, alto: 0.2 } as const;
const COLUMNA = 4.75;
/** Lo que sale en cada lenguaje. Un `const` de fuera de las funciones es como si llevara delante esas palabras. */
const DISTINTOS = [
  { id: 'letra', programa: "sizeof('a')", enC: '4', enCpp: '1' },
  { id: 'mesa', programa: 'sizeof(mesa)', enC: '396', enCpp: '4' },
  { id: 'const', programa: 'const int N', enC: 'extern', enCpp: 'static' },
] as const;

function distintos({ mira }: Estado): readonly Solido[] {
  const encima = CHAPA + TABLERO.alto;
  const columnas = [
    { lenguaje: 'C', material: 'cobre', x: TABLERO.x - COLUMNA / 2 - 0.05 },
    { lenguaje: 'C++', material: 'aluminio', x: TABLERO.x + COLUMNA / 2 + 0.05 },
  ] as const;
  return [
    caja(
      'tablero',
      'distinto',
      [TABLERO.x, CHAPA, (TABLERO.desde + TABLERO.hasta) / 2],
      [TABLERO.ancho, TABLERO.alto, TABLERO.hasta - TABLERO.desde],
      'resina',
      APARTE,
    ),
    ...columnas.map(({ lenguaje, material, x }) =>
      placa(`cabeza-${lenguaje}`, 'distinto', [x, encima, TABLERO.desde + 0.85], {
        renglones: [lenguaje],
        cuerpo: 1.3,
        mide: [COLUMNA, 1.5],
        grosor: 0.2,
        material,
      }),
    ),
    ...DISTINTOS.flatMap(({ id, programa, enC, enCpp }, i) => {
      const pieza = `distinto/${id}`;
      const z = TABLERO.desde + 1.75 + i * 3.58;
      const cuerpo = 1.29 - 0.015 * i;
      return [
        placa(
          `programa-${id}`,
          pieza,
          [TABLERO.x, encima, z + 0.85],
          { renglones: [programa], cuerpo, mide: [2 * COLUMNA + 0.1, 1.7] },
          luzSi(mira === pieza, 0.4),
        ),
        ...columnas.map(({ lenguaje, material, x }) =>
          placa(
            `sale-${id}-${lenguaje}`,
            pieza,
            [x, encima, z + 2.6],
            {
              renglones: [lenguaje === 'C' ? enC : enCpp],
              cuerpo,
              mide: [COLUMNA, 1.7],
              material,
            },
            luzSi(mira === pieza),
          ),
        ),
      ];
    }),
  ];
}

const todo = (estado: Estado): readonly Solido[] => [
  ...chapas(estado),
  ...tarjetas([...FILAS.solosEnC, ...FILAS.comunes, ...FILAS.solosEnCpp], estado),
  ...etiquetas(estado),
  placa(
    'igual',
    'comun',
    [-9.4, CHAPA, 0.4],
    {
      renglones: ['igual en los dos'],
      cuerpo: 1.28,
      mide: [11.6, 1.9],
      material: 'carton',
      letra: 'interfaz',
    },
    luzSi(estado.mira === 'comun'),
  ),
  ...fronteras(estado),
  ...aLoComun(estado),
  ...distintos(estado),
];

/** La misma en todos los pasos: si se calculara en cada uno, la lámina daría saltos. */
const { metros, pose } = conCamara(todo(REPOSO), { grados: -7, altura: 54 });

export const montaje = (estado: Estado): Montaje => ({ metros, pose, solidos: todo(estado) });

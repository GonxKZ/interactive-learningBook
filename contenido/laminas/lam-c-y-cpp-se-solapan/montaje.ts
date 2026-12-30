/**
 * Dos chapas encajadas por sus dientes. La de cobre es C y la de aluminio es C++. Detrás, lo que solo pisa cobre; delante,
 * lo que solo pisa aluminio, y en medio, lo que se apoya en las dos. En cada frontera hay un letrero del lenguaje que
 * empieza o que acaba ahí, y es donde contesta su compilador cuando un programa no puede pasar. Las flechas llevan a lo
 * común, cambiando el programa.
 *
 * A la derecha hay un tablero oscuro: ahí lo que se escribe vale en los dos y no hace lo mismo.
 *
 * En un caso, lo común deja el sitio a la mesa de pruebas (`mesa.ts`), y el programa del que se habla se va a ella.
 */
import type { EstadoDelPaso } from '#dominio/montaje/contrato.ts';
import { caja, conCamara, flecha, letra, pasosDe, tarjeta } from '#dominio/montaje/formas.ts';
import type { Mas, Tarjeta } from '#dominio/montaje/formas.ts';
import type { Montaje, Solido, V3 } from '#dominio/montaje/montaje.ts';
import { CASOS } from './casos.ts';
import type { Prueba } from './casos.ts';
import { anchoDe, mesaDePruebas, tonoDe } from './mesa.ts';

/** Los que se pueden llevar a lo común cambiándoles algo. */
type Llevado = 'molde' | 'typedef' | 'constexpr';
type Rechazado = 'solo-c/malloc' | 'solo-c/color' | 'solo-cpp/punto' | 'solo-cpp/const';
/** Lo que C23 trajo a lo común. */
type DeC23 = 'vacio' | 'constexpr';

export interface Estado {
  readonly mira?: string;
  /** El programa al que está contestando el compilador del otro lenguaje. */
  readonly rechaza?: Rechazado;
  /** Los que todavía no están en lo común. */
  readonly faltan: readonly Llevado[];
  /** De los que ya están, las flechas que cuentan de dónde salen. */
  readonly flechas: readonly Llevado[];
  /** Los que siguen donde estaban antes de C23. */
  readonly antes?: readonly DeC23[];
  /** Lo que hay en la mesa de pruebas, que ocupa el sitio de lo común. */
  readonly prueba?: Prueba;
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
    { mira: 'comun/vacio', antes: ['vacio', 'constexpr'], ...TODO_PUESTO },
    { mira: 'comun/vacio', antes: ['constexpr'], ...TODO_PUESTO },
    { mira: 'comun/constexpr', ...TODO_PUESTO },
    { mira: 'solo-c/color', rechaza: 'solo-c/color', ...TODO_PUESTO },
  ],
  ...Object.fromEntries(
    Object.entries(CASOS).map(([caso, pruebas]) => [
      caso,
      pruebas.map((prueba) => ({ mira: prueba.mira, prueba, ...TODO_PUESTO })),
    ]),
  ),
}) satisfies EstadoDelPaso<Estado>;

/* Las dos chapas ----------------------------------------------------------------------------------- */

const CHAPA = 0.6;
const ANCHO = 32;
/** De detrás adelante: acaba lo de C, empieza y acaba lo común, y acaba lo de C++. */
const Z = { detras: -15.8, entraCpp: -8.5, acabaC: 8.7, delante: 13.4 } as const;
/** De cada diente al siguiente hay uno de la otra. */
const DIENTES = 6;

const luzSi = (cierto: boolean, cuanta = 1): number => (cierto ? cuanta : 0);
const APARTE: Mas = { aparte: [0, 1.1, 0], turno: 0.2 };
const suPadre = (pieza: string): string => pieza.slice(0, pieza.indexOf('/'));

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
  return caja(id, pieza, en, [ancho, grosor, fondo], material, {
    ...APARTE,
    tono: tonoDe(material),
    luz,
    impresos,
  });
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

/** Cuanto más cerca está una fila, menor es su letra. Así en la pantalla miden lo mismo, y se leen todas o ninguna. */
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
      z: -4,
      fondo: 3.2,
      cuerpo: 1.31,
      programas: [{ id: 'comun/molde', renglones: ['int *p =', '(int *)malloc(8);'], x: -9.25, ancho: 12.7 }],
    },
    {
      z: -0.73,
      fondo: 2.95,
      cuerpo: 1.24,
      programas: [
        { id: 'comun/cabecera', renglones: ['#ifdef __cplusplus', 'extern "C"'], x: -9.25, ancho: 12.7 },
      ],
    },
    {
      z: 2.35,
      fondo: 2.8,
      cuerpo: 1.19,
      programas: [
        { id: 'comun/vacio', renglones: ['int f();', ''], x: -12.4, ancho: 6.4 },
        { id: 'comun/constexpr', renglones: ['constexpr', 'int N = 4;'], x: -2.4, ancho: 7.6 },
      ],
    },
    {
      z: 5.28,
      fondo: 2.65,
      cuerpo: 1.12,
      programas: [
        { id: 'comun/typedef', renglones: ['typedef struct', 'punto {…} punto;'], x: -9.8, ancho: 11.6 },
      ],
    },
  ],
  solosEnCpp: [
    {
      z: 11.05,
      fondo: 3.7,
      cuerpo: 1.1,
      programas: [
        { id: 'solo-cpp/punto', renglones: ['punto p;'], x: -12.35, ancho: 6.1 },
        { id: 'solo-cpp/const', renglones: ['const int N = 4;', 'int t[N];'], x: -3.15, ancho: 11.5 },
        { id: 'solo-cpp/dos', renglones: ['int f(int);', 'double f(double);'], x: 9.2, ancho: 12.4 },
      ],
    },
  ],
} as const satisfies Readonly<Record<string, readonly Fila[]>>;

/** Dónde estaba antes de C23 lo que hoy es común: uno en el tablero oscuro y el otro solo en C++. */
const ANTES = {
  'comun/vacio': { en: [6, 0.8, -4.95], renglones: ['int f();'], cuerpo: 1.3, mide: [7.6, 1.5] },
  'comun/constexpr': {
    en: [-3.15, 1, 11.05],
    renglones: ['constexpr', 'int N = 4;'],
    cuerpo: 1.1,
    mide: [11.5, 3.7],
  },
} as const satisfies Readonly<Record<string, Placa & { en: V3 }>>;

const sigueAntes = ({ antes = [] }: Estado, id: string): id is keyof typeof ANTES =>
  antes.some((uno) => id === `comun/${uno}`);

const tarjetas = (filas: readonly Fila[], estado: Estado): readonly Solido[] =>
  filas.flatMap(({ z, fondo, cuerpo, programas }) =>
    programas.map(({ id, renglones, x, ancho }) => {
      const { mira, faltan, prueba } = estado;
      const luz = luzSi(mira === id);
      // El que se ha ido a la mesa deja su sitio marcado, y el que todavía no ha llegado, también.
      if (prueba?.de === id)
        return caja(`sitio-${id}`, suPadre(id), [x, CHAPA, z], [ancho, 0.06, fondo], 'carton');
      if (faltan.some((uno) => id === `comun/${uno}`))
        return caja(id, id, [x, CHAPA, z], [ancho, 0.06, fondo], 'carton');
      if (sigueAntes(estado, id)) {
        const { en, ...que } = ANTES[id];
        return placa(id, id, en, { ...que, grosor: 0.4 }, luz);
      }
      return placa(
        id,
        // Si en la mesa se está hablando de ella, la cámara tiene que ir a la mesa.
        prueba?.mira === id ? suPadre(id) : id,
        [x, CHAPA, z],
        { renglones, cuerpo, mide: [ancho, fondo], grosor: 0.4 },
        luz,
      );
    }),
  );

/** Lo que llegó a C con C23. */
const etiquetas = (estado: Estado): readonly Solido[] =>
  (
    [
      ['vacio', [-13.5, 1, 3.05], 1.25],
      ['constexpr', [-7.6, CHAPA, 2.35], 1.9],
    ] as const
  ).flatMap(([cual, en, fondo]) => {
    const id = `comun/${cual}`;
    return sigueAntes(estado, id) || estado.faltan.some((uno) => uno === cual)
      ? []
      : [
          placa(
            `c23-${cual}`,
            id,
            en,
            {
              renglones: ['C23'],
              cuerpo: cual === 'vacio' ? 1.12 : 1.25,
              mide: [2.7, fondo],
              material: 'oro',
            },
            luzSi(estado.mira === id, 0.6),
          ),
        ];
  });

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
  { id: 'acaba', dice: 'aquí acaba C', material: 'cobre', z: 7.75, cuerpo: 1.12 },
] as const;

const fronteras = ({ rechaza }: Estado): readonly Solido[] =>
  FRONTERAS.map(({ id, dice, material, z, cuerpo: suyo }) => {
    const rechazo = rechaza === undefined ? undefined : RECHAZOS[rechaza];
    const habla = rechazo?.frontera === id ? rechazo : undefined;
    const renglones = habla?.dice ?? [dice];
    // En dos renglones, un poco menor, para que quepa entre una fila y la otra.
    const cuerpo = renglones.length === 1 ? suyo : 1.33;
    const ancho =
      habla === undefined ? 12.4 : 1.2 * Math.max(...renglones.map((uno) => anchoDe(uno, cuerpo))) + 1;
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

/** Cada punta se queda a medio paso de su tarjeta, para no taparle la letra. */
const FLECHAS = [
  { cual: 'molde', de: [-11.3, -8.9], a: [-10, -6.1] },
  { cual: 'typedef', de: [-12.3, 9.2], a: [-10.6, 7.1] },
  { cual: 'constexpr', de: [-1.6, 9.2], a: [-1.2, 4.25] },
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

const TABLERO = { desde: 2, hasta: 15.6, detras: -5.8, delante: 6.6, alto: 0.2 } as const;
const HUECO = 0.12;
const FONDO_DEL_RENGLON = 1.66;

interface Distinto {
  readonly id: string;
  readonly programa: string;
  readonly enC: string;
  readonly enCpp: string;
}
/** Arriba, los que dan otro número, y debajo, los que hacen otra cosa. */
const DISTINTOS: readonly { readonly delResultado: number; readonly filas: readonly Distinto[] }[] = [
  {
    delResultado: 2.55,
    filas: [
      { id: 'letra', programa: "sizeof('a')", enC: '4', enCpp: '1' },
      { id: 'mesa', programa: 'sizeof(mesa)', enC: '396', enCpp: '4' },
      { id: 'abs', programa: 'abs(-2.5)', enC: '2', enCpp: '2.5' },
    ],
  },
  {
    delResultado: 4.45,
    filas: [
      { id: 'const', programa: 'const', enC: 'extern', enCpp: 'static' },
      { id: 'return', programa: 'f() { }', enC: 'vuelve', enCpp: 'sigue' },
      { id: 'inline', programa: 'inline', enC: 'falta', enCpp: 'está' },
    ],
  },
];

function distintos({ mira, prueba }: Estado): readonly Solido[] {
  const encima = CHAPA + TABLERO.alto;
  const izquierda = TABLERO.desde + HUECO;
  const derecha = TABLERO.hasta - HUECO;
  /** Dónde caen las tres casillas de una fila, y lo que mide cada una. */
  const casillas = (delResultado: number) => {
    const enCpp = derecha - delResultado / 2;
    const enC = enCpp - delResultado - HUECO;
    const ancho = enC - delResultado / 2 - HUECO - izquierda;
    return { enC, enCpp, programa: izquierda + ancho / 2, ancho };
  };
  const zDe = (cual: number): number =>
    TABLERO.detras + 1.6 + 2 * HUECO + FONDO_DEL_RENGLON / 2 + cual * (FONDO_DEL_RENGLON + HUECO);
  const cabeza = casillas(2.55);
  return [
    caja(
      'tablero',
      'distinto',
      [(TABLERO.desde + TABLERO.hasta) / 2, CHAPA, (TABLERO.detras + TABLERO.delante) / 2],
      [TABLERO.hasta - TABLERO.desde, TABLERO.alto, TABLERO.delante - TABLERO.detras],
      'resina',
      APARTE,
    ),
    ...(
      [
        ['C', 'cobre', cabeza.enC],
        ['C++', 'aluminio', cabeza.enCpp],
      ] as const
    ).map(([lenguaje, material, x]) =>
      placa(`cabeza-${lenguaje}`, 'distinto', [x, encima, TABLERO.detras + HUECO + 0.8], {
        renglones: [lenguaje],
        cuerpo: 1.3,
        mide: [2.55, 1.6],
        grosor: 0.2,
        material,
      }),
    ),
    ...DISTINTOS.flatMap(({ delResultado, filas }, grupo) =>
      filas.flatMap(({ id, programa, enC, enCpp }, i) => {
        const suya = `distinto/${id}`;
        // Si en la mesa se está hablando de ella, la cámara tiene que ir a la mesa.
        const pieza = prueba?.mira === suya ? 'distinto' : suya;
        const z = zDe(grupo * 3 + i);
        const cuerpo = 1.3 - 0.03 * (grupo * 3 + i);
        const { ancho, ...sitios } = casillas(delResultado);
        // Con otro programa en la mesa, lo que dice la fila no es lo que sale ahí, y se apaga.
        const luz = luzSi(mira === suya && (prueba === undefined || prueba.de === suya));
        return [
          prueba?.de === suya
            ? caja(
                `sitio-${suya}`,
                'distinto',
                [sitios.programa, encima, z],
                [ancho, 0.06, FONDO_DEL_RENGLON],
                'carton',
              )
            : placa(
                suya,
                pieza,
                [sitios.programa, encima, z],
                { renglones: [programa], cuerpo, mide: [ancho, FONDO_DEL_RENGLON] },
                0.4 * luz,
              ),
          placa(
            `sale-${id}-c`,
            pieza,
            [sitios.enC, encima, z],
            { renglones: [enC], cuerpo, mide: [delResultado, FONDO_DEL_RENGLON], material: 'cobre' },
            luz,
          ),
          placa(
            `sale-${id}-cpp`,
            pieza,
            [sitios.enCpp, encima, z],
            { renglones: [enCpp], cuerpo, mide: [delResultado, FONDO_DEL_RENGLON], material: 'aluminio' },
            luz,
          ),
        ];
      }),
    ),
  ];
}

/** El letrero de lo común, al lado de los dos primeros programas. */
const igual = ({ mira }: Estado): Solido =>
  caja('igual', 'comun', [-0.65, CHAPA, -2.42], [4, 0.3, 6.35], 'carton', {
    ...APARTE,
    luz: luzSi(mira === 'comun'),
    impresos: ['igual', 'en los', 'dos'].map((texto, i) =>
      letra(texto, 1.3, [0, (i - 1) * 1.6], { letra: 'interfaz' }),
    ),
  });

const todo = (estado: Estado): readonly Solido[] => [
  ...chapas(estado),
  ...tarjetas([...FILAS.solosEnC, ...FILAS.solosEnCpp], estado),
  ...fronteras(estado),
  ...distintos(estado),
  ...(estado.prueba === undefined
    ? [...tarjetas(FILAS.comunes, estado), ...etiquetas(estado), igual(estado), ...aLoComun(estado)]
    : mesaDePruebas(estado.prueba)),
];

/** La misma en todos los pasos: si se calculara en cada uno, la lámina daría saltos. */
const { metros, pose } = conCamara(todo(REPOSO), { grados: -7, altura: 54 });

export const montaje = (estado: Estado): Montaje => ({ metros, pose, solidos: todo(estado) });

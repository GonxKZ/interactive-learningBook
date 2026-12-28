/**
 * `a() + b() * c()`, con `a()` = 2, `b()` = 3 y `c()` = 4. En medio está el árbol, que es siempre el mismo, y en su
 * esquina, las dos casillas en las que un número espera a que vuelva otra llamada. A la izquierda, los seis órdenes, cada
 * uno una escalera: se llama primero a quien está en el peldaño de abajo. La que se cuenta se coge y se pone delante del
 * árbol. A la derecha, `i = i++ + 1`, con la caja de `i`.
 *
 * Las casillas y la caja están donde se ven mirando cualquier nodo del árbol, porque cambian a la vez que él.
 */
import type { EstadoDelPaso } from '#dominio/montaje/contrato.ts';
import {
  bandeja,
  caja,
  celdas,
  conCamara,
  enCuesta,
  enFila,
  flecha,
  pasosDe,
  tarjeta,
} from '#dominio/montaje/formas.ts';
import type { Montaje, Solido, V3 } from '#dominio/montaje/montaje.ts';

type Funcion = 'a' | 'b' | 'c';
const FUNCIONES = ['a', 'b', 'c'] as const;
const ORDENES = {
  abc: ['a', 'b', 'c'],
  acb: ['a', 'c', 'b'],
  bac: ['b', 'a', 'c'],
  bca: ['b', 'c', 'a'],
  cab: ['c', 'a', 'b'],
  cba: ['c', 'b', 'a'],
} as const satisfies Readonly<Record<string, readonly Funcion[]>>;
export type Orden = keyof typeof ORDENES;
export const LOS_SEIS = ['abc', 'acb', 'bac', 'bca', 'cab', 'cba'] as const satisfies readonly Orden[];

/** Los tres pasos de `i = i++ + 1`, en el orden en que se hacen. */
type Paso = 'leer' | 'sumar' | 'guardar';
const COMO_SE_DECIDIO = ['leer', 'sumar', 'guardar'] as const satisfies readonly Paso[];
const AL_REVES = ['leer', 'guardar', 'sumar'] as const satisfies readonly Paso[];

export interface Estado {
  /** El orden que se cuenta. Su escalera está delante del árbol. */
  readonly orden: Orden | null;
  readonly quien?: string;
  /** A cuántas funciones se ha llamado ya. */
  readonly llamadas: number;
  /** Lo que lleva escrito cada una: lo que ha devuelto o lo que haya leído. */
  readonly dice: Readonly<Partial<Record<Funcion, string>>>;
  readonly producto?: number;
  readonly suma?: number;
  /** El producto tiene uno de sus dos números y le falta el otro. */
  readonly espera?: boolean;
  /** Lo que está guardado mientras se llama a otra función. */
  readonly guardados: readonly [number | null, number | null];
  readonly regla?: 'operandos' | 'enteras';
  readonly i: number;
  /** Lo que se suma en `i = i++ + 1`. */
  readonly cuanto: number;
  readonly pasos: readonly Paso[];
  /** Cuántos de esos pasos se han dado ya. */
  readonly dados: number;
}

const EN_CERO: Estado = {
  orden: null,
  llamadas: 0,
  dice: {},
  guardados: [null, null],
  i: 1,
  cuanto: 1,
  pasos: COMO_SE_DECIDIO,
  dados: 0,
};

type Valores = Readonly<Record<Funcion, number>>;
const VALE: Valores = { a: 2, b: 3, c: 4 };

/** Lo que devuelve cada una si las tres hacen `return ++i;`, con `i` empezando en 1. */
const contando = (orden: Orden): Valores => {
  const lugar = (cual: Funcion): number => ORDENES[orden].findIndex((una) => una === cual) + 2;
  return { a: lugar('a'), b: lugar('b'), c: lugar('c') };
};

type Numero = Funcion | 'producto';

/**
 * Lo que pasa al llamar en un orden. La multiplicación y la suma se hacen en cuanto tienen sus dos números, y lo que ya
 * está calculado y aún no se ha usado espera en una casilla mientras se ejecuta otra función.
 */
export function alLlamar(orden: Orden, vale: Valores = VALE, cuentan = false): readonly Estado[] {
  let ahora: Estado = { ...EN_CERO, orden };
  const pasos = [ahora];
  const cuanto = (cual: Numero): number => (cual === 'producto' ? vale.b * vale.c : vale[cual]);
  let sinUsar: readonly Numero[] = [];
  let casillas: readonly [Numero | null, Numero | null] = [null, null];
  const guardar = (cuales: readonly Numero[]): void => {
    const [una, otra] = casillas.map((cual) => (cual !== null && cuales.includes(cual) ? cual : null));
    const nuevos = cuales.filter((cual) => cual !== una && cual !== otra);
    const primera = una ?? nuevos.shift() ?? null;
    casillas = [primera, otra ?? nuevos.shift() ?? null];
  };
  const anotar = (cambio: Partial<Estado>): void => {
    const [una, otra] = casillas;
    ahora = {
      ...ahora,
      ...cambio,
      guardados: [una === null ? null : cuanto(una), otra === null ? null : cuanto(otra)],
    };
    pasos.push(ahora);
  };
  for (const [antes, cual] of ORDENES[orden].entries()) {
    guardar(sinUsar);
    sinUsar = [...sinUsar, cual];
    anotar({
      llamadas: antes + 1,
      dice: { ...ahora.dice, [cual]: String(vale[cual]) },
      espera: cual !== 'a' || ahora.espera === true,
      ...(cuentan ? { i: antes + 2 } : {}),
    });
    if (ahora.producto === undefined && sinUsar.includes('b') && sinUsar.includes('c')) {
      sinUsar = [...sinUsar.filter((una) => una === 'a'), 'producto'];
      guardar(sinUsar.filter((una) => una === 'a'));
      anotar({ producto: vale.b * vale.c, espera: false });
    }
  }
  guardar([]);
  anotar({ suma: vale.a + vale.b * vale.c });
  return pasos;
}

const todoEl = (orden: Orden, quien: string): Estado => ({
  ...EN_CERO,
  orden,
  quien,
  llamadas: 3,
  dice: { a: '2', b: '3', c: '4' },
});
const CON_LAS_CUENTAS = { producto: 12, suma: 14 } as const;
export const REPOSO: Estado = {
  ...EN_CERO,
  orden: 'abc',
  llamadas: 3,
  dice: { a: '2', b: '3', c: '4' },
  ...CON_LAS_CUENTAS,
};

/** `i = i++ + cuanto`: leer apunta un 1, el `++` escribe un 2 y el `=`, lo apuntado más `cuanto`. */
function losDosCambios(cuanto: number, pasos: readonly Paso[]): readonly Estado[] {
  const escribe = { leer: 1, sumar: 2, guardar: 1 + cuanto } as const;
  return pasos.map((cual, antes) => ({ ...EN_CERO, cuanto, pasos, dados: antes + 1, i: escribe[cual] }));
}

/** `a()` y `b()` suman 1 a la misma `i`, y `b()` empieza con `a()` a medias. */
const MEZCLADAS: readonly Estado[] = [
  { ...EN_CERO, dice: { a: 'lee 1' } },
  { ...EN_CERO, dice: { a: 'lee 1', b: 'lee 1' } },
  { ...EN_CERO, dice: { a: '2', b: 'lee 1' }, i: 2 },
  { ...EN_CERO, dice: { a: '2', b: '2' }, i: 2, regla: 'enteras' },
];

/** En el orden en que se leen, y `b()` lanza una excepción en vez de devolver. */
function siFalla(): readonly Estado[] {
  const [puesta = EN_CERO, conA = EN_CERO] = alLlamar('abc');
  const falla: Estado = { ...conA, llamadas: 2, dice: { a: '2', b: 'lanza' }, guardados: [2, null] };
  return [puesta, conA, falla, { ...falla, dice: { b: 'lanza' }, guardados: [null, null] }];
}

export const PASOS: Readonly<Record<string, readonly Estado[]>> = {
  'los-dos-compiladores': [
    EN_CERO,
    todoEl('cba', 'GCC'),
    { ...todoEl('cba', 'GCC'), ...CON_LAS_CUENTAS, regla: 'operandos' },
    todoEl('abc', 'Clang'),
    { ...todoEl('abc', 'Clang'), ...CON_LAS_CUENTAS, regla: 'operandos' },
  ],
  'uno-en-medio': alLlamar('bac'),
  'como-se-lee': alLlamar('abc'),
  'el-producto-al-reves': alLlamar('acb'),
  'el-producto-antes': alLlamar('bca'),
  'uno-en-medio-al-reves': alLlamar('cab'),
  'de-derecha-a-izquierda': alLlamar('cba'),
  'cada-una-suma-uno': alLlamar('abc', contando('abc'), true),
  'cada-una-suma-uno-con-a-en-medio': alLlamar('bac', contando('bac'), true),
  'cada-una-suma-uno-al-reves': alLlamar('cba', contando('cba'), true),
  'si-se-mezclaran': MEZCLADAS,
  'b-lanza': siFalla(),
  'dos-cambios': losDosCambios(1, COMO_SE_DECIDIO),
  'con-un-cinco': losDosCambios(5, COMO_SE_DECIDIO),
  'el-cinco-al-reves': losDosCambios(5, AL_REVES),
};
export const estadoDelPaso = pasosDe(PASOS) satisfies EstadoDelPaso<Estado>;

const SUELO = 0.4;
const GROSOR = 0.5;

/** Dónde va cada nodo: las hojas delante, y cada operación detrás y por encima de sus dos operandos. */
const SITIO = {
  a: [-5.4, SUELO, -1],
  b: [0, SUELO, -1],
  c: [5.4, SUELO, -1],
  producto: [2.7, 2.3, -3.8],
  suma: [-1.35, 4.2, -6.4],
} as const satisfies Readonly<Record<string, V3>>;
type Nodo = keyof typeof SITIO;

function arbol({ dice, producto, suma, espera = false }: Estado): readonly Solido[] {
  const sube = { aparte: [0, 2, 0], turno: 0 } as const;
  const operacion = (nodo: 'suma' | 'producto', signo: string, vale: number | undefined): Solido =>
    tarjeta(
      `nodo-${nodo}`,
      `arbol/${nodo}`,
      SITIO[nodo],
      {
        renglones: [vale === undefined ? signo : `${signo}  ${String(vale)}`],
        cuerpo: 1.6,
        ancho: 5.2,
        fondo: 2.5,
        grosor: GROSOR,
        material: 'cobre',
      },
      { ...sube, luz: vale !== undefined ? 1 : espera && nodo === 'producto' ? 0.35 : 0 },
    );
  /** Sale de detrás del hijo y entra por debajo del padre, para no cruzar lo que llevan escrito. */
  const une = (de: Nodo, a: 'suma' | 'producto', corre: number, haPasado: boolean): readonly Solido[] => {
    const [x, y, z] = SITIO[de];
    const [padreX, padreY, padreZ] = SITIO[a];
    // Apagado se ve igual, porque el árbol está siempre: lo que cambia es si por él ha pasado ya un número.
    return flecha(
      `hilo-${de}`,
      `arbol/${de}`,
      [x, y + GROSOR, z - 1],
      [padreX + corre, padreY, padreZ + 0.6],
      { arco: 0.2 },
      { ...sube, luz: haPasado ? 1 : 0 },
    );
  };
  const postes = (['suma', 'producto'] as const).map((nodo) => {
    const [x, y, z] = SITIO[nodo];
    return caja(`poste-${nodo}`, `arbol/${nodo}`, [x, SUELO, z], [0.3, y - SUELO, 0.3], 'aluminio');
  });
  const devuelve = (cual: Funcion): boolean => /^\d+$/u.test(dice[cual] ?? '');
  const hojas = FUNCIONES.map((cual) => {
    const suyo = dice[cual];
    return tarjeta(
      `nodo-${cual}`,
      `arbol/${cual}`,
      SITIO[cual],
      {
        // Lo que no es un número es más largo, y para que se lea va sin los paréntesis.
        renglones: [
          suyo === undefined ? `${cual}()` : devuelve(cual) ? `${cual}()  ${suyo}` : `${cual} ${suyo}`,
        ],
        cuerpo: suyo === undefined || devuelve(cual) ? 1.35 : 1.17,
        ancho: 5.1,
        fondo: 2.3,
        grosor: GROSOR,
      },
      { luz: devuelve(cual) ? 1 : suyo === undefined ? 0 : 0.45 },
    );
  });
  return [
    bandeja('bandeja-del-arbol', 'arbol', [...hojas, ...postes], { margen: 0.6, grosor: SUELO }),
    ...postes,
    ...hojas,
    operacion('producto', '*', producto),
    operacion('suma', '+', suma),
    ...une('b', 'producto', -1.4, devuelve('b')),
    ...une('c', 'producto', 1.4, devuelve('c')),
    ...une('a', 'suma', -1.4, devuelve('a')),
    ...une('producto', 'suma', 1.4, producto !== undefined),
  ];
}

/** Lo que se echa hacia atrás un letrero, en grados. De pie, su cara queda a la sombra. */
const ECHADO = 35;
const [SUBIENDO, ATRAS] = [Math.sin((ECHADO * Math.PI) / 180), Math.cos((ECHADO * Math.PI) / 180)];
const TABLA = 0.4;

/** Las dos reglas, como dos carteles en una tabla inclinada al fondo. */
const REGLAS = [
  ['operandos', ['los operandos,', 'antes que el resultado'], 4],
  ['enteras', ['cada llamada,', 'de una vez'], 0.25],
] as const;
const DEL_ESTANTE = -21.4;

function reglas({ regla }: Estado): readonly Solido[] {
  const z = -4.4;
  return [
    enCuesta(caja('pared', 'reglas', [DEL_ESTANTE, 0, z], [17.4, TABLA, 7.85], 'carton'), ECHADO),
    ...REGLAS.map(([cual, renglones, desde]) =>
      enCuesta(
        tarjeta(
          `regla-${cual}`,
          `reglas/${cual}`,
          [DEL_ESTANTE, desde * SUBIENDO + TABLA * ATRAS, z - desde * ATRAS + TABLA * SUBIENDO],
          { renglones, cuerpo: 1.32, ancho: 16.6, fondo: 3.6, grosor: 0.2, letra: 'interfaz' },
          // Al despiezar suben más que las escaleras de los órdenes, que si no las taparían.
          { luz: regla === cual ? 1 : 0, aparte: [0, 2.4, 0], turno: 0.3 },
        ),
        ECHADO,
      ),
    ),
  ];
}

const PELDANO: V3 = [1.95, 0.62, 2.1];
/** Delante del árbol: donde se pone la escalera que se cuenta. */
const DELANTE: V3 = [0, SUELO, 3.7];

/** Cada peldaño es una llamada, y se sube por ella. */
function ordenes({ orden, llamadas, quien }: Estado): readonly Solido[] {
  const huecos = LOS_SEIS.map((_, i): V3 => [DEL_ESTANTE + ((i % 3) - 1) * 6.5, SUELO, i < 3 ? -2.1 : 3.2]);
  const suyos = LOS_SEIS.flatMap((uno, i) => {
    const elegido = uno === orden;
    const [x, y, z] = elegido ? DELANTE : (huecos[i] ?? DELANTE);
    const mas = { aparte: [0, 1.6, 0], turno: 0.6 } as const;
    return [
      ...celdas(
        `orden-${uno}`,
        `ordenes/${uno}`,
        {
          celdas: ORDENES[uno].map((cual, lugar) => ({
            texto: cual,
            luz: elegido && lugar < llamadas ? 1 : 0,
          })),
          centro: [x, y, z],
          mide: PELDANO,
          cuerpo: 1.45,
          hueco: 0.04,
        },
        mas,
      ).map((peldano, lugar) =>
        peldano.forma === 'caja'
          ? { ...peldano, mide: [PELDANO[0], PELDANO[1] * (lugar + 1), PELDANO[2]] as const }
          : peldano,
      ),
      tarjeta(
        `quien-${uno}`,
        `ordenes/${uno}`,
        [x, y, z + 2.05],
        {
          renglones: [elegido && quien !== undefined ? quien : `${String(i + 1)}.º`],
          cuerpo: 1.3,
          ancho: 5.4,
          fondo: 1.75,
          grosor: 0.1,
          letra: 'interfaz',
        },
        { ...mas, luz: elegido && quien !== undefined ? 0.7 : 0 },
      ),
    ];
  });
  return [
    caja('bandeja-de-los-ordenes', 'ordenes', [DEL_ESTANTE, 0, 1.2], [20.4, SUELO, 10.2], 'carton'),
    caja('delante-del-arbol', 'ordenes', [DELANTE[0], 0, 4.3], [8.4, SUELO, 5], 'carton'),
    ...suyos,
  ];
}

/** En la esquina del árbol, detrás de `a()` y a la izquierda de la raíz. */
const CASILLAS = [
  ['rbx', -7.2],
  ['rbp', -4.2],
] as const;
const DE_LAS_CASILLAS = -8.6;

/** Donde esperan los números que ya están calculados mientras se ejecuta otra función. */
function registros({ guardados }: Estado): readonly Solido[] {
  return [
    caja('bandeja-de-los-registros', 'registros', [DE_LAS_CASILLAS, SUELO, -5.7], [7.2, 0.2, 6.2], 'silicio'),
    ...CASILLAS.map(([cual, z], i) => {
      const numero = guardados[i] ?? null;
      return tarjeta(
        `casilla-${cual}`,
        `registros/${cual}`,
        [DE_LAS_CASILLAS, SUELO + 0.2, z],
        {
          renglones: [numero === null ? cual : `${cual} ${String(numero)}`],
          cuerpo: 1.7,
          ancho: 6.7,
          fondo: 2.5,
          grosor: numero === null ? 0.15 : 0.9,
        },
        { aparte: [0, 1.6, 0], turno: 0.5, luz: numero === null ? 0 : 1 },
      );
    }),
  ];
}

const DE_LA_ASIGNACION = 18.7;
/** A la izquierda de su bandeja, para que se vea desde `a()`. */
const DE_LA_CAJA = 15.2;
const LO_QUE_HACE = {
  leer: () => 'leer i',
  sumar: () => 'i = 1+1',
  guardar: (cuanto: number) => `i = 1+${String(cuanto)}`,
} as const satisfies Readonly<Record<Paso, (cuanto: number) => string>>;
const QUIEN_LO_HACE = { leer: '', sumar: '++', guardar: '=' } as const satisfies Readonly<
  Record<Paso, string>
>;

function asignacion({ pasos, dados, i, cuanto }: Estado): readonly Solido[] {
  const mas = { aparte: [0, 1.6, 0], turno: 0.8 } as const;
  const sitios = enFila(COMO_SE_DECIDIO.length, 5.9, [DE_LA_ASIGNACION, SUELO, -1.6], 'x');
  const enQue = (cual: Paso): number => pasos.indexOf(cual);
  const tarjetas = COMO_SE_DECIDIO.map((cual, lugar) => {
    const cuando = enQue(cual);
    return tarjeta(
      `asignar-${cual}`,
      `asignacion/${cual}`,
      sitios[lugar] ?? [0, 0, 0],
      {
        renglones: [`${String(cuando + 1)}.º ${QUIEN_LO_HACE[cual]}`.trim(), LO_QUE_HACE[cual](cuanto)],
        cuerpo: 1.25,
        ancho: 5.7,
        fondo: 3.8,
      },
      { ...mas, luz: cuando + 1 === dados ? 1 : cuando < dados ? 0.35 : 0 },
    );
  });
  const cajon = tarjeta(
    'la-i',
    'asignacion/i',
    [DE_LA_CAJA, SUELO, 3.6],
    { renglones: [`i  ${String(i)}`], cuerpo: 1.8, ancho: 6.8, fondo: 3, grosor: 1.2, material: 'cobre' },
    { ...mas, luz: i > 1 ? 1 : 0.15 },
  );
  const [x, y, z] = cajon.en;
  return [
    caja('bandeja-de-la-asignacion', 'asignacion', [DE_LA_ASIGNACION, 0, 1], [18.6, SUELO, 10.6], 'carton'),
    enCuesta(
      tarjeta('la-linea', 'asignacion', [DE_LA_ASIGNACION, 0, -4.8], {
        renglones: [`i = i++ + ${String(cuanto)}`],
        cuerpo: 1.6,
        ancho: 13.6,
        fondo: 3,
        grosor: 0.4,
      }),
      ECHADO,
    ),
    ...tarjetas,
    cajon,
    ...COMO_SE_DECIDIO.flatMap((cual, lugar) => {
      const [suX, suY, suZ] = sitios[lugar] ?? [0, 0, 0];
      const enLaTarjeta: V3 = [suX, suY + GROSOR, suZ + 1.4];
      const enLaCaja: V3 = [x + (lugar - 1) * 2, y + 1.2, z - 1.2];
      // Leer saca un valor de la caja; los otros dos lo meten.
      return flecha(
        `cambio-${cual}`,
        `asignacion/${cual}`,
        cual === 'leer' ? enLaCaja : enLaTarjeta,
        cual === 'leer' ? enLaTarjeta : enLaCaja,
        { tendida: enQue(cual) < dados, arco: 0.8 },
        mas,
      );
    }),
  ];
}

const solidosDe = (estado: Estado): readonly Solido[] => [
  ...arbol(estado),
  ...reglas(estado),
  ...ordenes(estado),
  ...registros(estado),
  ...asignacion(estado),
];

/** La misma en todos los pasos: si se calculara en cada uno, la lámina daría saltos. */
const MIRAR = { grados: -8, altura: 50 } as const;
const POSE = conCamara(solidosDe(REPOSO), MIRAR).pose;

export const montaje = (estado: Estado): Montaje => ({
  metros: 1e-2,
  pose: POSE,
  solidos: solidosDe(estado),
});

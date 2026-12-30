/**
 * Un tablero que se lee de izquierda a derecha. Arriba, los cuatro pasos que admite la norma. Debajo, dos renglones en los
 * que se convierte algo: cada ficha cae en la columna del paso que gasta y lleva el tipo y el valor que quedan. Delante,
 * una secuencia con una conversión propia en medio. A la derecha, la escalera de quién gana. Al elegir, el cartel de arriba
 * dice la llamada y hay otro en el peldaño del que se ha elegido.
 */
import type { EstadoDelPaso } from '#dominio/montaje/contrato.ts';
import { caja, conCamara, dePie, flecha, letra, pasosDe, tarjeta } from '#dominio/montaje/formas.ts';
import type { Mas } from '#dominio/montaje/formas.ts';
import type { Montaje, Solido } from '#dominio/montaje/montaje.ts';

type Fila = 'puntero' | 'letra';
type Paso = 1 | 2 | 3 | 4;

interface Conversion {
  readonly fila: Fila;
  /** Lo que se ha escrito en el programa, en dos renglones. */
  readonly escrito: readonly [string, string];
  /** Qué paso gasta cada ficha, y el tipo y el valor que quedan después. */
  readonly fichas: readonly (readonly [Paso, readonly string[]])[];
}

/** `Animal` está al principio de un `Perro`. `Motor` va detrás de los 4 bytes del `Casco` de una `Nave`. */
const CONVERSIONES = {
  'un-puntero': {
    fila: 'puntero',
    escrito: ['a =', 'perro;'],
    fichas: [
      [1, ['Perro*', '0x1000']],
      [2, ['Animal*', '0x1000']],
      [4, ['Animal const*', '0x1000']],
    ],
  },
  'la-segunda-base': {
    fila: 'puntero',
    escrito: ['m =', 'nave;'],
    fichas: [
      [1, ['Nave*', '0x1000']],
      [2, ['Motor*', '0x1004']],
    ],
  },
  'un-puntero-nulo': {
    fila: 'puntero',
    escrito: ['m =', 'ninguna;'],
    fichas: [
      [1, ['Nave*', '0']],
      [2, ['Motor*', '0']],
    ],
  },
  'quitar-un-const': {
    fila: 'puntero',
    escrito: ['p =', 'fijo;'],
    fichas: [
      [1, ['Animal', 'const*']],
      [4, ['Animal*', 'no se puede']],
    ],
  },
  'una-funcion': {
    fila: 'puntero',
    escrito: ['tarea =', 'f;'],
    fichas: [
      [1, ['void(*)()', 'noexcept']],
      [3, ['void(*)()']],
    ],
  },
  'texto-a-bool': {
    fila: 'puntero',
    escrito: ['anotar(', '"…")'],
    fichas: [
      [1, ['char', 'const*']],
      [2, ['bool', 'true']],
    ],
  },
  'texto-a-int': {
    fila: 'puntero',
    escrito: ['f(', '"hola")'],
    fichas: [
      [1, ['char', 'const*']],
      [2, ['int', 'no']],
    ],
  },
  'una-letra': {
    fila: 'letra',
    escrito: ['n =', 'letra;'],
    fichas: [
      [1, ['char', '65']],
      [2, ['double', '65.0']],
    ],
  },
  'un-tres-con-nueve': { fila: 'letra', escrito: ['n =', '3.9;'], fichas: [[2, ['int', '3']]] },
  'trescientos-en-un-byte': {
    fila: 'letra',
    escrito: ['n =', 'total;'],
    fichas: [
      [1, ['int', '300']],
      [2, ['uint8_t', '44']],
    ],
  },
  'un-float-justo': {
    fila: 'letra',
    escrito: ['f =', 'cifras;'],
    fichas: [
      [1, ['int', '16777217']],
      [2, ['float', '16777216']],
    ],
  },
  'un-bool': { fila: 'letra', escrito: ['b =', '0.4;'], fichas: [[2, ['bool', 'true']]] },
  'dia-a-int': { fila: 'letra', escrito: ['f(', 'dia)'], fichas: [[1, ['int', '7']]] },
  'dia-a-double': {
    fila: 'letra',
    escrito: ['f(', 'dia)'],
    fichas: [
      [1, ['int', '7']],
      [2, ['double', '7.0']],
    ],
  },
  'letra-a-int': {
    fila: 'letra',
    escrito: ['f(', 'letra)'],
    fichas: [
      [1, ['char', '65']],
      [2, ['int', '65']],
    ],
  },
  'letra-a-double': {
    fila: 'letra',
    escrito: ['f(', 'letra)'],
    fichas: [
      [1, ['char', '65']],
      [2, ['double', '65.0']],
    ],
  },
  'p-tal-cual': { fila: 'puntero', escrito: ['f(', 'p)'], fichas: [[1, ['int*', '0x1000']]] },
  'p-con-const': {
    fila: 'puntero',
    escrito: ['f(', 'p)'],
    fichas: [
      [1, ['int*', '0x1000']],
      [4, ['int const*', '0x1000']],
    ],
  },
  'p-con-volatile': {
    fila: 'puntero',
    escrito: ['f(', 'p)'],
    fichas: [
      [1, ['int*', '0x1000']],
      [4, ['int volatile*', '0x1000']],
    ],
  },
  'largo-a-int': {
    fila: 'letra',
    escrito: ['f(', 'largo)'],
    fichas: [
      [1, ['long', '7']],
      [2, ['int', '7']],
    ],
  },
  'largo-a-double': {
    fila: 'letra',
    escrito: ['f(', 'largo)'],
    fichas: [
      [1, ['long', '7']],
      [2, ['double', '7.0']],
    ],
  },
} as const satisfies Readonly<Record<string, Conversion>>;
export type NombreDeConversion = keyof typeof CONVERSIONES;
export const conversionDe = (cual: NombreDeConversion): Conversion => CONVERSIONES[cual];

/** Lo que lleva escrito cada tarjeta de una secuencia con una conversión propia. */
const PROPIAS = {
  'ida-y-vuelta': {
    antes: ['estándar', 'int a double'],
    // Son dos conversiones distintas: a una le llega lo de la izquierda, y de la otra sale lo de la derecha.
    tuya: ['la tuya', 'Celsius(double)', 'operator double'],
    despues: ['estándar', 'double a float'],
  },
  ida: {
    antes: ['int a double', '21.0'],
    tuya: ['Celsius(double)', 'grados = 21.0'],
    despues: ['nada', 'ya es Celsius'],
  },
  vuelta: {
    antes: ['nada', 'un Celsius'],
    tuya: ['operator double', '21.0'],
    despues: ['double a float', '21.0F'],
  },
  'dos-tuyas': {
    antes: ['a puntero', '"Carla"'],
    tuya: ['std::string(…)', 'un string'],
    despues: ['Nombre(string)', 'es otra: no'],
  },
  'con-explicit': {
    antes: ['int a double', '21.0'],
    tuya: ['explicit', 'no va sola'],
    despues: ['', ''],
  },
} as const satisfies Readonly<
  Record<string, Readonly<Record<'antes' | 'tuya' | 'despues', readonly string[]>>>
>;

/** El nombre de cada peldaño, un ejemplo y su cuerpo: los de detrás están más lejos y llevan la letra más grande. */
const RANGOS = [
  ['exacta', 'exacta', 'int a int', 1.66, 1.42],
  ['promocion', 'promoción', 'char a int', 1.53, 1.36],
  ['conversion', 'conversión', 'int a double', 1.42, 1.3],
  ['usuario', 'usuario', 'texto a string', 1.33, 1.22],
  ['puntos', 'f(...)', 'lo que sea', 1.3, 1.2],
] as const;
export type Rango = (typeof RANGOS)[number][0];

export interface Estado {
  /** Lo que se está convirtiendo en el tablero y cuántas fichas van. El otro renglón está entero. */
  readonly haciendo?: {
    readonly que: NombreDeConversion;
    readonly van: number;
    /** Los pasos en los que se ha dicho ya que no había nada que hacer. */
    readonly nada?: readonly Paso[];
  };
  readonly propia?: { readonly que: keyof typeof PROPIAS; readonly van: number };
  /** Las funciones que ya se han mirado, cada una en su peldaño, y cuál gana. */
  readonly eligen?: {
    readonly funciones: Readonly<Partial<Record<Rango, string>>>;
    readonly gana?: Rango | 'empate';
  };
}

const enElTablero = (
  que: NombreDeConversion,
  van: number,
  nada: readonly Paso[] = [],
): Pick<Estado, 'haciendo'> => ({ haciendo: { que, van, nada } });
/** Una ficha más en cada paso. */
const fichaAFicha = (que: NombreDeConversion): readonly Estado[] =>
  Array.from({ length: conversionDe(que).fichas.length }, (_, i) => enElTablero(que, i + 1));
const tarjetaATarjeta = (que: keyof typeof PROPIAS, cuantas: number): readonly Estado[] =>
  Array.from({ length: cuantas }, (_, i) => ({ propia: { que, van: i + 1 } }));

export const REPOSO: Estado = {};
export const PASOS: Readonly<Record<string, readonly Estado[]>> = {
  'un-puntero': [...fichaAFicha('un-puntero'), enElTablero('un-puntero', 3, [3])],
  'la-segunda-base': fichaAFicha('la-segunda-base'),
  'un-puntero-nulo': fichaAFicha('un-puntero-nulo'),
  'quitar-un-const': fichaAFicha('quitar-un-const'),
  'una-funcion': fichaAFicha('una-funcion'),
  'una-letra': [...fichaAFicha('una-letra'), enElTablero('una-letra', 2, [3, 4])],
  'un-tres-con-nueve': [0, 1].map((van) => enElTablero('un-tres-con-nueve', van, [1])),
  'trescientos-en-un-byte': fichaAFicha('trescientos-en-un-byte'),
  'un-float-justo': fichaAFicha('un-float-justo'),
  'un-bool': [0, 1].map((van) => enElTablero('un-bool', van, [1])),
  'un-numero': tarjetaATarjeta('ida', 3),
  'de-vuelta': tarjetaATarjeta('vuelta', 3),
  'dos-tuyas': tarjetaATarjeta('dos-tuyas', 3),
  'con-explicit': tarjetaATarjeta('con-explicit', 2),
  'una-exacta': [
    { ...enElTablero('dia-a-int', 1), eligen: { funciones: { exacta: 'f(int)' } } },
    {
      ...enElTablero('dia-a-double', 2),
      eligen: { funciones: { exacta: 'f(int)', conversion: 'f(double)' } },
    },
    {
      ...enElTablero('dia-a-int', 1),
      eligen: { funciones: { exacta: 'f(int)', conversion: 'f(double)' }, gana: 'exacta' },
    },
  ],
  'gana-la-promocion': [
    { ...enElTablero('letra-a-int', 2), eligen: { funciones: { promocion: 'f(int)' } } },
    {
      ...enElTablero('letra-a-double', 2),
      eligen: { funciones: { promocion: 'f(int)', conversion: 'f(double)' } },
    },
    {
      ...enElTablero('letra-a-int', 2),
      eligen: { funciones: { promocion: 'f(int)', conversion: 'f(double)' }, gana: 'promocion' },
    },
  ],
  'un-empate': [
    { ...enElTablero('largo-a-int', 2), eligen: { funciones: { conversion: 'f(int)' } } },
    { ...enElTablero('largo-a-double', 2), eligen: { funciones: { conversion: 'las dos' } } },
    { ...enElTablero('largo-a-double', 2), eligen: { funciones: { conversion: 'las dos' }, gana: 'empate' } },
  ],
  'dos-exactas': [
    { ...enElTablero('p-tal-cual', 1), eligen: { funciones: { exacta: 'f(int*)' } } },
    { ...enElTablero('p-con-const', 2), eligen: { funciones: { exacta: 'las dos' } } },
    { ...enElTablero('p-tal-cual', 1), eligen: { funciones: { exacta: 'f(int*)' }, gana: 'exacta' } },
  ],
  'const-o-volatile': [
    { ...enElTablero('p-con-const', 2), eligen: { funciones: { exacta: 'f(int const*)' } } },
    { ...enElTablero('p-con-volatile', 2), eligen: { funciones: { exacta: 'las dos' } } },
    { ...enElTablero('p-con-volatile', 2), eligen: { funciones: { exacta: 'las dos' }, gana: 'empate' } },
  ],
  'un-texto': [
    { ...enElTablero('texto-a-bool', 1), eligen: { funciones: {} } },
    { ...enElTablero('texto-a-bool', 2), eligen: { funciones: { conversion: 'anotar(bool)' } } },
    {
      ...enElTablero('texto-a-bool', 2),
      eligen: { funciones: { conversion: 'anotar(bool)', usuario: 'anotar(string)' } },
    },
    {
      ...enElTablero('texto-a-bool', 2),
      eligen: { funciones: { conversion: 'anotar(bool)', usuario: 'anotar(string)' }, gana: 'conversion' },
    },
  ],
  'solo-los-puntos': [
    { ...enElTablero('texto-a-int', 2), eligen: { funciones: {} } },
    { ...enElTablero('texto-a-int', 1), eligen: { funciones: { puntos: 'f(...)' }, gana: 'puntos' } },
  ],
};
export const estadoDelPaso = pasosDe(PASOS) satisfies EstadoDelPaso<Estado>;

const SUELO = 0.4;
const CUERPO = 1.39;
/** Las fichas de una fila llevan la misma letra, la que admite la más estrecha, y así se leen todas o ninguna. */
const DE_FILA = { puntero: 1.35, letra: CUERPO } as const satisfies Readonly<Record<Fila, number>>;
/** Las cabeceras están detrás, y al mirar la fila de más adelante tienen que leerse también en un teléfono. */
const DE_CABECERA = 1.72;
/** En una ficha, la letra es tan grande como deje el renglón más largo. */
const cuerpoQueCabe = (renglones: readonly string[], ancho: number, comoMucho: number): number =>
  Math.min(comoMucho, ancho / (0.5 * Math.max(1, ...renglones.map((texto) => texto.length))));
/** Las columnas del tablero: el rótulo y los cuatro pasos. Cada una mide lo que pide su nombre. */
const ANCHOS = [7.4, 8, 6.9, 9.8, 11.1] as const;
const LARGO = ANCHOS.reduce((suma, ancho) => suma + ancho, 0);
const IZQUIERDA = -27.1;
const DERECHA = IZQUIERDA + LARGO;
/** El centro de una columna. La 0 es la de los rótulos. */
const x = (columna: number): number =>
  IZQUIERDA + ANCHOS.slice(0, columna).reduce((suma, ancho) => suma + ancho, 0) + (ANCHOS[columna] ?? 0) / 2;
const anchoDeFicha = (paso: Paso): number => ANCHOS[paso] - 1.1;
const HONDO = 4.3;
const Z = { estandar: -6.6, puntero: -2.3, letra: 2, propia: 7.8 } as const;
const ESCALERA = { x: DERECHA + 6.1, ancho: 10.2 } as const;

/** Lo que se levanta al despiezar sube a la vez, y así nada tapa la letra de detrás. */
const SUBE: Mas = { aparte: [0, 1.6, 0], turno: 0.3 };

const PASOS_DE_LA_NORMA = [
  [1, 'categoria', 'categoría'],
  [2, 'valor', 'valor'],
  [3, 'excepciones', 'excepciones'],
  [4, 'calificacion', 'calificación'],
] as const;

const rotulo = (cual: 'estandar' | Fila, renglones: readonly string[]): Solido =>
  caja(`rotulo-${cual}`, cual, [x(0), SUELO + 0.2, Z[cual]], [ANCHOS[0] - 0.4, 0.4, HONDO - 0.5], 'resina', {
    ...SUBE,
    impresos: renglones.map((texto, i) =>
      cual === 'estandar'
        ? letra(texto, DE_CABECERA, [0, (i - 0.5) * 1.7], { letra: 'interfaz' })
        : letra(texto, DE_FILA[cual], [0, (i - 0.5) * 1.6]),
    ),
  });

/** Los pasos que ya se han gastado asoman por encima de los demás. */
function estandar({ haciendo }: Estado): readonly Solido[] {
  const gastados =
    haciendo === undefined
      ? []
      : conversionDe(haciendo.que)
          .fichas.slice(0, haciendo.van)
          .map(([paso]) => paso);
  const ultimo = gastados.at(-1);
  return [
    caja(
      'suelo-estandar',
      'estandar',
      [IZQUIERDA + LARGO / 2, 0, Z.puntero],
      [LARGO + 0.6, SUELO, 3 * HONDO + 0.6],
      'carton',
    ),
    rotulo('estandar', ['estándar', '4 pasos']),
    ...PASOS_DE_LA_NORMA.map(([paso, cual, nombre]) => {
      const gastado = gastados.includes(paso);
      return caja(
        `paso-${cual}`,
        `estandar/${cual}`,
        [x(paso), SUELO, Z.estandar],
        [ANCHOS[paso] - 0.3, gastado ? 1.1 : 0.6, HONDO - 0.5],
        'cobre',
        {
          ...SUBE,
          luz: gastado ? (paso === ultimo ? 1 : 0.45) : 0,
          impresos: [
            letra(String(paso), DE_CABECERA, [0, -0.85], { letra: 'interfaz' }),
            letra(nombre, DE_CABECERA, [0, 0.85], { letra: 'interfaz' }),
          ],
        },
      );
    }),
  ];
}

/** De qué pieza es la ficha que cae en cada columna. */
const PIEZA_DE = {
  puntero: { 1: 'puntero/leer', 2: 'puntero/base', 3: 'estandar/excepciones', 4: 'puntero/const' },
  letra: { 1: 'letra/leer', 2: 'letra/convertir', 3: 'letra', 4: 'letra' },
} as const satisfies Readonly<Record<Fila, Readonly<Record<Paso, string>>>>;
const DE_SIEMPRE = { puntero: 'un-puntero', letra: 'una-letra' } as const satisfies Readonly<
  Record<Fila, NombreDeConversion>
>;

function conversion(fila: Fila, { haciendo }: Estado): readonly Solido[] {
  const suya = haciendo !== undefined && conversionDe(haciendo.que).fila === fila ? haciendo : undefined;
  const { escrito, fichas } = conversionDe(suya?.que ?? DE_SIEMPRE[fila]);
  const puestas = fichas.slice(0, suya?.van ?? fichas.length);
  return [
    caja(`fila-${fila}`, fila, [IZQUIERDA + LARGO / 2, SUELO, Z[fila]], [LARGO, 0.2, HONDO - 0.2], 'carton', {
      tono: 0.2,
    }),
    rotulo(fila, escrito),
    ...PASOS_DE_LA_NORMA.flatMap(([paso]): readonly Solido[] => {
      const cual = puestas.findIndex(([suPaso]) => suPaso === paso);
      const puesta = puestas[cual];
      const antes = puestas[cual - 1]?.[0];
      const renglones = puesta?.[1] ?? (suya?.nada?.includes(paso) === true ? ['nada'] : []);
      const cuerpo = cuerpoQueCabe(renglones, anchoDeFicha(paso) - 0.4, DE_FILA[fila]);
      const alto = SUELO + 0.8;
      const izquierda = x(paso) - anchoDeFicha(paso) / 2;
      return [
        caja(
          `${fila}-casilla-${String(paso)}`,
          fila,
          [x(paso), SUELO + 0.2, Z[fila]],
          [ANCHOS[paso] - 0.7, 0.08, HONDO - 0.7],
          'estaño',
        ),
        caja(
          `${fila}-ficha-${String(paso)}`,
          PIEZA_DE[fila][paso],
          [x(paso), SUELO + 0.28, Z[fila]],
          [anchoDeFicha(paso), puesta === undefined ? 0.08 : 0.7, HONDO - 1.1],
          'papel',
          {
            ...SUBE,
            luz: suya !== undefined && cual >= 0 && cual === puestas.length - 1 ? 1 : 0,
            impresos: renglones.map((texto, j, todos) =>
              letra(texto, cuerpo, [0, 0.12 + (j - (todos.length - 1) / 2) * 1.5]),
            ),
          },
        ),
        ...flecha(
          `${fila}-hacia-${String(paso)}`,
          PIEZA_DE[fila][paso],
          puesta === undefined
            ? [izquierda, alto, Z[fila]]
            : [antes === undefined ? x(0) + 3 : x(antes) + anchoDeFicha(antes) / 2, alto, Z[fila]],
          [izquierda, alto, Z[fila]],
          { tendida: puesta !== undefined, arco: paso - (antes ?? 0) > 1 ? 1.8 : 0.7 },
          SUBE,
        ),
      ];
    }),
  ];
}

const DE_LA_TUYA = [
  { cual: 'antes', x: -21.2, ancho: 10.6 },
  { cual: 'tuya', x: -6.9, ancho: 13.4 },
  { cual: 'despues', x: 8.6, ancho: 12.8 },
] as const;

/** Lo que hay entre un renglón de la tarjeta de en medio y el siguiente. */
const ENTRE_NOMBRES = 1.6;

function propia({ propia: suya }: Estado): readonly Solido[] {
  const van = suya?.van ?? 3;
  const renglones = PROPIAS[suya?.que ?? 'ida-y-vuelta'];
  const altoDe = (cual: (typeof DE_LA_TUYA)[number]['cual']): number => (cual === 'tuya' ? 1.6 : 0.6);
  return [
    caja('suelo-propia', 'propia', [IZQUIERDA + LARGO / 2, 0, Z.propia], [LARGO + 0.6, SUELO, 6.4], 'carton'),
    ...DE_LA_TUYA.flatMap(({ cual, x: enX, ancho }, i): readonly Solido[] => {
      const puesta = i < van;
      const antes = DE_LA_TUYA[i - 1];
      return [
        tarjeta(
          `propia-${cual}`,
          `propia/${cual}`,
          [enX, SUELO, Z.propia],
          {
            renglones: puesta ? renglones[cual] : [''],
            cuerpo: CUERPO,
            ancho,
            fondo: 4,
            grosor: puesta ? altoDe(cual) : 0.15,
            material: cual === 'tuya' ? 'cobre' : 'papel',
          },
          { ...SUBE, luz: suya !== undefined && i === van - 1 ? 1 : 0 },
        ),
        ...(antes === undefined
          ? []
          : flecha(
              `propia-${antes.cual}-${cual}`,
              `propia/${cual}`,
              [
                antes.x + antes.ancho / 2 - 0.3,
                SUELO + altoDe(antes.cual),
                Z.propia + (i - 1) * ENTRE_NOMBRES,
              ],
              [enX - ancho / 2 + 0.3, SUELO + altoDe(cual), Z.propia + (i - 1) * ENTRE_NOMBRES],
              { tendida: puesta, arco: 0.8 },
              SUBE,
            )),
      ];
    }),
  ];
}

/** La escalera ocupa lo mismo de hondo que todo lo demás. */
const [ATRAS, DELANTE] = [Z.estandar - HONDO / 2 - 0.3, Z.propia + 3.2];
const HUELLA = (DELANTE - ATRAS) / RANGOS.length;
const altoDel = (peldano: number): number => (RANGOS.length - peldano) * 0.65;
const zDel = (peldano: number): number => ATRAS + (peldano + 0.5) * HUELLA;
const peldanoDe = (cual: Rango): number => RANGOS.findIndex(([suyo]) => suyo === cual);
const ALTO_DEL_CARTEL = 1.7;
/** La función se escribe tan grande como el nombre de su peldaño, si cabe. */
const cuerpoEnElPeldano = (funcion: string, delNombre: number): number =>
  Math.min(delNombre, (ESCALERA.ancho - 0.4) / (0.6 * Math.max(1, funcion.length)));

/** El peldaño más bajo de los que llevan solo conversiones del lenguaje. Si hay un empate, es ahí. */
const deLaNorma = (eligen: Estado['eligen']): Rango | undefined =>
  (['conversion', 'promocion', 'exacta'] as const).find((cual) => eligen?.funciones[cual] !== undefined);

/** El mejor, detrás y más alto. Al elegir, en cada peldaño está la función a la que se llega por él. */
function escalera({ eligen, haciendo }: Estado): readonly Solido[] {
  const gana = eligen?.gana === 'empate' ? deLaNorma(eligen) : eligen?.gana;
  const enQue = gana === undefined ? 0 : peldanoDe(gana);
  const llamada = haciendo === undefined ? '' : conversionDe(haciendo.que).escrito.join('');
  // Al elegir, la llamada sube, y sube más si quien gana está justo debajo y necesita ese sitio.
  const alzado = eligen === undefined ? 0 : gana === 'exacta' ? 1.7 * ALTO_DEL_CARTEL : ALTO_DEL_CARTEL + 0.1;
  return [
    caja(
      'suelo-rangos',
      'rangos',
      [ESCALERA.x, 0, (ATRAS + DELANTE) / 2],
      [ESCALERA.ancho + 0.8, SUELO, DELANTE - ATRAS],
      'carton',
    ),
    ...RANGOS.map(([cual, nombre, ejemplo, delNombre, delEjemplo], i) => {
      const funcion = eligen?.funciones[cual];
      return caja(
        `rango-${cual}`,
        `rangos/${cual}`,
        [ESCALERA.x, SUELO, zDel(i)],
        [ESCALERA.ancho, altoDel(i), HUELLA - 0.05],
        'aluminio',
        {
          tono: i % 2 === 0 ? 0 : -0.12,
          luz: eligen?.gana === cual ? 1 : funcion === undefined ? 0 : 0.4,
          aparte: [0, (RANGOS.length - i) * 0.4, 0],
          turno: 0,
          impresos: [
            letra(nombre, delNombre, [0, -0.35], { letra: 'interfaz' }),
            eligen === undefined
              ? letra(ejemplo, delEjemplo, [0, 1.15], { letra: 'interfaz' })
              : letra(funcion ?? '', cuerpoEnElPeldano(funcion ?? '', delNombre), [0, 1.15]),
          ],
        },
      );
    }),
    ...[-4, 4].map((lado) =>
      caja(
        `poste-${lado < 0 ? 'izquierdo' : 'derecho'}`,
        'rangos',
        [ESCALERA.x + lado, 0, ATRAS - 0.2],
        [0.3, SUELO + altoDel(0) + alzado + 0.3, 0.3],
        'aluminio',
      ),
    ),
    dePie(
      'cartel',
      'rangos',
      [ESCALERA.x, SUELO + altoDel(0) + alzado, ATRAS + 0.05],
      [9, ALTO_DEL_CARTEL, 0.25],
      'cobre',
      {
        renglones: [eligen === undefined ? 'la mejor' : llamada],
        cuerpo: eligen === undefined ? 1.35 : 1.3,
        letra: eligen === undefined ? 'interfaz' : 'codigo',
        echada: 25,
        aparte: [0, RANGOS.length * 0.4, 0],
        turno: 0,
      },
    ),
    // Por encima del que gana no hay ninguna función, y el cartel puede tapar un poco ese peldaño.
    dePie(
      'gana',
      'rangos',
      [ESCALERA.x, SUELO + altoDel(enQue), zDel(enQue) - HUELLA / 2 + 0.05],
      [6.6, gana === undefined ? 0.05 : ALTO_DEL_CARTEL, 0.25],
      'cobre',
      {
        renglones: gana === undefined ? [] : [eligen?.gana === 'empate' ? 'empate' : 'gana'],
        cuerpo: 1.4,
        letra: 'interfaz',
        echada: 25,
        luz: gana === undefined ? 0 : 1,
        aparte: [0, (RANGOS.length - enQue) * 0.4, 0],
        turno: 0,
      },
    ),
  ];
}

function solidos(estado: Estado): readonly Solido[] {
  const { haciendo, propia: conLaTuya, eligen } = estado;
  const quieta = haciendo === undefined && conLaTuya === undefined && eligen === undefined;
  const canto = ESCALERA.x - ESCALERA.ancho / 2;
  const suya = deLaNorma(eligen);
  const llega = peldanoDe(suya ?? 'conversion');
  return [
    ...escalera(estado),
    ...estandar(estado),
    ...conversion('puntero', estado),
    ...conversion('letra', estado),
    ...propia(estado),
    ...flecha(
      'la-estandar',
      'estandar',
      [DERECHA - 0.2, SUELO + 0.2, zDel(llega)],
      [canto + 0.2, SUELO + altoDel(llega), zDel(llega)],
      { tendida: quieta || suya !== undefined, arco: 0.9 },
    ),
    ...flecha(
      'la-tuya',
      'propia',
      [DERECHA - 0.2, SUELO + 0.2, Z.propia - 1.4],
      [canto + 0.2, SUELO + altoDel(3), zDel(3) + 0.6],
      { tendida: quieta || eligen?.funciones.usuario !== undefined, arco: 0.9 },
    ),
  ];
}

/** La misma en todos los pasos: si se calculara en cada uno, la lámina daría saltos. */
const { metros, pose } = conCamara(solidos(REPOSO), { grados: -10, altura: 54 });

export const montaje = (estado: Estado): Montaje => ({ metros, pose, solidos: solidos(estado) });

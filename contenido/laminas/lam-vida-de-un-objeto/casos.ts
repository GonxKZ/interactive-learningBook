/**
 * Lo que hay en cada paso: qué operaciones se han hecho y cuándo, qué hay en los bytes y qué se puede hacer con el
 * puntero. El tiempo se cuenta en operaciones. Pedir cae en el 0, construir en el 1, destruir en el 2 y liberar en el 3,
 * y el 4 es el borde derecho del dibujo.
 */
import { pasosDe } from '#dominio/montaje/formas.ts';

export type Operacion = 'pide' | 'construye' | 'destruye' | 'libera';

/** Lo que pone el letrero de una operación, y debajo, de cuánto es. */
export type Letrero = readonly [dice: string, debajo?: string];

/** Unos bytes durante un rato. Con un objeto vivo son de cobre y están en alto. */
export interface Trozo {
  readonly id: string;
  readonly pieza: string;
  readonly de: number;
  readonly a: number;
  /** Lo que se lee en cada miembro. */
  readonly dice: readonly string[];
  /** Cuánto levanta el objeto. Sin él, es sitio sin nadie. */
  readonly alza?: number;
  /** En qué carril empieza, si no es en el de atrás. */
  readonly carril?: Carril;
  /** A qué altura del tiempo se lee, si no es en medio. */
  readonly seLeeEn?: number;
}

/** Los dos carriles de los bytes. El 0 es el de atrás. */
export type Carril = 0 | 1;

/** De cuándo a cuándo son del programa unos bytes. Con un carril, solo los suyos. */
export type Sitio = readonly [de: number, a: number, carril?: Carril];

/** Lo que se puede hacer con la dirección durante un rato: construir ahí, llamar a una función y darla a `delete`. */
export interface Columna {
  readonly pieza: string;
  readonly de: number;
  readonly a: number;
  readonly tiene: string;
  /** Sin nada escrito, no se puede. */
  readonly puede: readonly [construir: string, preguntar: string, borrar: string];
  /** Se ha hecho sin poder hacerse, y esto es lo que ha salido. */
  readonly mal?: boolean;
}

export type Filas = readonly [construir: string, preguntar: string, borrar: string];

export interface Estado {
  readonly mira?: string;
  /** Lo que se escribe para juntar las dos primeras operaciones y las dos últimas. */
  readonly palabras: readonly [primera: string, segunda: string];
  /** Los letreros que no dicen lo de siempre. */
  readonly letreros: Partial<Readonly<Record<Operacion, Letrero>>>;
  /** En qué momento se hace cada operación. */
  readonly filos: readonly (readonly [cual: Operacion, cuando: number])[];
  readonly miembros: readonly string[];
  readonly sitios: readonly Sitio[];
  readonly trozos: readonly Trozo[];
  readonly columnas: readonly Columna[];
  /** Lo que se intenta con la dirección, si no es lo de siempre. */
  readonly filas?: Filas;
  /** Lo que se dice del sitio cuando ya no es de nadie conocido. */
  readonly cartel?: readonly string[];
  /** Lo que hace `new` con los bytes si el constructor lanza. */
  readonly lanza?: string;
}

/** Hasta dónde llega el dibujo por la derecha. */
export const FINAL = 4;
const DIRECCION = '…c030';

const vacio = (
  de: number,
  a: number,
  dice: readonly string[],
  cual: 'antes' | 'despues' = 'antes',
): Trozo => ({
  id: cual,
  pieza: `sitio/${cual}`,
  de,
  a,
  dice,
});
const vivo = (de: number, a: number, dice: readonly string[], id = 'vida-0'): Trozo => ({
  id,
  pieza: 'sitio/vida',
  de,
  a,
  dice,
  alza: 1,
});

const SIN_OBJETO = { pieza: 'puntero/vacio', tiene: DIRECCION, puede: ['sí', '', ''] } as const;
const CON_OBJETO = { pieza: 'puntero/vivo', tiene: DIRECCION, puede: ['sí', 'da 1', 'sí'] } as const;
const LIBERADO = { pieza: 'puntero/liberado', tiene: DIRECCION, puede: ['', '', ''] } as const;
const ANTES: Columna = { ...SIN_OBJETO, de: 0, a: 1 };
const VIDA: Columna = { ...CON_OBJETO, de: 1, a: 2 };
const DESPUES: Columna = { ...SIN_OBJETO, de: 2, a: 3 };
const AL_FINAL: Columna = { ...LIBERADO, de: 3, a: FINAL };
/** Con el sitio liberado, o si la dirección no ha llegado a ninguna variable. */
const nadieLaTiene = (de: number): Columna => ({ ...LIBERADO, de, a: FINAL, tiene: 'nadie la tiene' });

const DE_OTRO = ['puede ser', 'de otro'] as const;
const [PEDIDA, SIN_NADIE, CONSTRUIDA, VIVA, DESTRUIDA, OTRA_VEZ_SIN_NADIE, LIBERADA] = [
  1, 2, 3, 4, 5, 6, 7,
] as const;

/** Una vida corriente, parada donde se diga: las operaciones son los impares, y lo que dejan, el par que les sigue. */
function vida(van: number, mira: string, propio: Partial<Estado> = {}): Estado {
  const hechas = (['pide', 'construye', 'destruye', 'libera'] as const).filter((_, i) => van >= 2 * i + 1);
  const llega = van >= DESTRUIDA ? 3 : van >= CONSTRUIDA ? 2 : 1;
  return {
    mira,
    palabras: ['new Particula(1, 2)', van >= DESTRUIDA ? 'delete p' : ''],
    letreros: {},
    filos: hechas.map((cual, i) => [cual, i]),
    miembros: ['int x_', 'int v_'],
    sitios: [[0, llega]],
    trozos: [
      ...(van >= SIN_NADIE ? [vacio(0, 1, ['?', '?'])] : []),
      ...(van >= CONSTRUIDA ? [{ ...vivo(1, 2, ['1', '2']), alza: van === CONSTRUIDA ? 0.5 : 1 }] : []),
      ...(van >= OTRA_VEZ_SIN_NADIE ? [vacio(2, 3, ['1', '2'], 'despues')] : []),
    ],
    columnas: [
      ...(van >= SIN_NADIE ? [ANTES] : []),
      ...(van >= VIVA ? [VIDA] : []),
      ...(van >= OTRA_VEZ_SIN_NADIE ? [DESPUES] : []),
      ...(van >= LIBERADA ? [AL_FINAL] : []),
    ],
    ...(van >= LIBERADA ? { cartel: DE_OTRO } : {}),
    ...propio,
  };
}

export const REPOSO: Estado = (({ mira: _, ...todo }) => todo)(vida(LIBERADA, ''));

/** Cuando el constructor lanza, la partícula es de un solo miembro. */
const conMasa = (propio: Partial<Estado>): Estado => ({
  palabras: ['new Particula{0}', ''],
  letreros: { pide: ['pide', '4 bytes'], libera: ['libera', '4 bytes'] },
  filos: [['pide', 0]],
  miembros: ['int masa_'],
  sitios: [[0, 1]],
  trozos: [],
  columnas: [],
  ...propio,
});

/** De cuándo a cuándo vive cada una de las tres del pool, y lo que guarda. */
const TRES = [
  [1, 1.26, ['1', '2']],
  [1.37, 1.63, ['3', '4']],
  [1.74, 2, ['5', '6']],
] as const;
/** El pool cuando han nacido unas cuantas y han muerto otras. */
function pool(nacidas: number, muertas: number, mira: string, liberado = false): Estado {
  const [, hasta] = TRES[nacidas - 1] ?? [0, 1];
  const [siguiente] = TRES[nacidas] ?? [2];
  const cuantas = (cual: string, n: number): string => (n > 1 ? `${cual} ×${String(n)}` : cual);
  return {
    mira,
    palabras: ['', ''],
    letreros: {
      construye: [cuantas('construye', nacidas)],
      destruye: [cuantas('destruye', muertas), '~Particula'],
    },
    filos: [
      ['pide', 0],
      ...TRES.slice(0, nacidas).map(([nace]) => ['construye', nace] as const),
      ...TRES.slice(0, muertas).map(([, muere]) => ['destruye', muere] as const),
      ...(liberado ? [['libera', 3] as const] : []),
    ],
    miembros: ['int x_', 'int v_'],
    sitios: [[0, liberado ? 3 : muertas < nacidas ? hasta : siguiente]],
    trozos: [
      vacio(0, 1, ['?', '?']),
      ...TRES.slice(0, nacidas).map(([nace, muere, dice], i) => vivo(nace, muere, dice, `vida-${String(i)}`)),
      // Lo que hay entre una y la siguiente es sitio sin nadie.
      ...TRES.slice(0, Math.min(muertas, 2)).map(([, muere], i): Trozo => ({
        ...vacio(muere, TRES[i + 1]?.[0] ?? muere, ['', ''], 'despues'),
        id: `hueco-${String(i)}`,
      })),
      ...(liberado ? [vacio(2, 3, TRES[2][2], 'despues')] : []),
    ],
    // A lo que se ha construido en un sitio ajeno no se le pone un `delete`.
    columnas: [
      ANTES,
      ...(nacidas > 0 ? [{ ...VIDA, puede: ['sí', 'sí', ''] } satisfies Columna] : []),
      ...(liberado ? [DESPUES, AL_FINAL] : []),
    ],
    ...(liberado ? { cartel: DE_OTRO } : {}),
  };
}

/** La que se consigue con `malloc` es una `struct` con dos `int` a la vista. */
const conMalloc = (propio: Partial<Estado>): Estado => ({
  palabras: ['malloc(8)', ''],
  letreros: {},
  filos: [['pide', 0]],
  miembros: ['int x', 'int v'],
  sitios: [[0, 2]],
  trozos: [vivo(0, 2, ['?', '?'])],
  columnas: [{ ...CON_OBJETO, de: 0, a: 2, puede: ['sí', '', 'sí'] }],
  filas: ['construir', 'p->x', 'free(p)'],
  ...propio,
});

/**
 * Una `Carta`, que es un `std::string`, y en el carril de atrás las letras que ese texto ha pedido por su cuenta. Las
 * letras caen 48 bytes después, que es lo que gasta el gestor de memoria en una petición de 32.
 */
const [LETRAS, CARTA] = [0, 1] as const;
const DONDE_ESTAN = '…c060';
/** Enteras solo caben si les toca más de un tramo. */
const [ENTERAS, EMPIEZAN] = ['una carta de Ana', 'una carta…'] as const;
/** Hasta cuándo están pedidos los bytes de la carta, hasta cuándo vive y hasta cuándo están pedidas sus letras. */
const carta = (pedida: number, viva: number, letras: number, propio: Partial<Estado>): Estado => ({
  palabras: ['new Carta{…}', ''],
  letreros: {
    pide: ['pide', '32 bytes'],
    destruye: ['destruye', '~Carta'],
    libera: ['libera', '32 bytes'],
  },
  filos: [
    ['pide', 0],
    ['construye', 1],
  ],
  miembros: ['sus letras', 'texto'],
  sitios: [
    [0, pedida, CARTA],
    [1, letras, LETRAS],
  ],
  trozos: [
    { ...vacio(0, 1, ['?']), carril: CARTA },
    // Si se quedan pedidas, se leen donde acaba la carta, que es donde se ve que siguen ahí.
    {
      ...vivo(1, letras, [letras > pedida ? ENTERAS : EMPIEZAN], 'letras'),
      carril: LETRAS,
      ...(letras > pedida ? { seLeeEn: pedida } : {}),
    },
    { ...vivo(1, viva, [DONDE_ESTAN]), carril: CARTA },
    ...(viva < pedida ? [{ ...vacio(viva, pedida, [DONDE_ESTAN], 'despues'), carril: CARTA }] : []),
  ],
  columnas: [ANTES, { ...VIDA, a: viva, puede: ['sí', 'sí', 'sí'] }],
  filas: ['construir', 'p->texto', 'delete p'],
  ...propio,
});

const CON_NOMBRE: Filas = ['construir', 'p.x()', 'delete &p'];
/** Una variable corriente. Su sitio lo ponen la función al entrar y la pila. */
const DE_LA_FUNCION = { pide: ['entra', 'la función'], libera: ['sale', 'la función'] } as const;
const variable = (van: number, mira: string): Estado => {
  const { columnas, ...resto } = vida(van, mira, {
    palabras: ['Particula p(1, 2);', van >= DESTRUIDA ? '}' : ''],
    letreros: DE_LA_FUNCION,
  });
  return {
    ...resto,
    columnas: columnas.map((una) => ({
      ...una,
      tiene: una.de === 1 ? '&p' : 'sin nombre',
      puede: una.de === 1 ? ['sí', 'da 1', ''] : ['', '', ''],
    })),
    filas: CON_NOMBRE,
    ...(van >= LIBERADA ? { cartel: ['para otra', 'función'] } : {}),
  };
};

/** Una variable de fuera de las funciones. Su sitio está desde que arranca el programa. */
const estatica = (van: number, mira: string): Estado => {
  const { trozos, columnas, ...resto } = vida(van, mira, {
    palabras: ['antes de main', van >= DESTRUIDA ? 'después de main' : ''],
    letreros: { pide: ['ya está', 'con ceros'], libera: ['acaba', 'el proceso'] },
  });
  return {
    ...resto,
    trozos: trozos.map((uno) => (uno.id === 'antes' ? { ...uno, dice: ['0', '0'] } : uno)),
    columnas: columnas.map((una) => ({
      ...una,
      tiene: '&p',
      puede: una.de === 1 ? ['sí', 'da 1', ''] : ['', '', ''],
    })),
    filas: CON_NOMBRE,
  };
};

/** La casilla del capítulo, que pide sus bytes con una función que los llena de ceros. Se dibuja solo `valor_`. */
const casilla = (propio: Partial<Estado>): Estado => ({
  palabras: ['new Casilla', ''],
  letreros: {
    pide: ['pide', '24 bytes'],
    destruye: ['destruye', '~Casilla'],
    libera: ['libera', '24 bytes'],
  },
  filos: [['pide', 0]],
  miembros: ['int valor_'],
  sitios: [[0, 1]],
  trozos: [vacio(0, 1, ['0'])],
  columnas: [ANTES],
  filas: ['construir', 'p->valor()', 'delete p'],
  ...propio,
});
const nacida = (antes: string, dice: string, mira: string): Estado =>
  casilla({
    mira,
    filos: [
      ['pide', 0],
      ['construye', 1],
    ],
    sitios: [[0, 2]],
    trozos: [vacio(0, 1, [antes]), vivo(1, 2, [dice])],
    columnas: [ANTES, { ...VIDA, puede: ['sí', dice === '?' ? '' : `da ${dice}`, 'sí'] }],
  });

const ENTERA = vida(LIBERADA, '');
const PASOS: Readonly<Record<string, readonly Estado[]>> = {
  'una-vida': [
    vida(PEDIDA, 'new/pedir'),
    vida(SIN_NADIE, 'sitio/antes'),
    vida(CONSTRUIDA, 'new/construir'),
    vida(VIVA, 'sitio/vida'),
    vida(DESTRUIDA, 'delete/destruir'),
    vida(OTRA_VEZ_SIN_NADIE, 'sitio/despues'),
    vida(LIBERADA, 'delete/liberar'),
  ],
  'constructor-que-lanza': [
    conMasa({ mira: 'new/pedir' }),
    ...[
      { mira: 'new/construir' },
      { mira: 'new/lanza', lanza: 'libera' },
      { mira: 'puntero/liberado', lanza: 'libera', columnas: [ANTES, nadieLaTiene(1)], cartel: DE_OTRO },
    ].map((propio) =>
      conMasa({
        filos: [
          ['pide', 0],
          ['construye', 1],
        ],
        letreros: { pide: ['pide', '4 bytes'], construye: ['masa_ <= 0'], libera: ['libera', '4 bytes'] },
        trozos: [vacio(0, 1, ['?'])],
        columnas: [ANTES],
        ...propio,
      }),
    ),
  ],
  'un-pool': [
    { ...pool(0, 0, 'new/pedir'), sitios: [[0, 1]] },
    pool(1, 0, 'new/construir'),
    pool(1, 1, 'delete/destruir'),
    pool(2, 1, 'sitio/despues'),
    pool(3, 3, 'delete/liberar', true),
  ],
  'con-malloc': [
    conMalloc({ mira: 'new/pedir', sitios: [[0, 1]], trozos: [], columnas: [] }),
    conMalloc({ mira: 'sitio/vida' }),
    conMalloc({
      mira: 'puntero/vivo',
      trozos: [vivo(0, 2, ['1', '2'])],
      columnas: [{ ...CON_OBJETO, de: 0, a: 2 }],
    }),
    conMalloc({
      mira: 'delete/liberar',
      palabras: ['malloc(8)', 'free(p)'],
      filos: [
        ['pide', 0],
        ['libera', 3],
      ],
      sitios: [[0, 3]],
      trozos: [vivo(0, 3, ['1', '2'])],
      columnas: [{ ...CON_OBJETO, de: 0, a: 3 }, AL_FINAL],
      cartel: DE_OTRO,
    }),
  ],
  'una-variable': [
    variable(SIN_NADIE, 'sitio/antes'),
    variable(VIVA, 'new/construir'),
    variable(DESTRUIDA, 'delete/destruir'),
    variable(LIBERADA, 'delete/liberar'),
  ],
  'una-estatica': [
    estatica(SIN_NADIE, 'sitio/antes'),
    estatica(VIVA, 'new/construir'),
    estatica(OTRA_VEZ_SIN_NADIE, 'delete/destruir'),
  ],
  'escribir-antes': [
    casilla({ mira: 'new/pedir' }),
    nacida('0', '?', 'new/construir'),
    nacida('0', '0', 'puntero/vivo'),
    nacida('01010101', '16843009', 'sitio/antes'),
  ],
  'construir-encima': [
    vida(VIVA, 'sitio/vida'),
    vida(VIVA, 'new/construir', {
      palabras: ['new (p) Particula(3, 4)', ''],
      letreros: { construye: ['construye ×2'] },
      filos: [
        ['pide', 0],
        ['construye', 1],
        ['construye', 1.5],
      ],
      trozos: [
        vacio(0, 1, ['?', '?']),
        { ...vivo(1, 1.5, ['1', '2']), alza: 0.3 },
        vivo(1.5, 2, ['3', '4'], 'vida-1'),
      ],
      columnas: [ANTES, { ...VIDA, puede: ['sí', 'da 3', 'sí'] }],
    }),
    {
      ...ENTERA,
      mira: 'delete/destruir',
      palabras: ['new (p) Particula(3, 4)', 'delete p'],
      letreros: { construye: ['construye ×2'], destruye: ['destruye ×1', '~Particula'] },
      filos: [
        ['pide', 0],
        ['construye', 1],
        ['construye', 1.5],
        ['destruye', 2],
        ['libera', 3],
      ],
      trozos: [
        vacio(0, 1, ['?', '?']),
        { ...vivo(1, 1.5, ['1', '2']), alza: 0.3 },
        vivo(1.5, 2, ['3', '4'], 'vida-1'),
        vacio(2, 3, ['3', '4'], 'despues'),
      ],
      columnas: [ANTES, { ...VIDA, puede: ['sí', 'da 3', 'sí'] }, DESPUES, AL_FINAL],
    },
  ],
  'destruir-dos-veces': [
    vida(OTRA_VEZ_SIN_NADIE, 'delete/destruir', { palabras: ['new Particula(1, 2)', 'p->~Particula()'] }),
    {
      ...ENTERA,
      mira: 'sitio/despues',
      letreros: { destruye: ['destruye ×2', '~Particula'] },
      filos: [...ENTERA.filos, ['destruye', 2.5]],
      trozos: ENTERA.trozos.flatMap((uno): readonly Trozo[] =>
        uno.id === 'despues'
          ? [
              { ...uno, a: 2.5 },
              { ...uno, id: 'despues-1', de: 2.5 },
            ]
          : [uno],
      ),
    },
  ],
  'liberar-sin-destruir': [
    carta(2, 2, 2, { mira: 'new/construir' }),
    carta(3, 3, FINAL, {
      mira: 'delete/liberar',
      palabras: ['new Carta{…}', 'operator delete(p)'],
      filos: ENTERA.filos.filter(([cual]) => cual !== 'destruye'),
      columnas: [ANTES, { ...VIDA, a: 3, puede: ['sí', 'sí', 'sí'] }, AL_FINAL],
    }),
    carta(3, 2, 2, {
      mira: 'delete/destruir',
      palabras: ['new Carta{…}', 'delete p'],
      filos: ENTERA.filos,
      columnas: [ANTES, { ...VIDA, puede: ['sí', 'sí', 'sí'] }, DESPUES, AL_FINAL],
      cartel: DE_OTRO,
    }),
  ],
  'sin-delete': [
    vida(VIVA, 'puntero/vivo'),
    vida(VIVA, 'sitio/vida', {
      sitios: [[0, FINAL]],
      trozos: [vacio(0, 1, ['?', '?']), vivo(1, FINAL, ['1', '2'])],
      columnas: [ANTES, VIDA, nadieLaTiene(2)],
    }),
    vida(VIVA, 'delete/liberar', {
      palabras: ['un millón de new', 'y ningún delete'],
      letreros: { pide: ['pide', '8 000 000'], libera: ['libera', '0 bytes'] },
      sitios: [[0, FINAL]],
      trozos: [vacio(0, 1, ['?', '?']), vivo(1, FINAL, ['1', '2'])],
      columnas: [ANTES, VIDA, nadieLaTiene(2)],
    }),
  ],
  'despues-de-liberar': [
    vida(LIBERADA, 'delete/liberar'),
    ...([LIBERADO.puede, ['', 'da 7', '']] as const).map((puede, i): Estado => ({
      ...ENTERA,
      mira: 'puntero/liberado',
      palabras: ['new Particula(7, 8)', 'delete p'],
      letreros: { pide: ['pide ×2', '8 bytes'], construye: ['construye ×2'] },
      filos: [...ENTERA.filos, ['pide', 3.3], ['construye', 3.42]],
      sitios: [
        [0, 3],
        [3.3, FINAL],
      ],
      trozos: [
        ...ENTERA.trozos,
        { id: 'la-otra', pieza: 'puntero/liberado', de: 3.42, a: FINAL, dice: ['7', '8'], alza: 1 },
      ],
      columnas: [ANTES, VIDA, DESPUES, { ...AL_FINAL, puede, mal: i === 1 }],
      cartel: [],
    })),
  ],
  'delete-dos-veces': [
    vida(LIBERADA, 'delete/liberar'),
    {
      ...ENTERA,
      mira: 'delete/destruir',
      letreros: { destruye: ['destruye ×2', '~Particula'] },
      filos: [...ENTERA.filos, ['destruye', 3.1]],
    },
    {
      ...ENTERA,
      mira: 'puntero/liberado',
      letreros: { destruye: ['destruye ×2', '~Particula'], libera: ['libera ×2', '8 bytes'] },
      filos: [...ENTERA.filos, ['destruye', 3.1], ['libera', 3.2]],
      cartel: ['double free', 'abortado'],
    },
  ],
  'un-puntero-nulo': [
    {
      mira: 'puntero',
      palabras: ['p = nullptr', ''],
      letreros: {},
      filos: [],
      miembros: ['int x_', 'int v_'],
      sitios: [],
      trozos: [],
      columnas: [{ pieza: 'puntero', de: 0, a: 1, tiene: '0', puede: ['', '', 'sí'] }],
    },
    {
      mira: 'delete',
      palabras: ['p = nullptr', 'delete p'],
      letreros: { destruye: ['no destruye', 'nada'], libera: ['no libera', 'nada'] },
      filos: [],
      miembros: ['int x_', 'int v_'],
      sitios: [],
      trozos: [],
      columnas: [{ pieza: 'puntero', de: 0, a: 1, tiene: '0', puede: ['', '', 'no hace nada'] }],
    },
  ],
  'sin-memoria': (
    [
      ['new char[n]', 'pide', 'new/pedir', []],
      ['new char[n]', 'bad_alloc', 'new/pedir', []],
      [
        'new (nothrow) char[n]',
        'no hay',
        'puntero',
        [{ pieza: 'puntero', de: 0, a: 1, tiene: '0', puede: ['', '', 'sí'] }],
      ],
    ] as const
  ).map(([palabra, dice, mira, columnas]): Estado => ({
    mira,
    palabras: [palabra, ''],
    letreros: {
      pide: [dice, '1 pebibyte'],
      destruye: ['destruye', 'n char'],
      libera: ['libera', '1 pebibyte'],
    },
    filos: [],
    miembros: ['n char', ''],
    sitios: [],
    trozos: [],
    columnas,
    filas: ['construir', 'p[0]', 'delete[] p'],
  })),
};
export const estadoDelPaso = pasosDe(PASOS);

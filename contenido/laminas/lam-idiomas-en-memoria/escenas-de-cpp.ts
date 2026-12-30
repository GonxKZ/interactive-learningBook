/**
 * Los objetos de C++ mirados de cerca. Hay una función por escena, y recibe lo que cambia de un paso a otro.
 *
 * Las direcciones son las tres últimas cifras de una ejecución de los ejemplos del capítulo, con GCC 15 en x86-64.
 */
import { huella, loQueOcupa, sobran, trozo } from './de-cerca.ts';
import type { Bandeja, Cosa, Escena, Hilo } from './de-cerca.ts';

/** El nombre de una bandeja a la izquierda y lo que mide a la derecha. Por en medio suben los hilos. */
const rotulo = (nombre: string, mide: string): Bandeja['rotulos'] => [
  [nombre, 3],
  [mide, 13],
];
const bytes = (cuantos: number): string => `${String(cuantos)} bytes`;

// — La chispa con PImpl ———————————————————————————————————————————————————————————————————————————————————————————

export type Variable = readonly [nombre: string, vale: string];
const CHISPA: readonly Variable[] = [
  ['x', '0'],
  ['y', '7'],
  ['vx', '0'],
  ['vy', '0'],
  ['queda', '2'],
];

/** Lo que reparte `malloc` para tantos bytes. Se queda 8 para él, y todo junto es un múltiplo de 16. */
export const bloqueDe = (datos: number): number => Math.max(32, Math.ceil((datos + 8) / 16) * 16);
const enElBloque = (byte: number, cuantos: number): Cosa['en'] => [Math.floor(byte / 16), byte % 16, cuantos];

function bloqueDeLaChispa(mas: readonly Variable[]): Bandeja {
  const variables = [...CHISPA, ...mas];
  const datos = 4 * variables.length;
  const bloque = bloqueDe(datos);
  const sobra = bloque - 8 - datos;
  return {
    id: 'monton',
    pieza: 'chispa',
    filas: Array.from({ length: bloque / 16 }, () => 'alta' as const),
    rotulos: rotulo('montón', bytes(bloque)),
    cosas: [
      // `malloc` apunta el tamaño y, en el último bit, que el bloque de antes está ocupado.
      trozo('chispa/cabecera', 'chispa/cabecera', 'malloc', [0, 0, 8], 'tamaño', String(bloque + 1)),
      ...variables.map(([nombre, vale], i) =>
        trozo(`chispa/dentro-${String(i)}`, 'chispa/dentro', 'dato', enElBloque(8 + 4 * i, 4), nombre, vale),
      ),
      ...(sobra > 0 ? [sobran('chispa/relleno', 'chispa/relleno', enElBloque(8 + datos, sobra))] : []),
    ],
  };
}

export const unaChispa = ({
  mas = [],
  ficha,
  laAltura = false,
  luces,
}: {
  /** Las variables que se le añaden. */
  readonly mas?: readonly Variable[];
  /** Lo que se le pide y lo que contesta. */
  readonly ficha: readonly string[];
  /** Si se está sumando 4 a la dirección para llegar a la `y`. */
  readonly laAltura?: boolean;
  readonly luces: readonly string[];
}): Escena => ({
  bandejas: [
    bloqueDeLaChispa(mas),
    {
      id: 'pila',
      pieza: 'chispa',
      filas: ['alta'],
      rotulos: rotulo('pila', bytes(8)),
      cosas: [
        trozo('ficha', 'chispa', 'papel', [0, 0, 7.6], ...ficha),
        trozo('chispa/puntero', 'chispa/puntero', 'direccion', [0, 8, 8], 'd', '…020'),
      ],
    },
  ],
  hilos: [
    {
      id: 'chispa/hilo',
      pieza: 'chispa/puntero',
      de: ['chispa/puntero', 0.15],
      a: ['chispa/dentro-0', 0.15],
    },
    ...(laAltura
      ? [
          {
            id: 'chispa/mas-cuatro',
            pieza: 'chispa',
            de: ['chispa/dentro-0', 0.15],
            a: ['chispa/dentro-1', 0.15],
          } as const,
        ]
      : []),
  ],
  luces,
});

/** Dos chispas que tienen la misma dirección porque una se ha copiado de la otra. */
export function dosChispas({
  borrada = false,
  una,
  otra,
  luces,
}: {
  /** Si ya se ha devuelto el bloque. `malloc` escribe sus cosas encima de los 16 primeros bytes. */
  readonly borrada?: boolean;
  readonly una: readonly string[];
  /** Lo que pone junto a la copia, o nada si ya ha muerto. */
  readonly otra: readonly string[] | null;
  readonly luces: readonly string[];
}): Escena {
  const entero = bloqueDeLaChispa([]);
  /** Por su borde suben los hilos de las dos. */
  const queda: Cosa = {
    ...trozo('chispa/dentro-4', 'chispa/dentro', 'dato', [1, 8, 4], 'queda', '2'),
    corrida: 1,
  };
  const libre: Bandeja = {
    ...entero,
    cosas: [
      trozo('chispa/cabecera', 'chispa/cabecera', 'malloc', [0, 0, 8], 'tamaño', '33'),
      trozo('chispa/dentro-0', 'chispa/dentro', 'malloc', [0, 8, 8], 'siguiente'),
      trozo('chispa/dentro-2', 'chispa/dentro', 'malloc', [1, 0, 8], 'clave'),
      queda,
      sobran('chispa/relleno', 'chispa/relleno', [1, 12, 4]),
    ],
  };
  const hilo = (id: string, de: string, byte: number) =>
    ({ id, pieza: 'chispa/puntero', de: [de, byte], a: ['chispa/dentro-0', byte] }) as const;
  return {
    bandejas: [
      borrada
        ? libre
        : { ...entero, cosas: entero.cosas.map((cosa) => (cosa.id === queda.id ? queda : cosa)) },
      {
        id: 'pila',
        pieza: 'chispa',
        filas: ['alta', 'alta'],
        rotulos: [['pila', 3]],
        cosas: [
          trozo('ficha', 'chispa', 'papel', [0, 0, 7.6], ...una),
          trozo('chispa/puntero', 'chispa/puntero', 'direccion', [0, 8, 8], 'una.d', '…020'),
          ...(otra === null
            ? [huella('ficha-otra', 'chispa', [1, 0, 7.6]), huella('chispa/puntero-2', 'chispa', [1, 8, 8])]
            : [
                trozo('ficha-otra', 'chispa', 'papel', [1, 0, 7.6], ...otra),
                trozo('chispa/puntero-2', 'chispa/puntero', 'direccion', [1, 8, 8], 'otra.d', '…020'),
              ]),
        ],
      },
    ],
    hilos: [
      hilo('chispa/hilo', 'chispa/puntero', 0.15),
      ...(otra === null ? [] : [hilo('chispa/hilo-2', 'chispa/puntero-2', 0.5)]),
    ],
    luces,
  };
}

/**
 * El bloque de una chispa, visto por el compilador desde uno de los dos archivos. El nivel solo ha leído que hay un
 * `Dentro`, y lo que lleva está en `chispa.cpp`.
 */
export function elDestructor(
  desde: 'nivel.cpp' | 'chispa.cpp',
  ficha: readonly string[],
  luces: readonly string[],
): Escena {
  const abierto = bloqueDeLaChispa([]);
  const cerrado: Cosa = {
    ...trozo('chispa/tapado', 'chispa/dentro', 'tapado', [0, 0, 16], 'struct Dentro;', '¿cuánto mide?'),
    filas: 2,
  };
  const [cosas, llega]: readonly [readonly Cosa[], Hilo['a']] =
    desde === 'nivel.cpp' ? [[cerrado], [cerrado.id, 8.15]] : [abierto.cosas, ['chispa/dentro-0', 0.15]];
  return {
    bandejas: [
      { ...abierto, rotulos: rotulo('lo que ve', desde), cosas },
      {
        id: 'pila',
        pieza: 'chispa',
        filas: ['alta'],
        rotulos: rotulo('pila', bytes(8)),
        cosas: [
          trozo('ficha', 'chispa', 'papel', [0, 0, 7.6], ...ficha),
          trozo('chispa/puntero', 'chispa/puntero', 'direccion', [0, 8, 8], 'd', '…020'),
        ],
      },
    ],
    hilos: [{ id: 'chispa/hilo', pieza: 'chispa/puntero', de: ['chispa/puntero', 0.15], a: llega }],
    luces,
  };
}

// — Las curvas ———————————————————————————————————————————————————————————————————————————————————————————————————

/** Cada tabla ocupa menos de media bandeja, y sus tres casillas son dos para el destructor y una para `en`. */
const DE_LADO = 7.6;
const CURVAS = {
  Recta: { tabla: '…ce8', dato: ['hasta', '0'], desde: 0, sale: 0.15 },
  Escalon: { tabla: '…d38', dato: ['cuando', '0,5'], desde: 8.4, sale: 7.85 },
} as const;
type ClaseDeCurva = keyof typeof CURVAS;

const tablaDe = (clase: ClaseDeCurva): readonly Cosa[] => {
  const { desde } = CURVAS[clase];
  return [
    trozo(`funcion-${clase}`, 'virtual', 'papel', [0, desde, DE_LADO], `${clase}::en`),
    ...['~', '~', 'en'].map((dice, i) =>
      trozo(
        `tabla-${clase}-${String(i)}`,
        'virtual',
        'tabla',
        [1, desde + (i * DE_LADO) / 3, DE_LADO / 3],
        dice,
      ),
    ),
  ];
};

/** Una curva de la que quien pregunta no sabe la clase, y las tablas de las dos que podría ser. */
export function curvaPorLaTabla({
  clase,
  salta = false,
  contesta = '?',
  luces,
}: {
  readonly clase: ClaseDeCurva;
  /** Si ya ha leído la casilla y va a la función. */
  readonly salta?: boolean;
  readonly contesta?: string;
  readonly luces: readonly string[];
}): Escena {
  const { tabla, dato, sale } = CURVAS[clase];
  return {
    bandejas: [
      {
        id: 'programa',
        pieza: 'virtual',
        filas: ['baja', 'baja'],
        rotulos: [
          [`tabla ${CURVAS.Recta.tabla}`, 4.2],
          [`tabla ${CURVAS.Escalon.tabla}`, 12.5],
        ],
        cosas: [...tablaDe('Recta'), ...tablaDe('Escalon')],
      },
      {
        id: 'curva',
        pieza: 'virtual',
        filas: ['alta', 'baja'],
        rotulos: rotulo('curva', bytes(16)),
        cosas: [
          trozo('virtual/direccion', 'virtual/direccion', 'direccion', [0, 0, 8], 'tabla', tabla),
          trozo('virtual/dato', 'virtual/dato', 'dato', [0, 8, 4], ...dato),
          sobran('virtual/relleno', 'virtual/dato', [0, 12, 4]),
          trozo('llamada', 'virtual', 'papel', [1, 0, 8.8], 'c.en(0.25)'),
          trozo('respuesta', 'virtual', 'papel', [1, 9.2, 6.8], contesta),
        ],
      },
    ],
    hilos: [
      {
        id: 'virtual/hilo',
        pieza: 'virtual/direccion',
        de: ['virtual/direccion', sale],
        a: [`tabla-${clase}-0`, 0.15],
      },
      ...(salta
        ? [
            {
              id: 'virtual/salto',
              pieza: 'virtual',
              de: [`tabla-${clase}-2`, DE_LADO / 3 - 0.15],
              a: [`funcion-${clase}`, DE_LADO - 0.15],
            } as const,
          ]
        : []),
    ],
    luces,
  };
}

/** La misma recta con más números, de las dos maneras. */
export function conMasNumeros(cuantos: 1 | 2 | 3, luces: readonly string[]): Escena {
  const numeros: readonly Variable[] = [
    ['hasta', '0'],
    ['desde', '1'],
    ['espera', '0,5'],
  ];
  const suyos = numeros.slice(0, cuantos);
  const conTabla = Math.ceil((8 + 4 * cuantos) / 8) * 8;
  const sobra = conTabla - 8 - 4 * cuantos;
  return {
    bandejas: [
      {
        id: 'virtual',
        pieza: 'virtual',
        filas: ['alta', 'alta'],
        rotulos: [
          ['con tabla', 4],
          [bytes(conTabla), 13],
        ],
        cosas: [
          trozo('virtual/direccion', 'virtual/direccion', 'direccion', [0, 0, 8], 'tabla', '…ce8'),
          ...suyos.map(([nombre, vale], i) =>
            trozo(
              `virtual/dato-${String(i)}`,
              'virtual/dato',
              'dato',
              enElBloque(8 + 4 * i, 4),
              nombre,
              vale,
            ),
          ),
          ...(sobra > 0
            ? [sobran('virtual/relleno', 'virtual/dato', enElBloque(8 + 4 * cuantos, sobra))]
            : []),
        ],
      },
      {
        id: 'recurrente',
        pieza: 'recurrente',
        filas: ['alta'],
        rotulos: [
          ['con CRTP', 4],
          [bytes(4 * cuantos), 13],
        ],
        cosas: suyos.map(([nombre, vale], i) =>
          trozo(`recurrente/dato-${String(i)}`, 'recurrente', 'dato', [0, 4 * i, 4], nombre, vale),
        ),
      },
    ],
    luces,
  };
}

/** Lo que cuesta pedir la media de las dos maneras, con una ficha por instrucción y por valor. */
export const lasMedias = ({
  conCrtp,
  copias,
  luces,
}: {
  readonly conCrtp: boolean;
  readonly copias: boolean;
  readonly luces: readonly string[];
}): Escena => ({
  bandejas: [
    {
      id: 'virtual',
      pieza: 'virtual',
      filas: ['baja', 'baja'],
      rotulos: [
        ['21 por valor', 4.6],
        ['219 bytes', 12.7],
      ],
      cosas: [trozo('media', 'virtual', 'papel', [1, 0, 16], 'media, para todas')],
    },
    {
      id: 'recurrente',
      pieza: 'recurrente',
      filas: ['baja', 'baja'],
      rotulos: [
        [conCrtp ? '5,6 por valor' : 'con CRTP', 4.8],
        ...(copias ? [['539 bytes', 12.7] as const] : []),
      ],
      cosas: [
        trozo('media-Recta', 'recurrente', 'papel', [1, 0, 5.33], 'Recta'),
        ...(copias
          ? [
              trozo('media-Suave', 'recurrente', 'papel', [1, 5.33, 5.33], 'Suave'),
              trozo('media-Escalon', 'recurrente', 'papel', [1, 10.66, 5.33], 'Escalon'),
            ]
          : []),
      ],
    },
  ],
  fichas: [
    { id: 'fichas-virtual', pieza: 'virtual', bandeja: 'virtual', fila: 0, cuantas: 21, clase: 'numero' },
    ...(conCrtp
      ? [
          {
            id: 'fichas-recurrente',
            pieza: 'recurrente',
            bandeja: 'recurrente',
            fila: 0,
            cuantas: 5.6,
            clase: 'numero',
          } as const,
        ]
      : []),
  ],
  luces,
});

/** Un parpadeo que ha copiado la base de la recta. `Curva<Recta>` lo toma por una. */
export const laBaseDeOtra = ({
  numero,
  ficha,
  loLee = false,
  luces,
}: {
  readonly numero: Variable;
  readonly ficha: readonly string[];
  readonly loLee?: boolean;
  readonly luces: readonly string[];
}): Escena => ({
  bandejas: [
    {
      id: 'programa',
      pieza: 'recurrente',
      filas: ['baja'],
      rotulos: [['su base', 12]],
      cosas: [trozo('media', 'recurrente', 'papel', [0, 0, 16], 'Curva<Recta>::media')],
    },
    {
      id: 'pila',
      pieza: 'recurrente',
      filas: ['alta'],
      rotulos: rotulo('Parpadeo', bytes(4)),
      cosas: [
        trozo('recurrente/dato', 'recurrente', 'dato', [0, 0, 4], ...numero),
        trozo('ficha', 'recurrente', 'papel', [0, 7, 9], ...ficha),
      ],
    },
  ],
  hilos: loLee
    ? [{ id: 'recurrente/lee', pieza: 'recurrente', de: ['media', 0.2], a: ['recurrente/dato', 0.15] }]
    : [],
  luces,
});

/** Un rebote que hereda de `Curva<Rebote>` y al que se le ha olvidado `en`, que es lo que la base va a llamar. */
export const curvaSinEn = (
  seLePide: boolean,
  ficha: readonly string[],
  luces: readonly string[],
): Escena => ({
  bandejas: [
    {
      id: 'programa',
      pieza: 'recurrente',
      filas: ['baja', 'baja'],
      rotulos: [['su base', 12]],
      cosas: [
        trozo('en', 'recurrente', 'huella', [0, 0, 16], 'falta Rebote::en'),
        seLePide
          ? trozo('media', 'recurrente', 'papel', [1, 0, 16], 'Curva<Rebote>::media')
          : trozo('media', 'recurrente', 'huella', [1, 0, 16], 'media, sin pedir'),
      ],
    },
    {
      id: 'pila',
      pieza: 'recurrente',
      filas: ['alta'],
      rotulos: rotulo('Rebote', bytes(4)),
      cosas: [
        trozo('recurrente/dato', 'recurrente', 'dato', [0, 0, 4], 'veces', '3'),
        trozo('ficha', 'recurrente', 'papel', [0, 7, 9], ...ficha),
      ],
    },
  ],
  hilos: seLePide
    ? [{ id: 'recurrente/llama', pieza: 'recurrente', de: ['media', 15.7], a: ['en', 15.7] }]
    : [],
  luces,
});

// — La fuerza con el tipo borrado —————————————————————————————————————————————————————————————————————————————————

/** Un modelo por fila. Empieza por la dirección de su tabla, y detrás va la fuerza tal cual. */
const modeloDelPeso = (fila: number, id = 'fuerza'): readonly Cosa[] => [
  trozo(`${id}/direccion`, 'fuerza/direccion', 'direccion', [fila, 0, 8], 'tabla', '…cf0'),
  trozo(`${id}/peso`, 'fuerza/peso', 'dato', [fila, 8, 4], 'g', '9,8'),
  sobran(`${id}/relleno`, 'fuerza/peso', [fila, 12, 4]),
];
const modeloDelViento = (fila: number): readonly Cosa[] => [
  trozo('viento/direccion', 'fuerza/direccion', 'direccion', [fila, 0, 8], 'tabla', '…cc0'),
  trozo('viento/fuerza', 'fuerza/peso', 'dato', [fila, 8, 4], 'fuerza', '1'),
  trozo('viento/desde', 'fuerza/peso', 'dato', [fila, 12, 4], 'desde', '0'),
  trozo('viento/hasta', 'fuerza/peso', 'dato', [fila + 1, 0, 4], 'hasta', '100'),
  sobran('viento/relleno', 'fuerza/peso', [fila + 1, 4, 4]),
];
/** Un imán con el centro en (3, 4), que tira el doble. */
const MODELO_DEL_IMAN: readonly Cosa[] = [
  trozo('iman/direccion', 'fuerza/direccion', 'direccion', [0, 0, 8], 'tabla', '…d10'),
  trozo('iman/x', 'fuerza/peso', 'dato', [0, 8, 4], 'x', '3'),
  trozo('iman/y', 'fuerza/peso', 'dato', [0, 12, 4], 'y', '4'),
  trozo('iman/tira', 'fuerza/peso', 'dato', [1, 0, 4], 'tira', '2'),
  sobran('iman/relleno', 'fuerza/peso', [1, 4, 4]),
];
const unaFuerza = (id: string, fila: number, nombre: string, vale: string): Cosa =>
  trozo(id, 'fuerza/puntero', 'direccion', [fila, 0, 8], nombre, vale);
const fichaDeLaFuerza = (id: string, fila: number, ...dice: readonly string[]): Cosa =>
  trozo(id, 'fuerza', 'papel', [fila, 8.4, 7.6], ...dice);

/** De la fuerza al modelo, del modelo a su tabla y de la tabla a la función. */
export const preguntarALaFuerza = (
  hasta: 'modelo' | 'tabla' | 'funcion',
  contesta: string,
  luces: readonly string[],
): Escena => ({
  bandejas: [
    {
      id: 'programa',
      pieza: 'fuerza',
      filas: ['baja', 'baja'],
      rotulos: rotulo('tabla', '…cf0'),
      cosas: [
        trozo('funcion', 'fuerza', 'papel', [0, 0, 12], 'Modelo<Peso>::en'),
        ...['~', '~', 'copia', 'en'].map((dice, i) =>
          trozo(`casilla-${String(i)}`, 'fuerza', 'tabla', [1, 4 * i, 4], dice),
        ),
      ],
    },
    {
      id: 'monton',
      pieza: 'fuerza',
      filas: ['alta'],
      rotulos: rotulo('montón', bytes(16)),
      cosas: modeloDelPeso(0),
    },
    {
      id: 'pila',
      pieza: 'fuerza',
      filas: ['alta'],
      rotulos: rotulo('pila', bytes(8)),
      cosas: [unaFuerza('fuerza/puntero', 0, 'f', '…040'), fichaDeLaFuerza('ficha', 0, 'f.en(p)', contesta)],
    },
  ],
  hilos: [
    {
      id: 'fuerza/hilo',
      pieza: 'fuerza/puntero',
      de: ['fuerza/puntero', 0.15],
      a: ['fuerza/direccion', 0.15],
    },
    ...(hasta === 'modelo'
      ? []
      : [
          {
            id: 'fuerza/hilo-tabla',
            pieza: 'fuerza/direccion',
            de: ['fuerza/direccion', 0.8],
            a: ['casilla-0', 0.8],
          } as const,
        ]),
    ...(hasta === 'funcion'
      ? [{ id: 'fuerza/salto', pieza: 'fuerza', de: ['casilla-3', 0.2], a: ['funcion', 11.8] } as const]
      : []),
  ],
  luces,
});

/** Un viento donde había un peso. El bloque nuevo se pide antes de devolver el viejo. */
export const cambiarDeFuerza = (
  cuando: 'pedido' | 'cambiado' | 'devuelto',
  luces: readonly string[],
): Escena => ({
  bandejas: [
    {
      id: 'monton',
      pieza: 'fuerza',
      filas: ['alta', 'alta', 'alta'],
      rotulos: rotulo('montón', bytes(cuando === 'devuelto' ? 24 : 40)),
      cosas: [
        ...(cuando === 'devuelto' ? [huella('fuerza/borrado', 'fuerza', [0, 0, 16])] : modeloDelPeso(0)),
        ...modeloDelViento(1),
      ],
    },
    {
      id: 'pila',
      pieza: 'fuerza',
      filas: ['alta'],
      rotulos: rotulo('pila', bytes(8)),
      cosas: [
        unaFuerza('fuerza/puntero', 0, 'f', cuando === 'pedido' ? '…040' : '…060'),
        fichaDeLaFuerza('ficha', 0, ...(cuando === 'devuelto' ? ['f.en(p)', '(1; 0)'] : ['f =', 'Viento{}'])),
      ],
    },
  ],
  hilos: [
    {
      id: 'fuerza/hilo',
      pieza: 'fuerza/puntero',
      de: ['fuerza/puntero', 0.15],
      a: [cuando === 'pedido' ? 'fuerza/direccion' : 'viento/direccion', 0.15],
    },
  ],
  luces,
});

/** Una fuerza y otra que sale de ella, por copia o porque se la lleva. */
export function dosFuerzas({
  f,
  g,
  modelos,
  fichas: [deF, deG],
  luces,
}: {
  /** Las tres últimas cifras de lo que guarda cada una, o nada si no existe. */
  readonly f: string | null;
  readonly g: string | null;
  /** Si está el modelo de la primera y, donde va a haber una copia, si ya está. */
  readonly modelos: readonly [primero: boolean, copia?: boolean];
  readonly fichas: readonly [readonly string[], readonly string[]];
  readonly luces: readonly string[];
}): Escena {
  const suya = (id: string, fila: number, nombre: string, vale: string | null): Cosa =>
    vale === null ? huella(id, 'fuerza', [fila, 0, 8]) : unaFuerza(id, fila, nombre, vale);
  /** A qué modelo lleva cada dirección. */
  const DONDE: Readonly<Record<string, string>> = { '…040': 'fuerza/direccion', '…060': 'copia/direccion' };
  const hilo = (id: string, de: string, byte: number, vale: string | null) => {
    const a = vale === null ? undefined : DONDE[vale];
    return a === undefined ? [] : [{ id, pieza: 'fuerza/puntero', de: [de, byte], a: [a, byte] } as const];
  };
  const [primero, copia] = modelos;
  return {
    bandejas: [
      {
        id: 'monton',
        pieza: 'fuerza',
        filas: modelos.map(() => 'alta' as const),
        rotulos: rotulo('montón', bytes(16 * modelos.filter(Boolean).length)),
        cosas: [
          ...(primero ? modeloDelPeso(0) : [huella('fuerza/borrado', 'fuerza', [0, 0, 16])]),
          ...(copia === true ? modeloDelPeso(1, 'copia') : []),
        ],
      },
      {
        id: 'pila',
        pieza: 'fuerza',
        filas: ['alta', 'alta'],
        rotulos: [['pila', 3]],
        cosas: [
          suya('fuerza/puntero', 0, 'f', f),
          fichaDeLaFuerza('ficha', 0, ...deF),
          suya('fuerza/puntero-2', 1, 'g', g),
          fichaDeLaFuerza('ficha-2', 1, ...deG),
        ],
      },
    ],
    hilos: [
      ...hilo('fuerza/hilo', 'fuerza/puntero', 0.15, f),
      ...hilo('fuerza/hilo-2', 'fuerza/puntero-2', 0.5, g),
    ],
    luces,
  };
}

/** Una fuerza que lleva un imán, y lo que no se le puede sacar desde fuera. */
export const pedirleElIman = (ficha: readonly string[], luces: readonly string[]): Escena => ({
  bandejas: [
    {
      id: 'monton',
      pieza: 'fuerza',
      filas: ['alta', 'alta'],
      rotulos: rotulo('montón', bytes(24)),
      cosas: MODELO_DEL_IMAN,
    },
    {
      id: 'pila',
      pieza: 'fuerza',
      filas: ['alta'],
      rotulos: rotulo('pila', bytes(8)),
      cosas: [unaFuerza('fuerza/puntero', 0, 'f', '…040'), fichaDeLaFuerza('ficha', 0, ...ficha)],
    },
  ],
  hilos: [
    {
      id: 'fuerza/hilo',
      pieza: 'fuerza/puntero',
      de: ['fuerza/puntero', 0.15],
      a: ['iman/direccion', 0.15],
    },
  ],
  luces,
});

// — La cuenta sin hacer ———————————————————————————————————————————————————————————————————————————————————————————

/** Lo que ocupa cada número de un vector. No están a escala, que serían 8 bytes. */
const UN_NUMERO = 1.9;
const enHilera = (
  id: string,
  desde: number,
  valores: readonly number[],
  clase: 'numero' | 'ajeno' = 'numero',
): readonly Cosa[] =>
  valores.map((vale, i) =>
    trozo(`${id}-${String(i)}`, 'cuenta', clase, [0, desde + UN_NUMERO * i, UN_NUMERO], String(vale)),
  );
const lado = (id: string, desde: 0 | 8, nombre: string, direccion: string, fila = 0): Cosa =>
  trozo(
    id,
    id.startsWith('cuenta') ? 'cuenta/lados' : 'cuenta',
    'direccion',
    [fila, desde, 8],
    nombre,
    direccion,
  );

/** `a + b` con sus dos vectores detrás y el resultado delante. */
export const sumarVectores = ({
  nombre = 'a + b',
  a = [1, 2, 3, 4],
  b = [10, 20, 30, 40],
  detras = [],
  y = [0, 0, 0, 0],
  luces,
}: {
  readonly nombre?: string;
  readonly a?: readonly number[];
  readonly b?: readonly number[];
  /** Lo que hay en la memoria donde acaba `b`, de 8 en 8 bytes. */
  readonly detras?: readonly number[];
  readonly y?: readonly number[];
  readonly luces: readonly string[];
}): Escena => ({
  bandejas: [
    {
      id: 'vectores',
      pieza: 'cuenta',
      filas: ['baja'],
      rotulos: [
        ['a', 0.2 + (UN_NUMERO * a.length) / 2],
        ['b', 8.2 + (UN_NUMERO * b.length) / 2],
        ...(detras.length === 0
          ? []
          : [['detrás', 8.2 + UN_NUMERO * (b.length + detras.length / 2)] as const]),
      ],
      cosas: [
        ...enHilera('a', 0.2, a),
        ...enHilera('b', 8.2, b),
        ...enHilera('detras', 8.2 + UN_NUMERO * b.length, detras, 'ajeno'),
      ],
    },
    {
      id: 'cuenta',
      pieza: 'cuenta',
      filas: ['alta'],
      rotulos: rotulo(nombre, bytes(16)),
      cosas: [lado('cuenta/a', 0, 'a', '…600'), lado('cuenta/b', 8, 'b', '…620')],
    },
    {
      id: 'resultado',
      pieza: 'cuenta',
      filas: ['baja'],
      rotulos: [['y', 8]],
      cosas: enHilera('y', 4.2, y),
    },
  ],
  hilos: [
    { id: 'cuenta/hilo-a', pieza: 'cuenta/lados', de: ['cuenta/a', 0.35], a: ['a-0', 0.15] },
    { id: 'cuenta/hilo-b', pieza: 'cuenta/lados', de: ['cuenta/b', 0.35], a: ['b-0', 0.15] },
  ],
  luces,
});

/** Una división guardada en una variable. Sus dos lados son una suma y una resta que solo se hicieron para esa línea. */
export const guardarLaDivision = (
  vivos: boolean,
  fichas: readonly (readonly [texto: string, desde: number, bytes: number])[],
  luces: readonly string[],
): Escena => ({
  bandejas: [
    {
      id: 'temporales',
      pieza: 'cuenta',
      filas: ['alta', 'alta'],
      rotulos: [
        ['a + b', 4],
        ['c − d', 12],
      ],
      cosas: vivos
        ? [
            lado('lado-a', 0, 'a', '…600'),
            lado('lado-b', 0, 'b', '…620', 1),
            lado('lado-c', 8, 'c', '…640'),
            lado('lado-d', 8, 'd', '…660', 1),
          ]
        : [
            huella('lado-a', 'cuenta', [0, 0, 8]),
            huella('lado-b', 'cuenta', [1, 0, 8]),
            huella('lado-c', 'cuenta', [0, 8, 8]),
            huella('lado-d', 'cuenta', [1, 8, 8]),
          ],
    },
    {
      id: 'cuenta',
      pieza: 'cuenta',
      filas: ['alta', 'baja'],
      rotulos: rotulo('cuenta', bytes(16)),
      cosas: [
        lado('cuenta/a', 0, 'a + b', '…5e0'),
        lado('cuenta/b', 8, 'c − d', '…5f0'),
        ...fichas.map(([texto, desde, cuantos], i) =>
          trozo(`ficha-${String(i)}`, 'cuenta', 'papel', [1, desde, cuantos], texto),
        ),
      ],
    },
  ],
  hilos: [
    { id: 'cuenta/hilo-a', pieza: 'cuenta/lados', de: ['cuenta/a', 0.15], a: ['lado-a', 0.15] },
    { id: 'cuenta/hilo-b', pieza: 'cuenta/lados', de: ['cuenta/b', 0.15], a: ['lado-c', 0.15] },
  ],
  luces,
});

// — La guarda de ámbito ———————————————————————————————————————————————————————————————————————————————————————————

const LINEAS = ['++abiertos;', 'scope_exit deshaz…', 'escribe(que);', 'deshaz.release();'] as const;

/** La función `con_exit` del capítulo, línea a línea, y lo que hay en la pila en cada una. */
export const laGuarda = ({
  suelta = true,
  linea,
  lanza = false,
  abiertos,
  activa,
  luces = [],
}: {
  /** Si la función acaba con su `release`. */
  readonly suelta?: boolean;
  /** Por la que va, contando desde 0. Pasada la última, está saliendo. */
  readonly linea: number;
  readonly lanza?: boolean;
  readonly abiertos: 3 | 4;
  /** Lo que vale su `bool`, o nada si ya ha muerto. */
  readonly activa: 0 | 1 | null;
  readonly luces?: readonly string[];
}): Escena => ({
  bandejas: [
    {
      id: 'codigo',
      pieza: 'guarda',
      filas: LINEAS.map(() => 'linea' as const),
      rotulos: [['con_exit', 12]],
      cosas: [
        ...LINEAS.slice(0, suelta ? 4 : 3).map((texto, i) =>
          trozo(`linea-${String(i)}`, 'guarda', 'papel', [i, 0, loQueOcupa(texto)], texto),
        ),
        ...(lanza ? [trozo('lanza', 'guarda', 'tabla', [2, 11, 5], 'lanza')] : []),
      ],
    },
    {
      id: 'pila',
      pieza: 'guarda',
      filas: ['alta', 'alta'],
      rotulos: [
        ['acción', 3.5],
        ['activa', 9],
      ],
      cosas: [
        trozo('abiertos', 'guarda', 'dato', [0, 0, 4], String(abiertos)),
        trozo('abiertos/nombre', 'guarda', 'papel', [0, 4.4, 6.6], 'abiertos', '…694'),
        ...(activa === null
          ? [huella('guarda/accion', 'guarda', [1, 0, 16])]
          : [
              trozo('guarda/accion', 'guarda/accion', 'direccion', [1, 0, 8], 'abiertos', '…694'),
              trozo('guarda/activa', 'guarda/activa', 'marca', [1, 8, 1], String(activa)),
              sobran('guarda/relleno', 'guarda/activa', [1, 9, 7]),
            ]),
      ],
    },
  ],
  hilos:
    activa === null
      ? []
      : [{ id: 'guarda/hilo', pieza: 'guarda/accion', de: ['guarda/accion', 0.15], a: ['abiertos', 0.15] }],
  luces: [...(linea < LINEAS.length ? [`linea-${String(linea)}`] : []), ...luces],
});

/** Lo que mide la guarda según lo que capture su acción. */
export function loQueCaptura(cuantas: 0 | 1 | 3, codigo: string, luces: readonly string[]): Escena {
  const suyas = [
    trozo('guarda/accion', 'guarda/accion', 'direccion', [0, 0, 8], 'v', '…5e0'),
    trozo('guarda/accion-2', 'guarda/accion', 'direccion', [0, 8, 8], 'indice', '…600'),
    trozo('guarda/accion-3', 'guarda/accion', 'dato', [1, 0, 8], 'antes', '3'),
  ].slice(0, cuantas);
  const donde = 8 * cuantas;
  return {
    bandejas: [
      {
        id: 'pila',
        pieza: 'guarda',
        filas: ['alta', 'alta', 'baja'],
        rotulos: rotulo('guarda', cuantas === 0 ? '1 byte' : bytes(donde + 8)),
        cosas: [
          ...suyas,
          trozo('guarda/activa', 'guarda/activa', 'marca', enElBloque(donde, 1), '1'),
          ...(cuantas === 0 ? [] : [sobran('guarda/relleno', 'guarda/activa', enElBloque(donde + 1, 7))]),
          trozo('codigo', 'guarda', 'papel', [2, 0, 16], codigo),
        ],
      },
    ],
    luces,
  };
}

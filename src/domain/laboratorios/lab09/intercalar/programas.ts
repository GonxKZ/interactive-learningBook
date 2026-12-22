/**
 * Los programas con los que se juega en la mesa. Casi todos son pruebas clásicas de la literatura, con
 * nombres de variable que se entienden. `CATALOGO` es la lista que ofrece la escena libre.
 */
import type { Instruccion, Orden, Programa, Variable } from './programa.ts';

const atomica = (nombre: string): Variable => ({ nombre, atomica: true });
const normal = (nombre: string): Variable => ({ nombre, atomica: false });

const guardar = (variable: string, valor: number, orden: Orden): Instruccion => ({
  tipo: 'guardar',
  variable,
  valor,
  orden,
});
const cargar = (variable: string, registro: string, orden: Orden): Instruccion => ({
  tipo: 'cargar',
  variable,
  registro,
  orden,
});
const valla = (orden: Orden): Instruccion => ({ tipo: 'valla', orden });

/** Los órdenes de una escritura y de una lectura que se corresponden. */
export interface Pareja {
  readonly guardar: Orden;
  readonly cargar: Orden;
}

export const RELAJADO: Pareja = { guardar: 'relaxed', cargar: 'relaxed' };
export const SINCRONIZADO: Pareja = { guardar: 'release', cargar: 'acquire' };
export const EN_FILA: Pareja = { guardar: 'seq_cst', cargar: 'seq_cst' };

/** `n = n + 1` en dos hilos con una variable normal, a pelo o dentro de un `mutex`. */
export function sumarSinAtomicos(conMutex: boolean): Programa {
  const suma = (registro: string): readonly Instruccion[] => {
    const cuerpo: readonly Instruccion[] = [
      { tipo: 'cargar', variable: 'n', registro },
      { tipo: 'guardar', variable: 'n', valor: { registro, mas: 1 } },
    ];
    return conMutex
      ? [{ tipo: 'bloquear', cerrojo: 'm' }, ...cuerpo, { tipo: 'desbloquear', cerrojo: 'm' }]
      : cuerpo;
  };
  return {
    variables: [normal('n')],
    ...(conMutex ? { cerrojos: ['m'] } : {}),
    hilos: [suma('r1'), suma('r2')],
    observar: ['n'],
  };
}

/** Dos hilos suman `vueltas` veces a una variable atómica, en dos operaciones o en una indivisible. */
export function contador(vueltas: number, indivisible: boolean): Programa {
  const vuelta = (registro: string): readonly Instruccion[] =>
    indivisible
      ? [{ tipo: 'sumar', variable: 'n', operando: 1, orden: 'seq_cst' }]
      : [
          cargar('n', registro, 'seq_cst'),
          { tipo: 'guardar', variable: 'n', valor: { registro, mas: 1 }, orden: 'seq_cst' },
        ];
  const hilo = (registro: string): readonly Instruccion[] =>
    Array.from({ length: vueltas }, () => vuelta(registro)).flat();
  return { variables: [atomica('n')], hilos: [hilo('r1'), hilo('r2')], observar: ['n'] };
}

/** Publicar un dato normal y avisar con una bandera atómica. */
export const bandera = (orden: Pareja): Programa => ({
  variables: [normal('datos'), atomica('listo')],
  hilos: [
    [{ tipo: 'guardar', variable: 'datos', valor: 42 }, guardar('listo', 1, orden.guardar)],
    [
      cargar('listo', 'r1', orden.cargar),
      { tipo: 'cargar', variable: 'datos', registro: 'r2', si: { registro: 'r1', igual: 1 } },
    ],
  ],
});

/** Lo mismo con el dato también atómico: ya no hay carrera, pero se puede leer viejo (MP). */
export const mensaje = (orden: Pareja): Programa => ({
  variables: [atomica('dato'), atomica('listo')],
  hilos: [
    [guardar('dato', 1, 'relaxed'), guardar('listo', 1, orden.guardar)],
    [cargar('listo', 'r1', orden.cargar), cargar('dato', 'r2', 'relaxed')],
  ],
});

/** Cada hilo escribe en su variable y lee la del otro (SB), con una valla en medio si se pide. */
export const cruzados = (orden: Pareja, enMedio?: Orden): Programa => {
  const hilo = (suya: string, otra: string, registro: string): readonly Instruccion[] => [
    guardar(suya, 1, orden.guardar),
    ...(enMedio === undefined ? [] : [valla(enMedio)]),
    cargar(otra, registro, orden.cargar),
  ];
  return { variables: [atomica('x'), atomica('y')], hilos: [hilo('x', 'y', 'r1'), hilo('y', 'x', 'r2')] };
};

/** La entrada del algoritmo de Dekker: levanto mi bandera, miro la tuya y, si está bajada, entro. */
export const dekker = (orden: Pareja): Programa => {
  const hilo = (suya: string, otra: string, registro: string, quien: number): readonly Instruccion[] => [
    guardar(suya, 1, orden.guardar),
    cargar(otra, registro, orden.cargar),
    { tipo: 'guardar', variable: 'dentro', valor: quien, si: { registro, igual: 0 } },
  ];
  return {
    variables: [atomica('quiere1'), atomica('quiere2'), normal('dentro')],
    hilos: [hilo('quiere1', 'quiere2', 'r1', 1), hilo('quiere2', 'quiere1', 'r2', 2)],
  };
};

/** El dato pasa del hilo 1 al 3 a través del 2 (WRC). `eslabon` es el orden con que lee el de en medio. */
export const cadena = (eslabon: Orden): Programa => ({
  variables: [normal('datos'), atomica('a'), atomica('b')],
  hilos: [
    [{ tipo: 'guardar', variable: 'datos', valor: 42 }, guardar('a', 1, 'release')],
    [cargar('a', 'r1', eslabon), { ...guardar('b', 1, 'release'), si: { registro: 'r1', igual: 1 } }],
    [
      cargar('b', 'r2', 'acquire'),
      { tipo: 'cargar', variable: 'datos', registro: 'r3', si: { registro: 'r2', igual: 1 } },
    ],
  ],
});

/** Dos escriben en variables distintas y otros dos las leen en orden contrario (IRIW). */
export const dosTestigos = (orden: Pareja): Programa => ({
  variables: [atomica('x'), atomica('y')],
  hilos: [
    [guardar('x', 1, orden.guardar)],
    [guardar('y', 1, orden.guardar)],
    [cargar('x', 'r1', orden.cargar), cargar('y', 'r2', orden.cargar)],
    [cargar('y', 'r3', orden.cargar), cargar('x', 'r4', orden.cargar)],
  ],
});

/** Entre quien publica y quien lee, un tercero toca la misma variable: sumándole uno o escribiendo encima. */
export const enMedioDeDos = (sumando: boolean): Programa => ({
  variables: [normal('datos'), atomica('turno')],
  hilos: [
    [{ tipo: 'guardar', variable: 'datos', valor: 42 }, guardar('turno', 1, 'release')],
    [
      sumando
        ? { tipo: 'sumar', variable: 'turno', operando: 1, orden: 'relaxed' }
        : guardar('turno', 2, 'relaxed'),
    ],
    [
      cargar('turno', 'r1', 'acquire'),
      { tipo: 'cargar', variable: 'datos', registro: 'r2', si: { registro: 'r1', igual: 2 } },
    ],
  ],
});

/** Una suma protegida por un cerrojo giratorio hecho con `exchange`. */
export const giratorio = (entrar: Orden, salir: Orden): Programa => {
  const hilo = (registro: string): readonly Instruccion[] => [
    { tipo: 'girar', variable: 'echado', orden: entrar },
    { tipo: 'cargar', variable: 'n', registro },
    { tipo: 'guardar', variable: 'n', valor: { registro, mas: 1 } },
    guardar('echado', 0, salir),
  ];
  return {
    variables: [atomica('echado'), normal('n')],
    hilos: [hilo('r1'), hilo('r2')],
    observar: ['n'],
  };
};

/** Un hilo escribe dos valores seguidos y otro lee dos veces (CoRR). */
export const dosMiradas: Programa = {
  variables: [atomica('x')],
  hilos: [
    [guardar('x', 1, 'relaxed'), guardar('x', 2, 'relaxed')],
    [cargar('x', 'r1', 'relaxed'), cargar('x', 'r2', 'relaxed')],
  ],
};

/** SB+rfis: cada hilo vuelve a leer lo suyo antes de mirar lo del otro (Lahav y otros, 2017, §4). */
export const releyendoLoSuyo: Programa = {
  variables: [atomica('x'), atomica('y')],
  hilos: [
    [guardar('x', 1, 'release'), cargar('x', 'r1', 'seq_cst'), cargar('y', 'r2', 'seq_cst')],
    [guardar('y', 1, 'release'), cargar('y', 'r3', 'seq_cst'), cargar('x', 'r4', 'seq_cst')],
  ],
};

/** Cada hilo lee de una variable y escribe en la otra (LB). */
export const adelantados = (orden: Pareja): Programa => ({
  variables: [atomica('x'), atomica('y')],
  hilos: [
    [cargar('x', 'r1', orden.cargar), guardar('y', 1, orden.guardar)],
    [cargar('y', 'r2', orden.cargar), guardar('x', 1, orden.guardar)],
  ],
});

/** Dos hilos escriben en las mismas dos variables en orden contrario (2+2W). */
export const cuatroEscrituras = (orden: Orden): Programa => ({
  variables: [atomica('x'), atomica('y')],
  hilos: [
    [guardar('x', 1, orden), guardar('y', 2, orden)],
    [guardar('y', 1, orden), guardar('x', 2, orden)],
  ],
  observar: ['x', 'y'],
});

/** Dos cerrojos tomados en orden contrario. */
export const dosCerrojos: Programa = {
  variables: [normal('n')],
  cerrojos: ['a', 'b'],
  hilos: (
    [
      ['a', 'b', 'r1'],
      ['b', 'a', 'r2'],
    ] as const
  ).map(([primero, segundo, registro]) => [
    { tipo: 'bloquear', cerrojo: primero },
    { tipo: 'bloquear', cerrojo: segundo },
    { tipo: 'cargar', variable: 'n', registro },
    { tipo: 'guardar', variable: 'n', valor: { registro, mas: 1 } },
    { tipo: 'desbloquear', cerrojo: segundo },
    { tipo: 'desbloquear', cerrojo: primero },
  ]),
  observar: ['n'],
};

export interface DelCatalogo {
  readonly id: string;
  readonly titulo: string;
  /** Cómo la llaman en los artículos, si tiene nombre. */
  readonly sigla?: string;
  readonly programa: Programa;
}

export const CATALOGO: readonly [DelCatalogo, ...DelCatalogo[]] = [
  {
    id: 'cruzados',
    titulo: 'Cada uno escribe lo suyo y mira lo del otro',
    sigla: 'SB',
    programa: cruzados(SINCRONIZADO),
  },
  { id: 'mensaje', titulo: 'Un mensaje y su bandera', sigla: 'MP', programa: mensaje(RELAJADO) },
  { id: 'bandera', titulo: 'Un dato normal y su bandera', programa: bandera(SINCRONIZADO) },
  {
    id: 'adelantados',
    titulo: 'Leer uno y escribir en el otro',
    sigla: 'LB',
    programa: adelantados(RELAJADO),
  },
  { id: 'cadena', titulo: 'El dato pasa por un tercero', sigla: 'WRC', programa: cadena('acquire') },
  {
    id: 'dos-testigos',
    titulo: 'Dos testigos de dos escrituras',
    sigla: 'IRIW',
    programa: dosTestigos(SINCRONIZADO),
  },
  { id: 'dos-miradas', titulo: 'Dos miradas a la misma variable', sigla: 'CoRR', programa: dosMiradas },
  {
    id: 'cuatro-escrituras',
    titulo: 'Cuatro escrituras cruzadas',
    sigla: '2+2W',
    programa: cuatroEscrituras('release'),
  },
  { id: 'en-medio-de-dos', titulo: 'Un tercero suma en medio', programa: enMedioDeDos(true) },
  {
    id: 'con-vallas',
    titulo: 'Con una valla en medio',
    sigla: 'SB+fences',
    programa: cruzados(RELAJADO, 'seq_cst'),
  },
  {
    id: 'releyendo-lo-suyo',
    titulo: 'Releer lo propio antes de mirar lo ajeno',
    sigla: 'SB+rfis',
    programa: releyendoLoSuyo,
  },
  { id: 'giratorio', titulo: 'Un cerrojo giratorio', programa: giratorio('acquire', 'release') },
  { id: 'dos-cerrojos', titulo: 'Dos cerrojos en orden contrario', programa: dosCerrojos },
];

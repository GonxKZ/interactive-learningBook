/**
 * Delante, la memoria del proceso, con lo que se puede ejecutar puesto de más pesado a más ligero. Detrás, a la izquierda,
 * el núcleo con sus dos hilos hardware, y a la derecha, lo que guarda el planificador del sistema.
 *
 * Los registros son siempre la misma regleta, y dónde está dice quién puede parar a cada uno: los de un hilo parado los
 * tiene el sistema, y los de una fibra están encima de su propia pila. Un carrete es un hilo, y donde no hay ninguno queda
 * su sitio vacío.
 */
import type { EstadoDelPaso } from '#dominio/montaje/contrato.ts';
import { caja, conCamara, dePie, flecha, letra, pasosDe } from '#dominio/montaje/formas.ts';
import type { Mas } from '#dominio/montaje/formas.ts';
import type { Impreso, Montaje, Solido, V3 } from '#dominio/montaje/montaje.ts';

type Hilo = 'a' | 'b';
const REGLETAS = ['a', 'b', 'fibra'] as const;
type Regleta = (typeof REGLETAS)[number];
/** Dónde puede haber una regleta de registros. */
type Ranura = 'hermano-0' | 'hermano-1' | 'espera-0' | 'espera-1' | 'pila-a' | 'pila-fibra';

export interface Estado {
  readonly registros: Readonly<Record<Regleta, Ranura>>;
  /** Con qué está el hilo A: con lo suyo, o subido a algo que no tiene hilo. */
  readonly aEsta: 'en-lo-suyo' | 'en-la-fibra' | 'en-la-corutina';
  /** El sistema acaba de cambiar un hilo por otro. */
  readonly cambia: boolean;
  /** Lo que se enciende, por el `id` del sólido. */
  readonly luces: readonly string[];
}

export const REPOSO: Estado = {
  registros: { a: 'hermano-0', b: 'espera-0', fibra: 'pila-fibra' },
  aEsta: 'en-lo-suyo',
  cambia: false,
  luces: [],
};
/** El sistema ha quitado a A y ha puesto a B. */
const CAMBIADOS: Estado = {
  ...REPOSO,
  registros: { ...REPOSO.registros, a: 'espera-1', b: 'hermano-0' },
};
const FIBRA_EN_MARCHA: Estado = {
  ...REPOSO,
  registros: { ...REPOSO.registros, a: 'pila-a', fibra: 'hermano-0' },
  aEsta: 'en-la-fibra',
};

const PASOS: Readonly<Record<string, readonly Estado[]>> = {
  'de-mas-a-menos': [
    { ...REPOSO, luces: ['memoria', 'labio'] },
    { ...REPOSO, luces: ['pila-b', 'carrete-b', 'registros-b'] },
    { ...REPOSO, luces: ['pila-fibra', 'registros-fibra'] },
    { ...REPOSO, luces: ['marco'] },
    { ...REPOSO, luces: ['tarea-1'] },
  ],
  'quien-lo-para': [
    { ...CAMBIADOS, cambia: true, luces: ['planificador'] },
    { ...CAMBIADOS, luces: ['pila-a', 'carrete-a', 'registros-a'] },
    { ...FIBRA_EN_MARCHA, luces: ['pila-fibra', 'carrete-a', 'registros-fibra'] },
    { ...REPOSO, aEsta: 'en-la-corutina', luces: ['marco', 'carrete-a'] },
    {
      ...REPOSO,
      registros: { ...REPOSO.registros, b: 'hermano-1' },
      luces: ['registros-a', 'registros-b', 'instrucciones'],
    },
  ],
};
export const estadoDelPaso = pasosDe(PASOS) satisfies EstadoDelPaso<Estado>;

/* ---- Las medidas ---- */

const ENTRE = 6.7;
/** De más pesado a más ligero. */
const ESTACIONES = ['a', 'b', 'fibra', 'corutina', 'cola'] as const;
type Estacion = (typeof ESTACIONES)[number];
const xDe = (cual: Estacion): number => (ESTACIONES.indexOf(cual) - 2) * ENTRE;
const ANCHO = ESTACIONES.length * ENTRE;
const SUELO = 0.4;
const HOJA = { ancho: 5.8, alto: 0.45, fondo: 4.4, z: -2.3 } as const;
const HOJAS = { a: 5, b: 5, fibra: 3 } as const;
const Z_CARRETE = 2.3;
const CARRETE = 1.9;
/** Los dos tableros de detrás, y lo que queda entre ellos. */
const TABLERO = { ancho: ANCHO / 2 - 0.8, alto: 1.3, fondo: 4.7, z: -9 } as const;
const REGLETA: V3 = [8.6, 0.5, 1.9];
/** De −1 a 1: el núcleo a la izquierda y el planificador a la derecha. */
const LADO = { nucleo: -1, planificador: 1 } as const;
type Tablero = keyof typeof LADO;
/** Las ranuras de cada tablero están del lado del otro: de uno a otro se pasa por el medio. */
const enElTablero = (cual: Tablero, fila: 0 | 1): V3 => [
  LADO[cual] * (0.8 + 0.3 + REGLETA[0] / 2),
  TABLERO.alto,
  TABLERO.z + (fila - 0.5) * 2.2,
];
/** Y del otro lado, lo que es cada uno. */
const LETRERO = { ancho: 6.6, x: 0.8 + TABLERO.ancho - 0.3 - 6.6 / 2 } as const;

const PIEZA = {
  a: 'proceso/hilo-a',
  b: 'proceso/hilo-b',
  fibra: 'proceso/fibra',
  corutina: 'proceso/corutina',
  cola: 'proceso/cola',
} as const;

const luzDe = ({ luces }: Estado, id: string): number => (luces.includes(id) ? 1 : 0);
const altoDeLaPila = (cual: keyof typeof HOJAS): number => SUELO + HOJAS[cual] * HOJA.alto;

/* ---- El proceso ---- */

const elProceso = (estado: Estado): readonly Solido[] => [
  caja('memoria', 'proceso', [0, 0, 1], [ANCHO, SUELO, 11.4], 'carton', { luz: luzDe(estado, 'memoria') }),
  dePie('labio', 'proceso', [0, 0, 7.8], [ANCHO, 1.8, 0.3], 'carton', {
    renglones: ['memoria del proceso'],
    cuerpo: 1.2,
    letra: 'interfaz',
    echada: 38,
    tono: -0.2,
    luz: luzDe(estado, 'labio'),
  }),
];

/** El nombre de cada uno, en el suelo y delante. */
const elNombre = (cual: Estacion, dice: string): Solido =>
  caja(`nombre-${cual}`, PIEZA[cual], [xDe(cual), SUELO, 5], [HOJA.ancho, 0.12, 1.6], 'papel', {
    impresos: [letra(dice, 1.2, [0, 0], { letra: 'interfaz' })],
  });

/** La pila, hoja a hoja. La de arriba dice cuánto mide, y deja sitio detrás para la regleta. */
function laPila(estado: Estado, cual: keyof typeof HOJAS, mide: string): readonly Solido[] {
  const ultima = HOJAS[cual] - 1;
  return Array.from({ length: HOJAS[cual] }, (_, i) =>
    caja(
      `pila-${cual}/${String(i)}`,
      PIEZA[cual],
      [xDe(cual), SUELO + i * HOJA.alto, HOJA.z],
      [HOJA.ancho, HOJA.alto - 0.06, HOJA.fondo],
      'papel',
      {
        tono: i % 2 === 0 ? 0 : -0.14,
        luz: luzDe(estado, `pila-${cual}`),
        impresos: i === ultima ? [letra('pila', 1.15, [0, 0.2]), letra(mide, 1.15, [0, 1.55])] : [],
        aparte: [0, 0.28 * (i + 1), 0],
        turno: 0.2,
      },
    ),
  );
}

/** Dónde está el carrete de cada hilo. El de A se sube a lo que no tiene ninguno. */
const xDelCarrete = (hilo: Hilo, { aEsta }: Estado): number =>
  hilo === 'b' || aEsta === 'en-lo-suyo' ? xDe(hilo) : xDe(aEsta === 'en-la-fibra' ? 'fibra' : 'corutina');

function elCarrete(estado: Estado, hilo: Hilo): readonly Solido[] {
  const x = xDelCarrete(hilo, estado);
  const disco = (id: string, alto: number, mide: V3, mas: Mas = {}): Solido => ({
    id: `${id}-${hilo}`,
    pieza: PIEZA[hilo],
    forma: 'cilindro',
    en: [x, SUELO + alto, Z_CARRETE],
    mide,
    material: 'carton',
    tono: 0.1,
    luz: luzDe(estado, `carrete-${hilo}`),
    ...mas,
  });
  return [
    disco('tapa-de-abajo', 0.08, [2.9, 0.26, 2.9]),
    {
      ...disco('vueltas', 0.34, [2.1, 0.24, 2.1]),
      material: 'cobre',
      copias: { cuantas: [1, 5, 1], paso: [0, 0.25, 0] },
    },
    disco('tapa-de-arriba', CARRETE - 0.3, [2.9, 0.3, 2.9], {
      impresos: [letra(hilo.toUpperCase(), 1.9, [0, 0], { letra: 'interfaz' })],
    }),
  ];
}

/** Donde iría el carrete de lo que no tiene hilo. */
const elSitioVacio = ({ aEsta }: Estado, cual: 'fibra' | 'corutina'): Solido => ({
  id: `sitio-${cual}`,
  pieza: PIEZA[cual],
  forma: 'cilindro',
  en: [xDe(cual), SUELO, Z_CARRETE],
  mide: [3, 0.08, 3],
  material: 'papel',
  tono: -0.2,
  impresos:
    aEsta === `en-la-${cual}`
      ? []
      : [
          letra('sin', 0.95, [0, -0.6], { letra: 'interfaz' }),
          letra('hilo', 0.95, [0, 0.6], { letra: 'interfaz' }),
        ],
});

/** Lo que guarda la corutina: una hoja, y la cinta que dice por dónde iba. */
function elMarco(estado: Estado): readonly Solido[] {
  const [x, luz] = [xDe('corutina'), luzDe(estado, 'marco')];
  const mas: Mas = { luz, aparte: [0, 0.9, 0], turno: 0.4 };
  return [
    caja('marco', PIEZA.corutina, [x, SUELO, -2.6], [HOJA.ancho, HOJA.alto, 3], 'papel', {
      ...mas,
      impresos: [letra('marco', 1.13, [-0.35, -0.72]), letra('40 bytes', 1.05, [-0.35, 0.7])],
    }),
    caja('marcapaginas', PIEZA.corutina, [x + 2.6, SUELO + HOJA.alto, -2.3], [0.4, 0.06, 3.6], 'cobre', mas),
  ];
}

/** Las tareas, de pie en un fichero. La de delante es la siguiente. */
function laCola(estado: Estado): readonly Solido[] {
  const x = xDe('cola');
  return [
    caja('fichero', PIEZA.cola, [x, SUELO, -0.4], [HOJA.ancho, 0.5, 6.8], 'carton', { tono: -0.25 }),
    ...[3, 2, 1].map((cual) =>
      dePie(
        `tarea-${String(cual)}`,
        cual === 1 ? 'proceso/cola/tarea' : PIEZA.cola,
        [x, SUELO + 0.5, 2.7 - (cual - 1) * 2],
        [5.6, 2.4, 0.16],
        'papel',
        {
          // Arriba, para que asome por encima de la de delante.
          renglones: [`anima(${String(cual)})`, ''],
          cuerpo: 1.05,
          echada: 34,
          tono: cual === 2 ? -0.12 : 0,
          luz: luzDe(estado, `tarea-${String(cual)}`),
          aparte: [0, 0.7, cual === 1 ? 0.6 : 0],
          turno: 0.6,
        },
      ),
    ),
  ];
}

/* ---- Los dos tableros ---- */

const RANURAS = { nucleo: ['hermano-0', 'hermano-1'], planificador: ['espera-0', 'espera-1'] } as const;

function elTablero(estado: Estado, cual: Tablero, dice: readonly Impreso[]): readonly Solido[] {
  const ocupadas = Object.values(estado.registros);
  const esNucleo = cual === 'nucleo';
  return [
    caja(
      cual,
      cual,
      [LADO[cual] * (0.8 + TABLERO.ancho / 2), 0, TABLERO.z],
      [TABLERO.ancho, TABLERO.alto, TABLERO.fondo],
      esNucleo ? 'resina' : 'carton',
      { luz: luzDe(estado, cual) },
    ),
    caja(
      `${cual}/letrero`,
      cual,
      [LADO[cual] * LETRERO.x, TABLERO.alto, TABLERO.z],
      [LETRERO.ancho, 0.12, 4.1],
      'papel',
      {
        impresos: dice,
      },
    ),
    ...RANURAS[cual].map((ranura, i) =>
      caja(
        `ranura-${ranura}`,
        esNucleo ? `nucleo/${ranura}` : cual,
        enElTablero(cual, i === 0 ? 0 : 1),
        [REGLETA[0] + 0.2, 0.1, REGLETA[2] + 0.15],
        'silicio',
        {
          impresos: ocupadas.includes(ranura)
            ? []
            : [letra('libre', 1.15, [0, 0], { letra: 'interfaz', tinta: 'claro' })],
        },
      ),
    ),
  ];
}

const sitioDe = (ranura: Ranura): V3 => {
  switch (ranura) {
    case 'hermano-0':
    case 'hermano-1':
      return enElTablero('nucleo', ranura === 'hermano-0' ? 0 : 1);
    case 'espera-0':
    case 'espera-1':
      return enElTablero('planificador', ranura === 'espera-0' ? 0 : 1);
    case 'pila-a':
      return [xDe('a'), altoDeLaPila('a'), HOJA.z - 1.3];
    case 'pila-fibra':
      return [xDe('fibra'), altoDeLaPila('fibra'), HOJA.z - 1.3];
  }
};

/** Los de un hilo, mientras los usa el núcleo, son del hilo hardware. Los de la fibra son siempre suyos. */
const piezaDeLaRegleta = (cual: Regleta, donde: Ranura): string =>
  cual !== 'fibra' && (donde === 'hermano-0' || donde === 'hermano-1') ? `nucleo/${donde}` : PIEZA[cual];

function laRegleta(estado: Estado, cual: Regleta): Solido {
  const donde = estado.registros[cual];
  const [x, y, z] = sitioDe(donde);
  const enUnaPila = donde === 'pila-a' || donde === 'pila-fibra';
  // Encima de una pila no hace falta decir de quién son.
  const dice = enUnaPila || cual === 'fibra' ? 'registros' : `registros ${cual.toUpperCase()}`;
  return caja(
    `registros-${cual}`,
    piezaDeLaRegleta(cual, donde),
    [x, y + (enUnaPila ? 0 : 0.1), z],
    [enUnaPila ? 6 : REGLETA[0], REGLETA[1], enUnaPila ? 1.7 : REGLETA[2]],
    'cobre',
    {
      impresos: [letra(dice, enUnaPila ? 1.05 : 1.2)],
      luz: luzDe(estado, `registros-${cual}`),
      aparte: [0, enUnaPila ? 0.28 * (HOJAS.fibra + 2) : 0.9, 0],
      turno: 0.2,
    },
  );
}

/** Lo que va haciendo el núcleo, ciclo a ciclo. Uno solo deja huecos, y con dos los llena el otro. */
function lasInstrucciones(estado: Estado): readonly Solido[] {
  const quienEsta = (ranura: Ranura): string => {
    const [cual = ''] = REGLETAS.filter((una) => estado.registros[una] === ranura);
    // A una fibra la lleva el hilo A, y el núcleo no ve otra cosa.
    return cual === 'fibra' ? 'A' : cual.toUpperCase();
  };
  const deCada = [quienEsta('hermano-0'), quienEsta('hermano-1')] as const;
  return ([0, 1, 0, 0, 1] as const).map((hermano, i) => {
    const dice = deCada[hermano];
    return caja(
      `instruccion-${String(i)}`,
      `nucleo/hermano-${String(hermano)}`,
      [-LETRERO.x + (i - 2) * 1.27, TABLERO.alto + 0.12, TABLERO.z + 1],
      [1.15, dice === '' ? 0.06 : 0.35, 1.6],
      'papel',
      {
        tono: dice === '' ? -0.5 : dice === 'B' ? -0.2 : 0,
        impresos: dice === '' ? [] : [letra(dice, 1.15, [0, 0], { letra: 'interfaz' })],
        luz: hermano === 1 ? luzDe(estado, 'instrucciones') : 0,
      },
    );
  });
}

/** Cuando el sistema cambia un hilo por otro: por dónde han ido sus registros. */
function losCambios({ cambia }: Estado): readonly Solido[] {
  const [nx, y, z0] = enElTablero('nucleo', 0);
  const [px, , z1] = enElTablero('planificador', 1);
  const [suyo, delOtro] = [nx + REGLETA[0] / 2 + 0.1, px - REGLETA[0] / 2 - 0.1];
  const como = { tendida: cambia, arco: 0.55, radio: 0.13 };
  const mas: Mas = { luz: cambia ? 1 : 0 };
  return [
    ...flecha('sale-a', 'planificador', [suyo, y + 0.4, z0 + 0.5], [delOtro, y + 0.4, z1], como, mas),
    ...flecha('entra-b', 'planificador', [delOtro, y + 0.2, z0], [suyo, y + 0.4, z0 - 0.5], como, mas),
  ];
}

const solidosDe = (estado: Estado): readonly Solido[] => [
  ...elProceso(estado),
  ...laPila(estado, 'a', '8 MiB'),
  ...laPila(estado, 'b', '8 MiB'),
  ...laPila(estado, 'fibra', '64 KiB'),
  ...elMarco(estado),
  ...laCola(estado),
  elNombre('a', 'hilo A'),
  elNombre('b', 'hilo B'),
  elNombre('fibra', 'fibra'),
  elNombre('corutina', 'corutina'),
  elNombre('cola', 'tareas'),
  elSitioVacio(estado, 'fibra'),
  elSitioVacio(estado, 'corutina'),
  ...elCarrete(estado, 'a'),
  ...elCarrete(estado, 'b'),
  ...elTablero(estado, 'nucleo', [letra('núcleo', 1.2, [0, -1.05], { letra: 'interfaz' })]),
  ...elTablero(estado, 'planificador', [
    letra('sistema', 1.27, [0.3, -0.82], { letra: 'interfaz' }),
    letra('operativo', 1.2, [0.3, 0.8], { letra: 'interfaz' }),
  ]),
  ...lasInstrucciones(estado),
  ...REGLETAS.map((cual) => laRegleta(estado, cual)),
  ...losCambios(estado),
];

/** La misma en todos los pasos: si se calculara en cada uno, la lámina daría saltos. */
const { pose: POSE } = conCamara(solidosDe(REPOSO), { grados: -6, altura: 49 });

export const montaje = (estado: Estado): Montaje => ({
  metros: 1e-2,
  pose: POSE,
  solidos: solidosDe(estado),
});

/**
 * Unas gradas. Cada tarea tiene la suya, y cuanta más prioridad, más arriba. A lo largo de cada una van los tics, y un bloque
 * es un tic de trabajo. Con la prioridad prestada, el bloque de `meteo` sube a la altura de quien la espera. A la derecha, la
 * tubería baja de una grada a otra con el mutex puesto. Los bloques son los que escribe el programa del capítulo.
 */
import type { EstadoDelPaso } from '#dominio/montaje/contrato.ts';
import { caja, cartela, conCamara, letra, pasosDe, tarjeta } from '#dominio/montaje/formas.ts';
import type { Material, Montaje, Solido, V3 } from '#dominio/montaje/montaje.ts';

/** Quién corre y quién espera en cada tic, copiado de la salida de la maqueta. */
const HISTORIAS = {
  sin: {
    'bc-sched': '#...............',
    'bc-dist': '...#xxxxxxxx....',
    medias: '..#.########....',
    meteo: '.#..............',
  },
  herencia: {
    'bc-sched': '#...........#...',
    'bc-dist': '...#x#.........#',
    medias: '..#...######.##.',
    meteo: '.#..#...........',
  },
  techo: {
    'bc-sched': '#...........#...',
    'bc-dist': '...##..........#',
    medias: '.....#######.##.',
    meteo: '.##.............',
  },
} as const;
type Historia = keyof typeof HISTORIAS;
type Tarea = keyof (typeof HISTORIAS)['sin'];

export interface Estado {
  readonly historia: Historia;
  /** Cuántos tics han pasado. */
  readonly pasados: number;
  /** El tic en el que decide el planificador. */
  readonly decide: number;
  readonly mutex: 'libre' | 'meteo' | 'bc_dist';
  /** Si `meteo` compite con la prioridad de `bc_dist`. */
  readonly prestada: boolean;
  /** Lo que contesta `bc_sched` al mirar si se ha acabado. */
  readonly comprobado: 'sí' | 'no' | null;
  readonly enciende: string | null;
}

const TICS = 16;
const PLAZO = 12;
export const REPOSO: Estado = {
  historia: 'sin',
  pasados: TICS,
  decide: 4,
  mutex: 'meteo',
  prestada: false,
  comprobado: 'no',
  enciende: null,
};

const en = (historia: Historia, pasados: number, enciende: string, mas: Partial<Estado> = {}): Estado => ({
  historia,
  pasados,
  decide: pasados - 1,
  mutex: 'meteo',
  prestada: false,
  comprobado: null,
  enciende,
  ...mas,
});

export const estadoDelPaso = pasosDe<Estado>({
  'el-reinicio': [
    en('sin', 2, 'meteo'),
    en('sin', 3, 'medias'),
    en('sin', 3, 'trozo-protegido'),
    en('sin', 4, 'bc-dist'),
    en('sin', 4, 'duena'),
    en('sin', 5, 'planificador'),
    en('sin', 12, 'parte-anadida'),
    en('sin', 12, 'comprobacion', { comprobado: 'no' }),
    // El último al que eligió el planificador sigue siendo el del 11.
    en('sin', TICS, 'reinicio', { decide: PLAZO - 1, comprobado: 'no' }),
  ],
  'con-herencia': [
    en('herencia', 4, 'bc-dist'),
    en('herencia', 4, 'duena'),
    en('herencia', 4, 'prioridad-prestada', { prestada: true }),
    en('herencia', 5, 'planificador', { prestada: true }),
    en('herencia', 5, 'trozo-protegido', { mutex: 'libre' }),
    en('herencia', 5, 'parte-inevitable', { mutex: 'libre' }),
    en('herencia', 6, 'tuberia', { mutex: 'bc_dist' }),
    en('herencia', TICS, 'medias', { decide: 6, mutex: 'libre', comprobado: 'sí' }),
  ],
  'con-techo': [
    en('techo', 2, 'techo', { prestada: true }),
    en('techo', 3, 'medias', { prestada: true }),
    en('techo', 3, 'trozo-protegido', { mutex: 'libre' }),
    en('techo', 5, 'bc-dist', { mutex: 'bc_dist' }),
    en('techo', TICS, 'espera', { decide: 4, mutex: 'libre', comprobado: 'sí' }),
  ],
}) satisfies EstadoDelPaso<Estado>;

const TAREAS: readonly {
  readonly id: Tarea;
  readonly nombre: string;
  readonly prioridad: number;
  readonly material: Material;
}[] = [
  { id: 'bc-sched', nombre: 'bc_sched', prioridad: 4, material: 'oro' },
  { id: 'bc-dist', nombre: 'bc_dist', prioridad: 3, material: 'cobre' },
  { id: 'medias', nombre: 'medias', prioridad: 2, material: 'laca' },
  { id: 'meteo', nombre: 'meteo', prioridad: 1, material: 'aluminio' },
];

/** Lo que mide un tic a lo ancho, y lo hondo que es cada grada. */
const [TIC, FONDO] = [1.2, 1.7];
/** Lo que sobresalen las gradas para el nombre, a la izquierda, y para la tubería, a la derecha. */
const [NOMBRE, TUBERIA] = [8.6, 3];
const xDe = (tic: number): number => (tic - (TICS - 1) / 2) * TIC + 2;
const alturaDe = (prioridad: number): number => 0.5 + (prioridad - 1) * 0.9;
const zDe = (prioridad: number): number => (2.5 - prioridad) * FONDO;
const [IZQUIERDA, DERECHA] = [xDe(0) - TIC / 2 - NOMBRE, xDe(TICS - 1) + TIC / 2 + TUBERIA];
const EN_LA_TUBERIA = DERECHA - 1.5;

const luzDe = ({ enciende }: Estado, pieza: string, cuanta = 0.6): number =>
  enciende === pieza ? cuanta : 0;

/** Las gradas, con el número y el nombre de cada tarea. */
function gradas(estado: Estado): readonly Solido[] {
  return TAREAS.flatMap(({ id, nombre, prioridad, material }, i): readonly Solido[] => {
    const [alto, z] = [alturaDe(prioridad), zDe(prioridad)];
    const tiene = id === 'meteo' && estado.prestada ? 3 : prioridad;
    const delNumero = id === 'meteo' ? 'prioridad-prestada' : id;
    // El prestado sube por fuera de las gradas, para que se siga viendo el de la fila de detrás.
    const enElNumero: V3 = [IZQUIERDA + (tiene === prioridad ? 0.95 : -0.95), alturaDe(tiene), z];
    return [
      caja(
        `grada/${id}`,
        id,
        [(IZQUIERDA + DERECHA) / 2, 0, z],
        [DERECHA - IZQUIERDA, alto, FONDO],
        'carton',
        {
          tono: i % 2 === 0 ? 0 : -0.12,
          luz: luzDe(estado, id, 0.15),
        },
      ),
      // Un canto de su color, para seguir la grada hasta el final.
      caja(
        `canto/${id}`,
        id,
        [(IZQUIERDA + DERECHA) / 2, alto, z + FONDO / 2 - 0.08],
        [DERECHA - IZQUIERDA, 0.08, 0.16],
        material,
      ),
      ...(tiene === prioridad
        ? []
        : [
            caja(
              'sube/numero',
              'prioridad-prestada',
              [enElNumero[0], 0, z],
              [0.5, alturaDe(tiene), 0.5],
              'oro',
            ),
          ]),
      tarjeta(
        `numero/${id}`,
        delNumero,
        enElNumero,
        { renglones: [String(tiene)], cuerpo: 1.05, ancho: 1.6, fondo: 1.6, grosor: 0.14 },
        {
          luz: luzDe(estado, delNumero),
        },
      ),
      tarjeta(
        `nombre/${id}`,
        id,
        [IZQUIERDA + 5.2, alto, z],
        { renglones: [nombre], cuerpo: 1.15, ancho: 6.6, fondo: 1.5, grosor: 0.14 },
        {
          luz: luzDe(estado, id, 0.5),
        },
      ),
    ];
  });
}

/** Un tic de trabajo, o uno de espera, que es una losa negra con su equis. */
function bloque(estado: Estado, tarea: (typeof TAREAS)[number], tic: number): readonly Solido[] {
  const { id, prioridad, material } = tarea;
  const { historia, enciende, prestada } = estado;
  const hace = HISTORIAS[historia][id][tic];
  const donde: V3 = [xDe(tic), alturaDe(prioridad), zDe(prioridad)];
  if (hace === 'x') {
    // Del total, uno es lo que a `meteo` le faltaba. Lo demás lo ponen las medias.
    const pieza = tic === 4 ? 'parte-inevitable' : 'parte-anadida';
    return [
      caja(`espera/${String(tic)}`, pieza, donde, [1.06, 0.2, 1.2], 'resina', {
        impresos: [letra('x', 0.9, [0, 0], { tinta: 'claro' })],
        luz: enciende === pieza || enciende === 'espera' ? 0.5 : 0,
        turno: 0.1 + tic * 0.05,
      }),
    ];
  }
  if (hace !== '#') return [];
  const deMeteo = id === 'meteo';
  // Con la prioridad prestada, su tic se juega a la altura de `bc_dist`. Al techo sube desde el primero.
  const subido = deMeteo && (historia === 'techo' || tic === 4);
  const y = subido ? alturaDe(3) : donde[1];
  const pieza = deMeteo ? 'trozo-protegido' : id;
  const seElige = tic === estado.decide && enciende === 'planificador';
  return [
    ...(subido
      ? [
          caja(
            `sube/${String(tic)}`,
            historia === 'techo' ? 'techo' : 'prioridad-prestada',
            donde,
            [0.5, y - donde[1], 0.5],
            'oro',
            {
              luz: prestada ? 0.4 : 0,
            },
          ),
        ]
      : []),
    caja(
      deMeteo && tic !== 1 ? 'meteo/segundo' : `tic/${id}/${String(tic)}`,
      pieza,
      [donde[0], y, donde[2]],
      [1.06, 0.75, 1.2],
      material,
      {
        luz: enciende === pieza || enciende === id || seElige ? 0.7 : 0,
        turno: 0.1 + tic * 0.05,
      },
    ),
  ];
}

function bloques(estado: Estado): readonly Solido[] {
  const { historia, pasados, enciende } = estado;
  const segundo = HISTORIAS[historia].meteo.lastIndexOf('#');
  const falta = segundo === 1 || segundo >= pasados;
  return [
    ...TAREAS.flatMap((tarea) =>
      Array.from({ length: pasados }, (_, tic) => bloque(estado, tarea, tic)).flat(),
    ),
    // El tic que le falta a `meteo` va detrás de los demás, sin poder hacerse.
    ...(falta && pasados > 2
      ? [
          caja(
            'meteo/segundo',
            'trozo-protegido',
            [xDe(Math.min(pasados, PLAZO) - 1), alturaDe(1), zDe(1)],
            [1.06, 0.22, 1.2],
            'aluminio',
            {
              tono: -0.35,
              luz: luzDe(estado, 'trozo-protegido'),
            },
          ),
        ]
      : []),
    // Con el techo, las medias llegan en el 2 y no pasan.
    ...(historia === 'techo' && pasados === 3
      ? [
          caja('medias/llegan', 'medias', [xDe(2), alturaDe(2), zDe(2)], [1.06, 0.22, 1.2], 'laca', {
            luz: enciende === 'medias' ? 0.7 : 0,
          }),
        ]
      : []),
  ];
}

/** La puerta del tic 12, un listón en cada grada, y lo que pasa allí. */
function plazo(estado: Estado): readonly Solido[] {
  const { comprobado } = estado;
  const pulsado = comprobado === 'no' && estado.pasados === TICS;
  const alto = alturaDe(4);
  return [
    ...TAREAS.map(({ id, prioridad }) =>
      caja(
        `plazo/${id}`,
        'plazo',
        [xDe(PLAZO) - TIC / 2, alturaDe(prioridad), zDe(prioridad)],
        [0.14, 1.05, FONDO - 0.1],
        'oxido',
        {
          luz: luzDe(estado, 'plazo'),
        },
      ),
    ),
    // En dos renglones cabe entre el plazo y el botón.
    ...cartela(
      'comprobacion',
      'comprobacion',
      [xDe(PLAZO) + 2.45, alto, zDe(4) - 0.6],
      { renglones: ['¿acabó?', comprobado ?? '…'], cuerpo: 0.95, ancho: 4.6 },
      { luz: luzDe(estado, 'comprobacion') },
    ),
    // El botón de volver a empezar, hundido o sin pulsar.
    caja('reinicio/base', 'reinicio', [EN_LA_TUBERIA, alto, zDe(4)], [1.7, 0.25, 1.5], 'resina'),
    {
      id: 'reinicio/boton',
      pieza: 'reinicio',
      forma: 'cilindro',
      en: [EN_LA_TUBERIA, alto + 0.25, zDe(4)],
      mide: [1.15, pulsado ? 0.12 : 0.6, 1.15],
      material: 'cobre',
      tono: -0.25,
      luz: pulsado && estado.enciende === 'reinicio' ? 1 : 0,
    },
  ];
}

/** El planificador es un poste con un brazo. Va al tic en el que decide y señala a quien gana. */
function planificador(estado: Estado): readonly Solido[] {
  const { historia, decide } = estado;
  const [x, atras, alto] = [xDe(decide), zDe(4) - FONDO / 2 - 0.3, 4.9];
  const gana = TAREAS.find(({ id }) => HISTORIAS[historia][id][decide] === '#');
  const subido = gana?.id === 'meteo' && (historia === 'techo' || decide === 4);
  const encima = gana === undefined ? alturaDe(4) : alturaDe(subido ? 3 : gana.prioridad);
  const punta: V3 = [x, encima + 1, zDe(gana?.prioridad ?? 4)];
  return [
    caja('poste', 'planificador', [x, 0, atras], [0.3, alto, 0.3], 'estaño', {
      luz: luzDe(estado, 'planificador', 0.4),
    }),
    {
      id: 'brazo',
      pieza: 'planificador',
      forma: 'hilo',
      en: [x, alto - 0.15, atras],
      hasta: punta,
      radio: 0.1,
      arco: 0.5,
      material: 'estaño',
      luz: luzDe(estado, 'planificador', 0.6),
    },
    {
      id: 'brazo/punta',
      pieza: 'planificador',
      forma: 'esfera',
      en: [punta[0], punta[1] - 0.25, punta[2]],
      mide: [0.5, 0.5, 0.5],
      material: 'papel',
      luz: luzDe(estado, 'planificador', 1),
    },
  ];
}

/** La tubería, que baja de la grada de `bc_dist` a la de `meteo`, con el mutex encima. */
function compartido(estado: Estado): readonly Solido[] {
  const { mutex } = estado;
  const [de, a] = [zDe(3), zDe(1)];
  const espera = Array.from(HISTORIAS[estado.historia]['bc-dist'].slice(0, estado.pasados)).filter(
    (hace) => hace === 'x',
  ).length;
  const delante = zDe(1) + FONDO / 2 + 2.9 + 0.7;
  return [
    {
      id: 'tuberia',
      pieza: 'tuberia',
      forma: 'hilo',
      en: [EN_LA_TUBERIA, alturaDe(3) + 0.35, de],
      hasta: [EN_LA_TUBERIA, alturaDe(1) + 0.35, a],
      radio: 0.34,
      arco: 0.9,
      material: 'cobre',
      luz: luzDe(estado, 'tuberia', 0.8),
    },
    caja('mutex', 'mutex', [EN_LA_TUBERIA, alturaDe(2) + 1.45, zDe(2) + 0.15], [1.5, 1.1, 0.8], 'oro', {
      luz: luzDe(estado, 'mutex') || luzDe(estado, 'duena', 0.4),
    }),
    // Tomado, el candado está cerrado. Libre, el asa queda levantada.
    {
      id: 'mutex/asa',
      pieza: 'mutex',
      forma: 'hilo',
      en: [EN_LA_TUBERIA - 0.45, alturaDe(2) + 2.5 + (mutex === 'libre' ? 0.5 : 0), zDe(2) + 0.15],
      hasta: [EN_LA_TUBERIA + 0.45, alturaDe(2) + 2.5 + (mutex === 'libre' ? 0.5 : 0), zDe(2) + 0.15],
      radio: 0.12,
      arco: 0.9,
      material: 'estaño',
    },
    ...cartela(
      'dice/duena',
      'duena',
      [IZQUIERDA + 5.6, 0, delante],
      { renglones: [`mutex: ${mutex}`], cuerpo: 1, ancho: 11 },
      { luz: luzDe(estado, 'duena', 0.8) },
    ),
    ...cartela(
      'dice/techo',
      'techo',
      [IZQUIERDA + 15, 0, delante],
      { renglones: ['techo: 3'], cuerpo: 1, ancho: 7.2 },
      { luz: luzDe(estado, 'techo', 0.8) },
    ),
    ...cartela(
      'dice/espera',
      'espera',
      [DERECHA - 6.2, 0, delante],
      {
        renglones: [`espera ${String(espera)} ${espera === 1 ? 'tic' : 'tics'}`],
        cuerpo: 1,
        ancho: 11,
      },
      { luz: luzDe(estado, 'espera', 0.8) },
    ),
  ];
}

/** Los números de los tics, al pie de las gradas y vueltos hacia quien lee. */
const regla: Solido = caja(
  'regla',
  null,
  [xDe((TICS - 1) / 2), 0.35, zDe(1) + FONDO / 2 + 0.6],
  [TICS * TIC, 0.14, 1.05],
  'papel',
  {
    giro: [35, 0, 0],
    impresos: Array.from({ length: TICS }, (_, tic) =>
      letra(String(tic), 0.8, [xDe(tic) - xDe((TICS - 1) / 2), 0]),
    ),
  },
);

export const montaje = (estado: Estado): Montaje =>
  conCamara(
    [
      ...gradas(estado),
      ...bloques(estado),
      ...plazo(estado),
      ...planificador(estado),
      ...compartido(estado),
      regla,
    ],
    { grados: -8, altura: 38 },
  );

/**
 * La maqueta de la Pathfinder, tic a tic.
 *
 * Todo es de papel, porque una tarea no tiene cuerpo. Cada tic de trabajo es un bloque, y su altura es la prioridad
 * con la que se compitió por él. Con eso se ve de lejos lo que pasa. Los bloques de `meteo` son bajos hasta que
 * alguien le presta la suya. Lo que aún no ha ocurrido está tumbado en el tablero.
 */
import type { Impreso, Montaje, Solido, V3 } from '#dominio/montaje/montaje.ts';

export interface Estado {
  readonly recorrido: 'el-reinicio' | 'con-herencia' | 'con-techo';
  /** Paso del recorrido de la lámina en el que se está. `null` en reposo. */
  readonly paso: number | null;
}

export const INICIAL: Estado = { recorrido: 'el-reinicio', paso: null };

interface Tenencia {
  readonly quien: 'meteo' | 'bc-dist';
  readonly desde: number;
  readonly hasta: number;
}

interface Historia {
  /** Lo que escribe el programa del capítulo, una línea por tarea: `#` trabaja, `x` espera el mutex. */
  readonly tics: Readonly<Record<Tarea, string>>;
  /** Cuántos tics han pasado en cada paso del recorrido. */
  readonly pasos: readonly number[];
  readonly mutex: readonly Tenencia[];
  /** Con qué prioridad trabaja `meteo` en cada tic en el que tiene el mutex. */
  readonly meteo: Readonly<Record<number, number>>;
  /** Desde qué tic compite con una prioridad que no es la suya, y hasta cuándo. */
  readonly prestada: readonly [number, number] | null;
}

type Tarea = 'bc-sched' | 'bc-dist' | 'medias' | 'meteo';
const TAREAS = ['bc-sched', 'bc-dist', 'medias', 'meteo'] as const;
const PRIORIDAD: Readonly<Record<Tarea, number>> = { 'bc-sched': 4, 'bc-dist': 3, medias: 2, meteo: 1 };
const NOMBRE: Readonly<Record<Tarea, string>> = {
  'bc-sched': 'bc_sched',
  'bc-dist': 'bc_dist',
  medias: 'medias',
  meteo: 'meteo',
};

const HISTORIAS: Readonly<Record<Estado['recorrido'], Historia>> = {
  'el-reinicio': {
    tics: {
      'bc-sched': '#...............',
      'bc-dist': '...#xxxxxxxx....',
      medias: '..#.########....',
      meteo: '.#..............',
    },
    pasos: [2, 3, 3, 4, 4, 5, 12, 12, 12],
    mutex: [{ quien: 'meteo', desde: 1, hasta: 12 }],
    meteo: { 1: 1 },
    prestada: null,
  },
  'con-herencia': {
    tics: {
      'bc-sched': '#...........#...',
      'bc-dist': '...#x#.........#',
      medias: '..#...######.##.',
      meteo: '.#..#...........',
    },
    pasos: [4, 4, 4, 4, 5, 5, 6, 15],
    mutex: [
      { quien: 'meteo', desde: 1, hasta: 5 },
      { quien: 'bc-dist', desde: 5, hasta: 6 },
    ],
    meteo: { 1: 1, 4: 3 },
    prestada: [4, 5],
  },
  'con-techo': {
    tics: {
      'bc-sched': '#...........#...',
      'bc-dist': '...##..........#',
      medias: '.....#######.##.',
      meteo: '.##.............',
    },
    pasos: [2, 2, 3, 5, 5],
    mutex: [
      { quien: 'meteo', desde: 1, hasta: 3 },
      { quien: 'bc-dist', desde: 4, hasta: 5 },
    ],
    meteo: { 1: 3, 2: 3 },
    prestada: [1, 3],
  },
};

const TICS = 16;
const RONDA = 12;
const TIC = 1.3;
const FILA: Readonly<Record<Tarea, number>> = { 'bc-sched': -5.4, 'bc-dist': -1.8, medias: 1.8, meteo: 5.4 };
const TABLERO = 0.2;
/** Lo que levanta cada punto de prioridad. */
const ESCALON = 0.55;
const TUMBADO = 0.08;

const xDe = (tic: number): number => (tic + 0.5 - TICS / 2) * TIC;

const rotulo = (
  texto: string,
  cuerpo: number,
  letra: 'interfaz' | 'codigo' = 'interfaz',
): readonly Impreso[] => [{ texto, en: [0, 0], cuerpo, letra }];

const papel = (id: string, pieza: string, en: V3, mide: V3, texto: string, cuerpo = 0.85): Solido => ({
  id,
  pieza,
  forma: 'caja',
  en,
  mide,
  material: 'papel',
  aparte: [0, 2, 0],
  turno: 0.7,
  impresos: rotulo(texto, cuerpo, 'codigo'),
});

const tablero: Solido = {
  id: 'tablero',
  pieza: 'planificador',
  forma: 'caja',
  en: [0, 0, 0],
  mide: [TICS * TIC + 0.8, TABLERO, 15.4],
  material: 'carton',
  impresos: Array.from({ length: TICS }, (_, tic) => ({
    texto: String(tic),
    en: [xDe(tic), 7.2] as const,
    cuerpo: 0.6,
    letra: 'codigo' as const,
  })),
};

const NOMBRES: readonly Solido[] = TAREAS.map((tarea) =>
  papel(`nombre-${tarea}`, tarea, [-13.8, 0, FILA[tarea]], [5.2, 0.2, 2.2], NOMBRE[tarea]),
);

/** Un bloque por tic. Los de `meteo` son su trozo protegido, y las esperas de `bc_dist`, vidrio. */
function bloque(historia: Historia, tarea: Tarea, tic: number, pasados: number): readonly Solido[] {
  const que = historia.tics[tarea][tic];
  // El 12 de `bc_sched` es la comprobación, que está dibujada siempre.
  if (que === undefined || que === '.' || (tarea === 'bc-sched' && tic === RONDA)) return [];
  const espera = que === 'x';
  const prioridad = tarea === 'meteo' ? (historia.meteo[tic] ?? 1) : PRIORIDAD[tarea];
  const ocurrido = tic < pasados;
  return [
    {
      id: `${tarea}-${String(tic)}`,
      pieza: espera ? 'espera' : tarea === 'meteo' ? 'trozo-protegido' : tarea,
      forma: 'caja',
      en: [xDe(tic), TABLERO, FILA[tarea]],
      mide: [TIC - 0.1, ocurrido ? prioridad * ESCALON : TUMBADO, 2.4],
      material: espera ? 'vidrio' : 'papel',
      tono: tarea === 'medias' ? -0.35 : tarea === 'meteo' ? 0.2 : 0,
      ...(tic === pasados - 1 && !espera ? { luz: 0.8 } : {}),
      aparte: [0, 3, 0],
      turno: 0.1 + 0.02 * tic,
    },
  ];
}

const comprobacion = (pasados: number): Solido => ({
  id: 'comprobacion',
  pieza: 'comprobacion',
  forma: 'caja',
  en: [xDe(RONDA), TABLERO, FILA['bc-sched']],
  mide: [TIC - 0.1, pasados >= RONDA ? PRIORIDAD['bc-sched'] * ESCALON : TUMBADO, 2.4],
  material: 'papel',
  tono: 0.2,
  ...(pasados === RONDA ? { luz: 0.8 } : {}),
  aparte: [0, 3, 0],
  turno: 0.4,
  impresos: rotulo('¿acabó?', 0.34),
});

/** La espera de `bc_dist`, partida en lo que tenía que esperar y lo que le han añadido. */
function cuentaDeLaEspera(historia: Historia, pasados: number): readonly Solido[] {
  const esperados = [...historia.tics['bc-dist'].slice(0, pasados)].filter((que) => que === 'x').length;
  // Con herencia, el único tic que espera es el de `meteo`. Sin ella, todos los que se ven son de las medias.
  const inevitable = historia.prestada === null ? 0 : esperados;
  const anadida = esperados - inevitable;
  const Z = 10.4;
  const izquierda = (-TICS / 2) * TIC;
  const barra = (id: string, desde: number, cuantos: number, material: 'papel' | 'vidrio'): Solido => ({
    id,
    pieza: id,
    forma: 'caja',
    en: [izquierda + (desde + Math.max(cuantos, 1) / 2) * TIC, TABLERO, Z],
    mide: [Math.max(cuantos, 1) * TIC - 0.1, cuantos === 0 ? TUMBADO : 0.8, 1.8],
    material,
    aparte: [0, 2, 0],
    turno: 0.6,
  });
  return [
    {
      id: 'regla-de-la-espera',
      pieza: 'espera',
      forma: 'caja',
      en: [izquierda + 5 * TIC, 0, Z],
      mide: [10 * TIC + 0.4, TABLERO, 2.4],
      material: 'carton',
    },
    papel('nombre-de-la-espera', 'espera', [-13.8, 0, Z], [5.2, 0.2, 2.2], 'espera'),
    barra('parte-inevitable', 0, inevitable, 'papel'),
    barra('parte-anadida', 1, anadida, 'vidrio'),
  ];
}

const MUTEX: V3 = [16, 0, 5.4];

function elMutex(historia: Historia, pasados: number): readonly Solido[] {
  const duena = historia.mutex.find(({ desde, hasta }) => pasados - 1 >= desde && pasados - 1 < hasta)?.quien;
  return [
    {
      id: 'mutex',
      pieza: 'mutex',
      forma: 'cilindro',
      en: MUTEX,
      mide: [4.4, 0.7, 4.4],
      material: 'carton',
      tono: 0.3,
      aparte: [0, 2, 0],
      turno: 0.7,
      impresos: [{ texto: 'mutex', en: [0, 1.3], cuerpo: 0.75, letra: 'codigo' }],
    },
    {
      ...papel('techo', 'techo', [MUTEX[0], 0.7, MUTEX[2] - 0.6], [1.8, 0.16, 1.4], '3', 1),
      aparte: [0, 3.4, 0],
      turno: 0.65,
    },
    papel('duena', 'duena', [MUTEX[0], 0, 9.4], [5.2, 0.2, 2], duena === undefined ? 'nadie' : NOMBRE[duena]),
    ...(duena === undefined
      ? []
      : [
          {
            id: 'hilo-de-la-duena',
            pieza: 'duena',
            forma: 'hilo',
            en: [MUTEX[0] - 2, 0.6, MUTEX[2]],
            hasta: [-11.4, 0.2, FILA[duena]],
            radio: 0.1,
            arco: 4.4,
            material: 'cobre',
          } as const,
        ]),
  ];
}

const FIJOS: readonly Solido[] = [
  tablero,
  ...NOMBRES,
  {
    id: 'tuberia',
    pieza: 'tuberia',
    forma: 'hilo',
    en: [13.4, 0.8, 0],
    hasta: [18.8, 0.8, 0],
    radio: 0.8,
    material: 'papel',
    aparte: [0, 2, 0],
    turno: 0.75,
  },
  {
    id: 'plazo',
    pieza: 'plazo',
    forma: 'caja',
    en: [xDe(RONDA) - TIC / 2, TABLERO, 0],
    mide: [0.07, 3, 15],
    material: 'vidrio',
    aparte: [0, 1.5, 0],
    turno: 0.8,
  },
];

const reinicio = (ahora: boolean): Solido => ({
  ...papel('reinicio', 'reinicio', [16, 0, FILA['bc-sched']], [5.6, ahora ? 1.4 : 0.2, 2.4], 'reinicio'),
  ...(ahora ? { luz: 1 } : {}),
});

const eligeAhora = (pasados: number): Solido => ({
  ...papel(
    'aguja',
    'planificador',
    [xDe(Math.min(pasados, TICS) - 1), 0, -8.9],
    [7, 0.3, 1.8],
    'planificador',
    0.8,
  ),
  tono: 0.2,
});

export function montaje({ recorrido, paso }: Estado): Montaje {
  const historia = HISTORIAS[recorrido];
  const pasados = (paso === null ? undefined : historia.pasos[paso]) ?? RONDA;
  const [desde, hasta] = historia.prestada ?? [TICS, TICS];
  // En el paso en que se presta, `meteo` ya compite con un 3 aunque todavía no haya gastado el tic.
  const compite = pasados >= desde && pasados <= hasta ? 3 : 1;
  const seReinicia = historia.prestada === null && (paso === null || paso === historia.pasos.length - 1);
  return {
    metros: 0.01,
    pose: { mira: [0.6, 0.4, 0.6], distancia: 78, grados: -8, altura: 48 },
    solidos: [
      ...FIJOS,
      ...TAREAS.flatMap((tarea) =>
        Array.from({ length: TICS }, (_, tic) => bloque(historia, tarea, tic, pasados)).flat(),
      ),
      comprobacion(pasados),
      ...cuentaDeLaEspera(historia, pasados),
      ...elMutex(historia, pasados),
      papel(
        'prioridad-de-meteo',
        'prioridad-prestada',
        [-17.8, 0, FILA.meteo],
        [2, 0.2, 2.2],
        String(compite),
        1.1,
      ),
      reinicio(seReinicia),
      eligeAhora(pasados),
    ],
  };
}

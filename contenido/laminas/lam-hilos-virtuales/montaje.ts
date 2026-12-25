/**
 * Cinco hilos virtuales y dos portadores. Al fondo, el montón, con una caja para cada hilo. Si el hilo está parado, sus
 * marcos están en ella, y si está corriendo, en la pila del portador que lo lleva. Delante van sus fichas: en el vigía
 * mientras esperan a la red, en la cola cuando ya pueden seguir y al pie de un portador cuando corren.
 */
import type { EstadoDelPaso } from '#dominio/montaje/contrato.ts';
import { suPaso, suRecorrido } from '#dominio/montaje/contrato.ts';
import { caja, conCamara, flecha, letra, tarjeta } from '#dominio/montaje/formas.ts';
import type { Montaje, Solido, V3 } from '#dominio/montaje/montaje.ts';

const RECORRIDOS = {
  'una-lectura': ['portador', 'vigia', 'virtual/marcos', 'planificador/cola', 'vigia', 'portador/pila'],
  anclado: ['portador/ancla', 'portador/pila', 'portador', 'planificador/cola'],
} as const;
type Pieza = (typeof RECORRIDOS)[keyof typeof RECORRIDOS][number];

const HILOS = [1, 2, 3, 4, 5] as const;
type Hilo = (typeof HILOS)[number];
const PORTADORES = ['a', 'b'] as const;
type Portador = (typeof PORTADORES)[number];

export interface Estado {
  /** De quién son los marcos que hay en la pila de cada portador. */
  readonly montado: Readonly<Record<Portador, Hilo | null>>;
  /** Los que ya pueden seguir. El primero es el siguiente en montarse. */
  readonly cola: readonly Hilo[];
  /** Los que han dejado apuntada su conexión en el vigía. */
  readonly esperan: readonly Hilo[];
  /** Por dónde va el mensaje que espera el hilo 1. */
  readonly mensaje: 'de camino' | 'ha llegado' | 'leído';
  readonly anclado: boolean;
  readonly dormido: boolean;
  readonly toca: Pieza | null;
  /** Los hilos de los que se habla. */
  readonly quienes: readonly Hilo[];
}
export const REPOSO: Estado = {
  montado: { a: 1, b: 2 },
  cola: [3],
  esperan: [4, 5],
  mensaje: 'de camino',
  anclado: false,
  dormido: false,
  toca: null,
  quienes: [],
};

type Cambio = Partial<Omit<Estado, 'toca'>>;
const PASOS: Readonly<Record<keyof typeof RECORRIDOS, readonly Cambio[]>> = {
  'una-lectura': [
    { quienes: [1] },
    { quienes: [1], esperan: [1, 4, 5] },
    { quienes: [1], esperan: [1, 4, 5], montado: { a: null, b: 2 } },
    { quienes: [3], esperan: [1, 4, 5], montado: { a: 3, b: 2 }, cola: [] },
    { quienes: [1], esperan: [2, 4, 5], montado: { a: 3, b: null }, cola: [1], mensaje: 'ha llegado' },
    { quienes: [1], esperan: [2, 4, 5], montado: { a: 3, b: 1 }, cola: [], mensaje: 'leído' },
  ],
  anclado: [
    { quienes: [1], anclado: true },
    { quienes: [1], anclado: true },
    { quienes: [1], anclado: true, dormido: true },
    { quienes: [3, 4], anclado: true, dormido: true, cola: [3, 4], esperan: [5] },
  ],
};
export const estadoDelPaso = ((nombre, paso) => {
  const cual = suRecorrido(RECORRIDOS, nombre);
  return { ...REPOSO, ...PASOS[cual][paso], toca: suPaso(RECORRIDOS[cual], paso) };
}) satisfies EstadoDelPaso<Estado>;

/* ---- El montón ---- */

const SUELO = 0.4;
const ESTANTE = { y: 3.6, z: -5.6, fondo: 3.4 } as const;
const enSuCaja = (hilo: Hilo): V3 => [(hilo - 3) * 7, ESTANTE.y, ESTANTE.z];
/** Una caja lleva el número a la izquierda y los marcos a la derecha. */
const CAJA = { ancho: 6.3, alto: 0.3, numero: -2.35, marcos: 0.75 } as const;

/** Un marco. Encima de los tres que lleva cada hilo va la función en la que se ha quedado. */
const MARCO: V3 = [4, 0.5, 2.1];
const CAPA = 0.56;
const MARCOS = 3;

const estaMontado = (hilo: Hilo, { montado }: Estado): boolean =>
  PORTADORES.some((cual) => montado[cual] === hilo);

const monton = (estado: Estado): readonly Solido[] => [
  caja('monton', null, [0, SUELO, ESTANTE.z], [35.6, ESTANTE.y - SUELO, ESTANTE.fondo], 'carton'),
  tarjeta(
    'monton/nombre',
    null,
    [-3, ESTANTE.y - 1.5, ESTANTE.z + ESTANTE.fondo / 2 + 0.55],
    { renglones: ['montón'], cuerpo: 1.35, letra: 'interfaz', grosor: 0.2, ancho: 7 },
    { giro: [56, 0, 0] },
  ),
  ...HILOS.map((hilo) =>
    caja(`caja-${String(hilo)}`, 'virtual', enSuCaja(hilo), [CAJA.ancho, CAJA.alto, 3], 'electrodo', {
      // Si sus marcos están dentro, ya llevan ellos el número.
      impresos: estaMontado(hilo, estado) ? [letra(String(hilo), 1.7, [CAJA.numero, 0.1])] : [],
      aparte: [0, 0.8, -0.8],
    }),
  ),
];

/* ---- Los portadores ---- */

const EN_X: Readonly<Record<Portador, number>> = { a: 5.2, b: 12.2 };
const PLACA = { alto: 0.5, z: 0.5, fondo: 4.8 } as const;
const PASTILLA = 0.3;
const BASE = 0.4;
/** Los marcos del planificador, que están debajo de los de cualquier hilo virtual. */
const DEBAJO = 2;
/** Lo bastante altos para que la barra levantada se vea lejos de los marcos. */
const TIRANTE = 5.8;
/** Donde se apoya un portador. Dormido, el sistema lo ha quitado del procesador, y queda detrás de él. */
const apoyo = (cual: Portador, { dormido }: Estado): V3 =>
  cual === 'a' && dormido
    ? [EN_X[cual], SUELO, PLACA.z - 2.7]
    : [EN_X[cual], SUELO + PLACA.alto + PASTILLA, PLACA.z];

function procesador(cual: Portador, { dormido }: Estado): readonly Solido[] {
  const x = EN_X[cual];
  const libre = cual === 'a' && dormido;
  return [
    caja(`placa-${cual}`, 'procesador', [x, SUELO, PLACA.z], [6.8, PLACA.alto, PLACA.fondo], 'laca'),
    caja(
      `pastilla-${cual}`,
      'procesador',
      [x, SUELO + PLACA.alto, PLACA.z],
      [3.6, PASTILLA, 2.6],
      'silicio',
      { tono: libre ? -0.4 : 0 },
    ),
    ...[-1, 1].map((lado): Solido => ({
      id: `patillas-${cual}-${String(lado)}`,
      pieza: 'procesador',
      forma: 'caja',
      en: [x + lado * 3.15, SUELO + PLACA.alto, PLACA.z - 1.8],
      mide: [0.3, 0.12, 0.42],
      material: 'oro',
      copias: { cuantas: [1, 1, 7], paso: [1, 1, 0.6] },
    })),
  ];
}

function portador(cual: Portador, estado: Estado): readonly Solido[] {
  const { anclado, dormido, toca, montado, quienes } = estado;
  const [x, y, z] = apoyo(cual, estado);
  const suyo = montado[cual] !== null && quienes.includes(montado[cual]);
  const luz = (pieza: Pieza): number => (toca === pieza && suyo ? 1 : 0);
  const aparte: V3 = [0, 1.6, 0.6];
  const cerrada = cual === 'a' && anclado;
  const bajaHasta = y + BASE + (DEBAJO + MARCOS) * CAPA + 0.45;
  const barra: V3 = [x, cerrada ? bajaHasta : y + BASE + TIRANTE - 0.6, z - 0.5];
  return [
    caja(`base-${cual}`, 'portador', [x, y, z - 0.15], [5.7, BASE, 3.3], 'aluminio', {
      luz: luz('portador'),
      aparte,
      tono: cual === 'a' && dormido ? -0.35 : 0,
    }),
    ...[-1, 1].map((lado) =>
      caja(
        `tirante-${cual}-${String(lado)}`,
        'portador',
        [x + lado * 2.45, y + BASE, z - 1.35],
        [0.35, TIRANTE, 0.5],
        'aluminio',
        { luz: luz('portador'), aparte },
      ),
    ),
    // Al pie va la ficha del que lleva montado.
    caja(`pie-${cual}`, 'portador', [x, SUELO, FILA], [2.3, 0.3, 2.1], 'aluminio', { aparte }),
    ...Array.from({ length: DEBAJO }, (_, i) =>
      caja(
        `del-planificador-${cual}-${String(i)}`,
        'portador/pila',
        [x, y + BASE + i * CAPA, z],
        MARCO,
        'estaño',
        {
          luz: luz('portador/pila') * 0.45,
          aparte,
        },
      ),
    ),
    // La barra corre por los tirantes, y al bajar sujeta los marcos. Levantada no sujeta nada, y no lleva nombre.
    caja(`ancla-${cual}`, 'portador/ancla', barra, [5.7, 0.5, 1.15], 'tungsteno', {
      luz: cerrada ? luz('portador/ancla') : 0,
      aparte: [0, 2.8, 0],
      impresos: cerrada ? [letra('synchronized', 0.7)] : [],
    }),
  ];
}

/** Los marcos de un hilo, en su caja o encima de los del planificador. */
function marcosDe(hilo: Hilo, estado: Estado): readonly Solido[] {
  const { montado, toca, quienes } = estado;
  const donde = PORTADORES.find((cual) => montado[cual] === hilo);
  const [x, y, z] =
    donde === undefined
      ? ((): V3 => {
          const [cx, cy, cz] = enSuCaja(hilo);
          return [cx + CAJA.marcos, cy + CAJA.alto, cz];
        })()
      : ((): V3 => {
          const [bx, by, bz] = apoyo(donde, estado);
          return [bx, by + BASE + DEBAJO * CAPA, bz];
        })();
  const suyo = quienes.includes(hilo);
  const luz = suyo && (toca === 'virtual/marcos' || toca === 'portador/pila') ? 1 : 0;
  const aparte: V3 = [0, donde === undefined ? 1.6 : 2.2, 0];
  return [
    ...Array.from({ length: MARCOS }, (_, i) =>
      caja(`marco-${String(hilo)}-${String(i)}`, 'virtual/marcos', [x, y + i * CAPA, z], MARCO, 'cobre', {
        luz,
        aparte,
        tono: (hilo % 2) * 0.18 - i * 0.05,
      }),
    ),
    caja(
      `sigue-${String(hilo)}`,
      'virtual/continuacion',
      [x, y + MARCOS * CAPA, z],
      [MARCO[0], 0.4, MARCO[2]],
      'oro',
      {
        impresos: [
          letra(String(hilo), 0.85, [-1.6, 0.56], { letra: 'interfaz' }),
          // El 2 corre hasta que también se pone a leer.
          letra(hilo === 2 && donde !== undefined ? 'calcula' : 'read', 0.82, [0.15, 0.54]),
        ],
        luz: suyo && (toca === 'portador' || luz > 0) ? 1 : 0,
        aparte: [0, aparte[1] + 1, 0],
      },
    ),
  ];
}

/* ---- La fila de delante: el vigía, la cola y el planificador ---- */

const FILA = 4.1;
const VIGIA = { x: -12.6, ancho: 10.4, alto: 0.9 } as const;
const enElVigia = (hilo: Hilo): V3 => [VIGIA.x + (hilo - 3) * 2, SUELO + VIGIA.alto, FILA - 0.3];
const EN_LA_COLA = 3;
const enLaCola = (sitio: number): V3 => [-2.7 - sitio * 1.85, SUELO + 0.35, FILA];
const RED: V3 = [VIGIA.x, SUELO, -1];

function vigia({ esperan, mensaje, toca, quienes }: Estado): readonly Solido[] {
  const mira = toca === 'vigia';
  const aparte: V3 = [0, 1.2, 0.6];
  return [
    caja('vigia', 'vigia', [VIGIA.x, SUELO, FILA], [VIGIA.ancho, VIGIA.alto, 3.4], 'plastico', { aparte }),
    tarjeta(
      'vigia/nombre',
      'vigia',
      [VIGIA.x, SUELO + 0.45, FILA + 2.75],
      { renglones: ['epoll'], cuerpo: 1.2, grosor: 0.2, ancho: 5 },
      { giro: [36, 0, 0], luz: mira ? 1 : 0, aparte },
    ),
    caja('red', null, RED, [VIGIA.ancho, 1.5, 0.9], 'aluminio'),
    tarjeta('red/nombre', null, [RED[0], RED[1] + 1.5, RED[2] - 0.1], {
      renglones: ['red'],
      cuerpo: 1.25,
      letra: 'interfaz',
      grosor: 0.15,
    }),
    ...HILOS.flatMap((hilo): readonly Solido[] => {
      const [x, y, z] = enElVigia(hilo);
      const avisa = hilo === 1 && mensaje === 'ha llegado';
      const suyo = mira && quienes.includes(hilo);
      return [
        {
          id: `enchufe-${String(hilo)}`,
          pieza: 'vigia',
          forma: 'vaso',
          en: [x, y, z],
          mide: [1.85, 0.4, 1.85],
          pared: 0.14,
          material: 'estaño',
          luz: suyo ? 1 : 0,
          aparte,
        },
        // Su conexión. Sin apuntarla, nadie avisaría.
        ...flecha(
          `conexion-${String(hilo)}`,
          'vigia',
          [x, RED[1] + 0.8, RED[2] + 0.45],
          [x, y + 0.3, z - 0.95],
          { arco: 0.7, radio: 0.12, material: 'plastico', tendida: esperan.includes(hilo) || avisa },
          { luz: suyo ? 1 : 0, aparte },
        ),
      ];
    }),
  ];
}

/** El mensaje que espera el hilo 1: en la red, en el vigía cuando llega y encima de `read` cuando lo lee. */
function elMensaje(estado: Estado): Solido {
  const { mensaje } = estado;
  const [ex, ey, ez] = enElVigia(1);
  const [bx, by, bz] = apoyo('b', estado);
  const donde: Readonly<Record<Estado['mensaje'], V3>> = {
    'de camino': [ex, RED[1] + 1.5, RED[2]],
    'ha llegado': [ex, ey + 0.1, ez],
    leído: [bx + 1.45, by + BASE + (DEBAJO + MARCOS) * CAPA + 0.4, bz + 0.52],
  };
  return caja('mensaje', null, donde[mensaje], [0.8, 0.8, 0.8], 'dato', {
    luz: mensaje === 'de camino' ? 0.35 : 1,
  });
}

function planificador({ cola, montado, toca }: Estado): readonly Solido[] {
  const mira = toca === 'planificador/cola';
  // La horquilla está delante del último que ha puesto a correr, o esperando al primero de la cola.
  const hasta =
    mira && montado.a === 3 ? EN_X.a : toca === 'portador/pila' && montado.b === 1 ? EN_X.b : enLaCola(0)[0];
  const [van, vuelve] = [enLaCola(EN_LA_COLA - 1)[0] - 1, 15.6];
  const RAIL = FILA + 1.75;
  return [
    caja(
      'cola',
      'planificador/cola',
      [enLaCola((EN_LA_COLA - 1) / 2)[0], SUELO, FILA],
      [EN_LA_COLA * 1.85 + 0.2, 0.35, 2.2],
      'resina',
      { luz: mira ? 0.35 : 0, aparte: [0, 0.8, 0.6] },
    ),
    ...Array.from({ length: EN_LA_COLA }, (_, sitio) =>
      caja(
        `cola/sitio-${String(sitio)}`,
        'planificador/cola',
        [enLaCola(sitio)[0], SUELO + 0.3, FILA],
        [1.65, 0.12, 1.85],
        'silicio',
        { luz: mira && cola.length === 0 ? 0.3 : 0, aparte: [0, 0.8, 0.6] },
      ),
    ),
    caja('rail', 'planificador', [(van + vuelve) / 2, SUELO, RAIL], [vuelve - van, 0.3, 0.45], 'tungsteno', {
      aparte: [0, 0.4, 1.4],
    }),
    caja('horquilla', 'planificador', [hasta, SUELO + 0.3, RAIL], [2.4, 0.7, 0.8], 'oro', {
      luz: mira && cola.length === 0 ? 1 : 0,
      aparte: [0, 0.4, 1.4],
    }),
    ...[-1, 1].map((lado) =>
      caja(
        `horquilla/diente-${String(lado)}`,
        'planificador',
        [hasta + lado * 1.05, SUELO + 0.55, RAIL - 1],
        [0.25, 0.35, 1.5],
        'oro',
        { luz: mira && cola.length === 0 ? 1 : 0, aparte: [0, 0.4, 1.4] },
      ),
    ),
    tarjeta(
      'planificador/nombre',
      'planificador',
      [enLaCola((EN_LA_COLA - 1) / 2)[0], SUELO + 0.45, FILA + 2.75],
      { renglones: ['ForkJoinPool'], cuerpo: 1.22, grosor: 0.2 },
      { giro: [36, 0, 0], aparte: [0, 0.4, 1.4] },
    ),
  ];
}

/** Una ficha por hilo. Está donde esté el hilo: apuntada en el vigía, en la cola o al pie de quien lo lleva. */
function ficha(hilo: Hilo, { esperan, cola, montado, toca, quienes }: Estado): Solido {
  const sitio = cola.indexOf(hilo);
  const lleva = PORTADORES.find((cual) => montado[cual] === hilo);
  const [x, y, z] = esperan.includes(hilo)
    ? enElVigia(hilo)
    : sitio >= 0
      ? enLaCola(sitio)
      : lleva === undefined
        ? enElVigia(hilo)
        : ([EN_X[lleva], SUELO + 0.3, FILA] satisfies V3);
  const mira = toca === 'vigia' || toca === 'planificador/cola' || toca === 'portador/pila';
  return caja(`ficha-${String(hilo)}`, 'virtual', [x, y + 0.1, z], [1.5, 0.55, 1.5], 'oro', {
    canto: 0.12,
    impresos: [letra(String(hilo), 1.15)],
    luz: mira && quienes.includes(hilo) ? 1 : 0,
    aparte: [0, 2, 0.6],
  });
}

const solidosDe = (estado: Estado): readonly Solido[] => [
  caja('mesa', null, [0, 0, -0.1], [37.4, SUELO, 15.2], 'papel', { canto: 0.12 }),
  ...monton(estado),
  ...vigia(estado),
  ...planificador(estado),
  ...PORTADORES.flatMap((cual) => [...procesador(cual, estado), ...portador(cual, estado)]),
  ...HILOS.flatMap((hilo) => [...marcosDe(hilo, estado), ficha(hilo, estado)]),
  elMensaje(estado),
];

const { pose } = conCamara(solidosDe(REPOSO), { grados: -9, altura: 38 });
export const montaje = (estado: Estado): Montaje => ({ metros: 1e-2, pose, solidos: solidosDe(estado) });

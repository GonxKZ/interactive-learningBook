/**
 * Cuatro hilos, cada uno un carrete con su cola encima. La cola es un carril de casillas abierto por los dos extremos:
 * por abajo mete y saca el dueño, y por arriba se llevan las tareas los demás. Lo que un hilo tiene entre manos está
 * encima de su carrete.
 *
 * Cada placa tiene el papel que le toca por sus filas, así que la de 128 lleva tanto como todas las de debajo juntas y una
 * más. De ahí que un robo dé para rato.
 */
import type { EstadoDelPaso } from '#dominio/montaje/contrato.ts';
import { caja, conCamara, dePie, flecha, pasosDe } from '#dominio/montaje/formas.ts';
import type { Mas } from '#dominio/montaje/formas.ts';
import type { Montaje, Solido, V3 } from '#dominio/montaje/montaje.ts';

/** De izquierda a derecha. El primero va entre los dos que le roban. */
const HILOS = ['segundo', 'primero', 'tercero', 'cuarto'] as const;
type Hilo = (typeof HILOS)[number];

/**
 * Qué pieza de la lámina es cada hilo, y cuál lo que hay en su cola. El carril es siempre del hilo: así, al mirarlo se ve
 * la torre entera. Donde no hay nada, todo es suyo.
 */
const PIEZA = { primero: 'dueno', segundo: 'ladron', tercero: 'ocioso', cuarto: 'sin-suerte' } as const;
const COLA = { ...PIEZA, primero: 'cola', segundo: 'cola-del-ladron' } as const;

interface Suyo {
  /** Las filas de cada tarea de su cola, de la más vieja a la última. */
  readonly cola: readonly number[];
  /** Cuántas le han robado ya: la de arriba de las que quedan está esas casillas más abajo. */
  readonly robadas?: number;
  /** Lo que tiene entre manos. */
  readonly mano?: number;
  readonly hace: string;
}

/** Los hilos que se tienden: quién va a por qué. */
type Hebra = 'dueno-abajo' | 'roba-la-mitad' | 'tercero-al-primero' | 'cuarto-al-tercero';

export interface Estado {
  readonly hilos: Readonly<Record<Hilo, Suyo>>;
  readonly hebras: readonly Hebra[];
  /** Lo que se enciende en este paso, por el `id` del sólido. */
  readonly luces: readonly string[];
}

const NADA: Suyo = { cola: [], hace: 'no tiene nada' };
const PINTA: Suyo = {
  cola: [128, 64, 32, 16, 8, 4, 2, 1],
  robadas: 1,
  mano: 1,
  hace: 'pinta una fila',
};
const REPARTE: Suyo = { cola: [128, 64, 32], mano: 32, hace: 'sigue partiendo' };
const BUSCA: Suyo = { cola: [], hace: 'mira al primero' };
const SIN_SUERTE: Suyo = { cola: [], hace: 'mira al tercero' };
const TODOS = { primero: PINTA, segundo: REPARTE, tercero: BUSCA, cuarto: SIN_SUERTE } as const;

export const REPOSO: Estado = {
  hilos: TODOS,
  hebras: ['tercero-al-primero', 'cuarto-al-tercero'],
  luces: [],
};

const COGE: Suyo = { ...PINTA, mano: 0, hace: 'coge la de abajo' };
const PASOS: Readonly<Record<string, readonly Estado[]>> = {
  'del-primero-a-todos': [
    {
      hilos: {
        primero: { cola: [256], mano: 256, hace: 'parte las 512 filas' },
        segundo: NADA,
        tercero: NADA,
        cuarto: NADA,
      },
      hebras: [],
      luces: ['placa-primero-0', 'mano-primero'],
    },
    {
      hilos: {
        primero: { cola: [128], robadas: 1, mano: 128, hace: 'sigue partiendo' },
        segundo: { cola: [], mano: 256, hace: 'roba 256 filas' },
        tercero: NADA,
        cuarto: NADA,
      },
      hebras: ['roba-la-mitad'],
      luces: ['mano-segundo', 'roba-la-mitad'],
    },
    {
      hilos: {
        primero: PINTA,
        segundo: { cola: [], mano: 256, hace: 'las va a partir' },
        tercero: NADA,
        cuarto: NADA,
      },
      hebras: [],
      luces: ['placa-primero-1'],
    },
    {
      hilos: { primero: PINTA, segundo: REPARTE, tercero: NADA, cuarto: NADA },
      hebras: [],
      luces: ['placa-segundo-0'],
    },
    {
      hilos: { primero: PINTA, segundo: REPARTE, tercero: BUSCA, cuarto: NADA },
      hebras: ['tercero-al-primero'],
      luces: ['tercero-al-primero', 'placa-primero-1'],
    },
    {
      hilos: TODOS,
      hebras: ['tercero-al-primero', 'cuarto-al-tercero'],
      luces: ['cuarto-al-tercero'],
    },
  ],
  'cada-uno-por-su-lado': [
    {
      hilos: { ...TODOS, primero: COGE },
      hebras: ['dueno-abajo'],
      luces: ['dueno-abajo', 'placa-primero-8'],
    },
    {
      hilos: { ...TODOS, primero: COGE },
      hebras: ['dueno-abajo', 'tercero-al-primero'],
      luces: ['tercero-al-primero', 'placa-primero-1'],
    },
    {
      hilos: { ...TODOS, primero: COGE },
      hebras: ['dueno-abajo', 'tercero-al-primero'],
      luces: [2, 3, 4, 5, 6, 7].map((casilla) => `placa-primero-${String(casilla)}`),
    },
    {
      hilos: { ...TODOS, primero: { ...COGE, cola: [128] } },
      hebras: ['dueno-abajo', 'tercero-al-primero'],
      luces: ['dueno-abajo', 'tercero-al-primero', 'placa-primero-1'],
    },
  ],
};
export const estadoDelPaso = pasosDe(PASOS) satisfies EstadoDelPaso<Estado>;

/* ---- Las medidas ---- */

const ENTRE_HILOS = 11;
const xDe = (hilo: Hilo): number => (HILOS.indexOf(hilo) - 1.5) * ENTRE_HILOS;
const SUELO = 0.5;
/** El carrete, de alto y dónde está. */
const CARRETE = 1.8;
const Z_CARRETE = 0.6;
/** Las casillas se cuentan desde arriba. Caben la mitad robada y las ocho que salen de la otra. */
const CASILLAS = 9;
const CASILLA = 1.25;
const yDe = (casilla: number): number => 14.6 - casilla * CASILLA;
/** La espalda del carril, y dónde se cuelgan las placas. */
const Z_CARRIL = -2;
const Z_PLACAS = -1.5;
const ALTO_DE_PLACA = 1.08;
/** El ancho y el grueso crecen los dos con la raíz: el papel de una placa es proporcional a sus filas. */
const anchoDe = (filas: number): number => 0.64 * Math.sqrt(filas);
const GRUESO = 0.09;
/** Se echan un poco hacia atrás, y les da la luz en la cara. */
const ECHADA = 8;

const luzDe = ({ luces }: Estado, id: string): number => (luces.includes(id) ? 1 : 0);

function placa(id: string, pieza: string, filas: number, [x, y, z]: V3, mas: Mas): Solido {
  const ancho = anchoDe(filas);
  return dePie(id, pieza, [x, y, z], [ancho, ALTO_DE_PLACA, ancho * GRUESO], 'papel', {
    renglones: [filas >= 64 ? `${String(filas)} filas` : String(filas)],
    cuerpo: 1,
    echada: ECHADA,
    ...mas,
  });
}

/* ---- Lo que hay en cada puesto ---- */

function carrete(hilo: Hilo): readonly Solido[] {
  const x = xDe(hilo);
  const pieza = PIEZA[hilo];
  const tapa = (id: string, y: number): Solido => ({
    id: `${id}-${hilo}`,
    pieza,
    forma: 'cilindro',
    en: [x, y, Z_CARRETE],
    mide: [2.7, 0.3, 2.7],
    material: 'carton',
  });
  return [
    tapa('tapa-de-abajo', SUELO),
    {
      id: `vueltas-${hilo}`,
      pieza,
      forma: 'cilindro',
      en: [x, SUELO + 0.3, Z_CARRETE],
      mide: [2, 0.24, 2],
      material: 'cobre',
      copias: { cuantas: [1, 5, 1], paso: [0, 0.24, 0] },
    },
    tapa('tapa-de-arriba', SUELO + CARRETE - 0.3),
  ];
}

/** Al levantar la cola, primero sale la tarea de arriba, que es la que se roba, y al final la de abajo. */
const AL_LEVANTAR = {
  arriba: { aparte: [0, 0.12, 1.5], turno: 0 },
  medio: { aparte: [0, 0, 1], turno: 0.4 },
  abajo: { aparte: [0, -0.1, 1.7], turno: 0.8 },
} as const;

/** El carril con sus casillas, las tareas que hay en él y las dos marcas del programa: `arriba` y `abajo`. */
function cola(estado: Estado, hilo: Hilo): readonly Solido[] {
  const { cola: tareas, robadas = 0 } = estado.hilos[hilo];
  const x = xDe(hilo);
  const pieza = COLA[hilo];
  // Una a cada lado, y así queda sitio para el cordel que llega a la punta.
  const marca = (cual: 'arriba' | 'abajo', casilla: number): Solido =>
    dePie(
      `${cual}-${hilo}`,
      pieza,
      [x + (cual === 'arriba' ? 2 : -2), yDe(casilla) + 0.04, Z_PLACAS + 0.1],
      [3.6, 0.98, 0.25],
      'laca',
      { renglones: [cual], cuerpo: 0.92, tinta: 'claro', echada: ECHADA, aparte: [0, 0, 1.7], turno: 0.2 },
    );
  return [
    dePie(
      `carril-${hilo}`,
      PIEZA[hilo],
      [x, SUELO, Z_CARRIL],
      [1.9, yDe(-1) - SUELO + CASILLA, 0.35],
      'aluminio',
    ),
    {
      id: `casillas-${hilo}`,
      pieza,
      forma: 'caja',
      en: [x, yDe(CASILLAS - 1) - 0.15, Z_CARRIL + 0.3],
      mide: [2.5, 0.12, 0.35],
      material: 'aluminio',
      tono: -0.4,
      copias: { cuantas: [1, CASILLAS + 1, 1], paso: [0, CASILLA, 0] },
    },
    marca('arriba', robadas - 1),
    marca('abajo', robadas + tareas.length),
    ...tareas.map((filas, i) => {
      const casilla = robadas + i;
      const id = `placa-${hilo}-${String(casilla)}`;
      const extremo = i === 0 ? 'arriba' : i === tareas.length - 1 ? 'abajo' : 'medio';
      return placa(id, hilo === 'primero' ? `cola/${extremo}` : pieza, filas, [x, yDe(casilla), Z_PLACAS], {
        luz: luzDe(estado, id),
        ...AL_LEVANTAR[extremo],
      });
    }),
  ];
}

function puesto(estado: Estado, hilo: Hilo): readonly Solido[] {
  const { mano = 0, hace } = estado.hilos[hilo];
  const x = xDe(hilo);
  const pieza = PIEZA[hilo];
  const suya = `mano-${hilo}`;
  return [
    caja(`suelo-${hilo}`, pieza, [x, 0, -0.1], [10.2, SUELO, 5.2], 'carton', { canto: 0.15 }),
    dePie(`letrero-${hilo}`, pieza, [x, 0, 4.9], [10.2, 2.7, 0.25], 'papel', {
      renglones: [`el ${hilo}`, hace],
      cuerpo: 1.06,
      letra: 'interfaz',
      echada: 58,
    }),
    ...carrete(hilo),
    ...cola(estado, hilo),
    ...(mano === 0
      ? []
      : [
          placa(suya, pieza, mano, [x, SUELO + CARRETE, Z_CARRETE], {
            luz: luzDe(estado, suya),
            aparte: [0, 0.4, 1],
          }),
        ]),
  ];
}

/** De dónde a dónde va cada hebra, y de quién es. Todas salen de las vueltas de un carrete. */
function hebras(estado: Estado): readonly Solido[] {
  const { hebras: tendidas, hilos } = estado;
  const { cola: tareas, robadas = 0 } = hilos.primero;
  const delCarrete = (hilo: Hilo, lado: -1 | 1): V3 => [
    xDe(hilo) + lado * 0.95,
    SUELO + CARRETE / 2,
    Z_CARRETE + 0.4,
  ];
  const media = ALTO_DE_PLACA / 2;
  const ultima = robadas + tareas.length - 1;
  const media1 = anchoDe(tareas[0] ?? 0) / 2;
  const son = {
    'dueno-abajo': [
      'dueno',
      delCarrete('primero', 1),
      [xDe('primero') + anchoDe(tareas.at(-1) ?? 0) / 2 + 0.24, yDe(ultima) + media, Z_PLACAS + 0.1],
      0.3,
    ],
    'roba-la-mitad': [
      'ladron',
      // Sale del costado del carril y pasa por detrás de las placas, que si no taparía sus letras.
      [xDe('primero') - 1, yDe(0) + media, Z_CARRIL - 0.3],
      [xDe('segundo') + anchoDe(256) / 2, SUELO + CARRETE + ALTO_DE_PLACA, Z_CARRETE],
      0.8,
    ],
    'tercero-al-primero': [
      'ocioso',
      delCarrete('tercero', -1),
      [xDe('primero') + media1 + 0.1, yDe(robadas) + media, Z_PLACAS + 0.2],
      1.4,
    ],
    'cuarto-al-tercero': [
      'sin-suerte',
      delCarrete('cuarto', -1),
      [xDe('tercero') + 1.1, yDe(0) + media, Z_PLACAS],
      1.4,
    ],
  } as const satisfies Readonly<Record<Hebra, readonly [pieza: string, de: V3, a: V3, arco: number]>>;
  return tendidas.flatMap((cual) => {
    const [pieza, de, a, arco] = son[cual];
    return flecha(cual, pieza, de, a, { arco, radio: 0.11 }, { luz: luzDe(estado, cual) });
  });
}

const solidosDe = (estado: Estado): readonly Solido[] => [
  ...HILOS.flatMap((hilo) => puesto(estado, hilo)),
  ...hebras(estado),
];

/** La misma en todos los pasos: si se calculara en cada uno, la lámina daría saltos. */
const { pose: POSE } = conCamara(solidosDe(REPOSO), { grados: -8, altura: 22 });

export const montaje = (estado: Estado): Montaje => ({
  metros: 1e-2,
  pose: POSE,
  solidos: solidosDe(estado),
});

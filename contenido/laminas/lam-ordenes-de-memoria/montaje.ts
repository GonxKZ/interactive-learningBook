/**
 * Cinco tablas de pie, una por orden, y en cada una el tiempo va de arriba abajo: lo de antes, la operación atómica y lo de
 * después. Por la izquierda de la operación hay sitio para que baje lo de antes, y por la derecha, para que suba lo de
 * después. Un estante por debajo de lo de antes o una tapa por encima de lo de después cierran ese paso.
 *
 * Una varilla une las cinco a la altura de la operación, y en ella van los valores que ha ido teniendo la variable. Leer con
 * `acquire` no pone ninguno. Las de `seq_cst` están además en otra varilla, con las de otras variables.
 */
import type { EstadoDelPaso } from '#dominio/montaje/contrato.ts';
import { caja, conCamara, dePie, flecha, pasosDe } from '#dominio/montaje/formas.ts';
import type { Mas } from '#dominio/montaje/formas.ts';
import type { Montaje, Solido, V3 } from '#dominio/montaje/montaje.ts';

const ORDENES = ['relaxed', 'release', 'acquire', 'acq-rel', 'seq-cst'] as const;
type Orden = (typeof ORDENES)[number];

interface Como {
  readonly dice: string;
  /** Lo que cierra el paso a lo de antes y a lo de después, si lo hay, y la instrucción que lo hace. */
  readonly estante?: string;
  readonly tapa?: string;
  /** El valor que deja en la variable. */
  readonly deja?: number;
}
const COMO: Readonly<Record<Orden, Como>> = {
  relaxed: { dice: 'relaxed', deja: 1 },
  release: { dice: 'release', estante: 'stlr', deja: 2 },
  acquire: { dice: 'acquire', tapa: 'ldar' },
  'acq-rel': { dice: 'acq_rel', estante: '', tapa: '', deja: 3 },
  'seq-cst': { dice: 'seq_cst', estante: '', tapa: 'xchg', deja: 4 },
};

export interface Estado {
  /** Hasta qué orden se ha llegado. En los demás aún no se ha movido nada ni hay nada puesto. */
  readonly llega: number;
  /** En cuáles se habla de lo de después. Si no se dice, en las cinco. */
  readonly despuesEn?: readonly Orden[];
  /** Lo que se enciende, por el `id` del sólido. */
  readonly luces: readonly string[];
}

export const REPOSO: Estado = { llega: ORDENES.length, luces: [] };

const FILA = ['varilla', 'valor-relaxed', 'valor-release', 'valor-acq-rel', 'valor-seq-cst'] as const;
const PASOS: Readonly<Record<string, readonly Estado[]>> = {
  'de-menos-a-mas': [
    { llega: 0, luces: FILA },
    { llega: 1, luces: ['antes-relaxed', 'despues-relaxed', 'baja-relaxed', 'sube-relaxed'] },
    { llega: 2, luces: ['estante-release', 'antes-release'] },
    { llega: 3, luces: ['tapa-acquire', 'despues-acquire'] },
    { llega: 4, luces: ['estante-acq-rel', 'tapa-acq-rel'] },
    { llega: 5, luces: ['poste', 'en-el-poste-x', 'en-el-poste-y', 'en-el-poste-z'] },
  ],
  'lo-que-se-escapa': [
    { ...REPOSO, luces: ['despues-release', 'sube-release'] },
    { ...REPOSO, luces: ['antes-acquire', 'baja-acquire'] },
    {
      ...REPOSO,
      despuesEn: ['release', 'acquire'],
      luces: ['operacion-release', 'despues-release', 'sube-release', 'operacion-acquire'],
    },
    { ...REPOSO, luces: ['estante-seq-cst', 'tapa-seq-cst', 'poste', 'en-el-poste-x'] },
  ],
};
export const estadoDelPaso = pasosDe(PASOS) satisfies EstadoDelPaso<Estado>;

/* ---- Las medidas ---- */

const ENTRE = 9;
const xDe = (cual: Orden): number => (ORDENES.indexOf(cual) - 2) * ENTRE - 1.6;
const TABLA = { ancho: 7.2, alto: 13.9, grueso: 0.3 } as const;
const BASE = 0.5;
/** A qué altura está cada cosa, de abajo arriba. Lo de antes y lo de después tienen su sitio y otro más allá del contrario. */
const Y = {
  abajoDelTodo: 0.8,
  despues: 3.05,
  tapa: 5.07,
  operacion: 6.3,
  estante: 8.65,
  antes: 9.6,
  arribaDelTodo: 11.85,
} as const;
const BLOQUE = { ancho: 5.8, alto: 2, grueso: 0.7 } as const;
const OPERACION = { ancho: 5.2, alto: 2.1, grueso: 1 } as const;
/** Lo de antes se arrima a la izquierda y lo de después, a la derecha: al otro lado queda el paso. */
const ARRIMO = 0.45;
const PASO = 3.02;

const luzDe = ({ luces }: Estado, id: string): number => (luces.includes(id) ? 1 : 0);
/** Todo se cuelga de la cara de su tabla. */
const EN_LA_CARA = TABLA.grueso;

type Que = 'antes' | 'despues';
/** De qué pieza es lo de antes o lo de después de una tabla. Donde no se habla de ello, de la propia tabla. */
const piezaDe = ({ despuesEn = ORDENES }: Estado, cual: Orden, que: Que): string =>
  que === 'antes' || despuesEn.includes(cual) ? que : cual;

function bloque(estado: Estado, cual: Orden, que: Que, y: number): Solido {
  const lado = que === 'antes' ? -1 : 1;
  const id = `${que}-${cual}`;
  return dePie(
    id,
    piezaDe(estado, cual, que),
    [xDe(cual) + lado * ARRIMO, y, EN_LA_CARA],
    [BLOQUE.ancho, BLOQUE.alto, BLOQUE.grueso],
    que === 'antes' ? 'papel' : 'estaño',
    {
      renglones: [que === 'antes' ? 'antes' : 'después'],
      cuerpo: 1.5,
      letra: 'interfaz',
      luz: luzDe(estado, id),
      aparte: [0, 0, 1],
      turno: 0.2,
    },
  );
}

/** El sitio que ha dejado un bloque al irse, y la flecha por donde ha pasado. */
function loQueSeVa(estado: Estado, cual: Orden, que: Que, seHaIdo: boolean): readonly Solido[] {
  const lado = que === 'antes' ? -1 : 1;
  const pieza = piezaDe(estado, cual, que);
  const x = xDe(cual);
  const id = `${que === 'antes' ? 'baja' : 'sube'}-${cual}`;
  const de: V3 = [x + lado * PASO, Y[que] + BLOQUE.alto / 2, EN_LA_CARA + 0.3];
  const a: V3 =
    que === 'antes'
      ? [x - PASO, Y.abajoDelTodo + BLOQUE.alto, EN_LA_CARA + 0.3]
      : [x + PASO, Y.arribaDelTodo, EN_LA_CARA + 0.3];
  return [
    dePie(
      `sitio-de-${que}-${cual}`,
      pieza,
      [x + lado * ARRIMO, Y[que], EN_LA_CARA],
      [BLOQUE.ancho, BLOQUE.alto, 0.04],
      'carton',
      { tono: -0.35 },
    ),
    ...flecha(id, pieza, de, a, { tendida: seHaIdo, arco: 0, radio: 0.15 }, { luz: luzDe(estado, id) }),
  ];
}

/** Lo que cierra el paso. Asoma por delante de todo lo demás, y donde lo hace una instrucción, la lleva escrita. */
function cierre(estado: Estado, cual: Orden, que: 'estante' | 'tapa'): readonly Solido[] {
  const dice = COMO[cual][que];
  if (dice === undefined) return [];
  const puesto = ORDENES.indexOf(cual) < estado.llega;
  const id = `${que}-${cual}`;
  const lado = que === 'estante' ? -1 : 1;
  return [
    dePie(
      id,
      dice === '' ? cual : `${cual}/instruccion`,
      [xDe(cual) + lado * 0.4, Y[que], EN_LA_CARA],
      [6, 0.95, puesto ? 1.2 : 0.04],
      'laca',
      {
        renglones: [puesto ? dice : ''],
        cuerpo: 1.08,
        tinta: 'claro',
        luz: puesto ? luzDe(estado, id) : 0,
        aparte: [0, 0, 1],
        turno: 0.4,
      },
    ),
  ];
}

function tabla(estado: Estado, cual: Orden): readonly Solido[] {
  const x = xDe(cual);
  const { dice, estante, tapa } = COMO[cual];
  const llegado = ORDENES.indexOf(cual) < estado.llega;
  const [baja, sube] = [llegado && estante === undefined, llegado && tapa === undefined];
  return [
    dePie(`tabla-${cual}`, cual, [x, BASE, 0], [TABLA.ancho, TABLA.alto, TABLA.grueso], 'carton'),
    dePie(
      `operacion-${cual}`,
      cual,
      [x, Y.operacion, EN_LA_CARA],
      [OPERACION.ancho, OPERACION.alto, OPERACION.grueso],
      'cobre',
      {
        renglones: [dice],
        cuerpo: 1.36,
        luz: luzDe(estado, `operacion-${cual}`),
        aparte: [0, 0, 0.5],
        turno: 0.5,
      },
    ),
    ...loQueSeVa(estado, cual, 'antes', baja),
    ...loQueSeVa(estado, cual, 'despues', sube),
    bloque(estado, cual, 'antes', baja ? Y.abajoDelTodo : Y.antes),
    bloque(estado, cual, 'despues', sube ? Y.arribaDelTodo : Y.despues),
    ...cierre(estado, cual, 'estante'),
    ...cierre(estado, cual, 'tapa'),
  ];
}

/* ---- Las dos filas ---- */

const A_SU_ALTURA = Y.operacion + OPERACION.alto / 2;
const POSTE = xDe('seq-cst') + 7.4;
/** Lo que mide la placa redonda de un valor. */
const VALOR = 1.95;
/** Entre dos tablas, un poco más cerca de la que lo escribe, para no meterse debajo del estante de la otra. */
const A_SU_DERECHA = ENTRE / 2 - 0.25;
/** Por dónde va la varilla: atraviesa las operaciones, y pasa por delante de las flechas. */
const Z_VARILLA = 1.05;

/** Una placa redonda de cara a quien lee, con el valor que deja en la variable la operación de su izquierda. */
const valor = (estado: Estado, cual: Orden): readonly Solido[] => {
  const { deja } = COMO[cual];
  const id = `valor-${cual}`;
  return deja === undefined
    ? []
    : [
        {
          id,
          pieza: 'operacion/fila',
          forma: 'cilindro',
          en: [xDe(cual) + A_SU_DERECHA, A_SU_ALTURA, Z_VARILLA - 0.2],
          mide: [VALOR, 0.45, VALOR],
          material: 'cobre',
          giro: [90, 0, 0],
          impresos: [{ texto: String(deja), en: [0, 0], cuerpo: 1.65, letra: 'codigo' }],
          luz: luzDe(estado, id),
        },
      ];
};

/** La fila de la variable y, a la derecha, la que comparten todas las `seq_cst` del programa. */
function filas(estado: Estado): readonly Solido[] {
  const enElPoste = [
    ['y', 11.4],
    ['x', A_SU_ALTURA],
    ['z', 3.3],
  ] as const;
  const llegado = estado.llega === ORDENES.length;
  // La varilla va de una operación a otra, y se corta en cada valor.
  const tramos = ORDENES.flatMap((cual, i): readonly (readonly [number, number])[] => {
    const sale = xDe(cual) + OPERACION.ancho / 2;
    const siguiente = ORDENES[i + 1];
    const llega =
      siguiente !== undefined ? xDe(siguiente) - OPERACION.ancho / 2 : llegado ? POSTE - 1.25 : null;
    if (COMO[cual].deja === undefined) return llega === null ? [] : [[sale, llega]];
    const [antes, despues] = [xDe(cual) + A_SU_DERECHA - VALOR / 2, xDe(cual) + A_SU_DERECHA + VALOR / 2];
    return [[sale, antes], ...(llega === null ? [] : [[despues, llega] as const])];
  });
  const mas: Mas = { aparte: [0, 0, 0.8], turno: 0.4 };
  return [
    ...tramos.map(([de, a], i): Solido => ({
      id: `varilla-${String(i)}`,
      pieza: 'operacion/fila',
      forma: 'hilo',
      en: [de, A_SU_ALTURA, Z_VARILLA],
      hasta: [a, A_SU_ALTURA, Z_VARILLA],
      radio: 0.16,
      material: 'cobre',
      luz: luzDe(estado, 'varilla') * 0.6,
    })),
    ...ORDENES.flatMap((cual) => valor(estado, cual)),
    {
      id: 'poste',
      pieza: 'seq-cst',
      forma: 'cilindro',
      en: [POSTE, BASE, 0.2],
      mide: llegado ? [0.4, TABLA.alto, 0.4] : [0.4, 0.05, 0.4],
      material: 'oro',
      luz: luzDe(estado, 'poste') * 0.6,
    },
    ...enElPoste.map(([dice, y]) => {
      const id = `en-el-poste-${dice}`;
      return llegado
        ? dePie(id, 'seq-cst', [POSTE, y - 0.95, 0.45], [2.5, 1.9, 0.8], 'oro', {
            renglones: [dice],
            cuerpo: 1.5,
            luz: luzDe(estado, id),
            ...mas,
          })
        : dePie(id, 'seq-cst', [POSTE, BASE, 0], [0.3, 0.05, 0.3], 'oro');
    }),
  ];
}

const solidosDe = (estado: Estado): readonly Solido[] => [
  caja('base', 'operacion', [(xDe('relaxed') + POSTE) / 2 - 1, 0, 0.5], [48.4, BASE, 3.6], 'carton', {
    tono: -0.15,
  }),
  dePie('letrero', 'operacion', [(xDe('relaxed') + POSTE) / 2 - 1, 0, 5.3], [30, 2, 0.25], 'papel', {
    renglones: ['una operación atómica y sus cinco órdenes'],
    cuerpo: 1.4,
    letra: 'interfaz',
    echada: 55,
  }),
  ...ORDENES.flatMap((cual) => tabla(estado, cual)),
  ...filas(estado),
];

/** La misma en todos los pasos: si se calculara en cada uno, la lámina daría saltos. */
const { pose: POSE } = conCamara(solidosDe(REPOSO), { grados: -10, altura: 18 });

export const montaje = (estado: Estado): Montaje => ({
  metros: 1e-2,
  pose: POSE,
  solidos: solidosDe(estado),
});

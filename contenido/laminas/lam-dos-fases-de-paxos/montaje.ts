/**
 * Cinco máquinas en fila y, detrás, las dos que proponen. Lo que una máquina ha prometido es un muro tan alto como su
 * número, y cada propuesta es un bloque tan alto como el suyo: si es más bajo que el muro, no entra. La mayoría de Ana y
 * la de Bea son dos bandejas que se cruzan, y la C está en las dos. Lo que una máquina acepta después queda encima de lo
 * que había, y los tres votos que eligen un color llevan una chapa dorada debajo.
 *
 * Los estados son los que deja el aceptador de `ejemplos/paxos/una-decision` con cada historia.
 */
import type { EstadoDelPaso } from '#dominio/montaje/contrato.ts';
import { caja, conCamara, flecha, letra, pasosDe } from '#dominio/montaje/formas.ts';
import type { Material, Montaje, Solido, V3 } from '#dominio/montaje/montaje.ts';

const MAQUINAS = ['A', 'B', 'C', 'D', 'E'] as const;
type Maquina = (typeof MAQUINAS)[number];
type Prometido = readonly [a: number, b: number, c: number, d: number, e: number];

/** De qué pieza es cada máquina. En la C se distinguen lo que ha prometido, lo que ha aceptado y el disco. */
const PIEZAS: Readonly<Record<Maquina, { entera: string; muro: string; hueco: string; disco: string }>> = {
  A: entera('mayoria-de-ana/a'),
  B: entera('mayoria-de-ana/b'),
  C: { entera: 'comun', muro: 'comun/prometido', hueco: 'comun/aceptado', disco: 'comun/disco' },
  D: entera('mayoria-de-bea/d'),
  E: entera('mayoria-de-bea/e'),
};
function entera(id: string) {
  return { entera: id, muro: id, hueco: id, disco: id };
}

type Color = 'rojo' | 'azul';
interface Propuesta {
  /** Quién la hizo. */
  readonly de: 'ana' | 'bea';
  readonly numero: number;
  readonly color: Color;
}
const ROJO: Propuesta = { de: 'ana', numero: 1, color: 'rojo' };
const deBea = (numero: number, color: Color): Propuesta => ({ de: 'bea', numero, color });

export interface Estado {
  /** El número que ha prometido cada una, y 0 si ninguno. */
  readonly prometido: Prometido;
  /** Lo que ha aceptado cada una. Lo último está al final, y es lo que contará si le preguntan. */
  readonly aceptado: Readonly<Partial<Record<Maquina, readonly Propuesta[]>>>;
  /** El número con el que va el rojo de Ana. Sin decirlo, el 1. */
  readonly ana?: number;
  /** A dónde va el rojo de Ana y no ha llegado, y dónde se ha quedado sin entrar. */
  readonly deCamino?: readonly Maquina[];
  readonly noEntra?: readonly Maquina[];
  /** El número con el que pregunta Bea, si ya ha preguntado. */
  readonly bea?: number;
  /** Las que le han contestado, por el orden de sus tres sitios, y lo que dice cada una que tiene. */
  readonly promesas?: readonly (readonly [quien: Maquina, tiene: Propuesta | null])[];
  readonly propone?: Propuesta;
  /** Dónde no entra lo que propone Bea. */
  readonly noEntraLoDeBea?: readonly Maquina[];
  readonly apagadas?: readonly Maquina[];
  /** Los colores que han reunido tres votos. */
  readonly elegidos?: readonly Color[];
  /** Lo que se está mandando en este momento. */
  readonly va?: 'el-rojo' | 'prepara' | 'promesas' | 'acepta';
  /** Las piezas encendidas. */
  readonly luces: readonly string[];
}

const EL_ROJO_EN_C = { C: [ROJO] } as const;
const NADA_EN_D_NI_E = [
  ['D', null],
  ['E', null],
] as const;

export const REPOSO: Estado = {
  prometido: [1, 1, 2, 2, 2],
  aceptado: EL_ROJO_EN_C,
  deCamino: ['A', 'B'],
  bea: 2,
  promesas: [['C', ROJO], ...NADA_EN_D_NI_E],
  luces: [],
};
const ANTES_DE_BEA: Estado = {
  prometido: [1, 1, 1, 0, 0],
  aceptado: EL_ROJO_EN_C,
  deCamino: ['A', 'B'],
  luces: [],
};
/** Ana no ha llegado a mandar su rojo. */
const SIN_ROJO: Estado = {
  prometido: [1, 1, 2, 2, 2],
  aceptado: {},
  bea: 2,
  promesas: [['C', null], ...NADA_EN_D_NI_E],
  luces: [],
};
/** El rojo ha llegado a las tres de Ana. */
const EL_ROJO_ELEGIDO: Pick<Estado, 'aceptado' | 'deCamino' | 'elegidos'> = {
  aceptado: { A: [ROJO], B: [ROJO], C: [ROJO] },
  deCamino: [],
  elegidos: ['rojo'],
};
const ROJO_DE_BEA = deBea(2, 'rojo');
const AZUL = deBea(2, 'azul');
const LAS_DE_BEA = ['mayoria-de-bea/d', 'mayoria-de-bea/e', 'comun/aceptado'] as const;
const LAS_DE_ANA = ['mayoria-de-ana/a', 'mayoria-de-ana/b', 'comun/aceptado'] as const;

export const estadoDelPaso = pasosDe<Estado>({
  enterarse: [
    { ...ANTES_DE_BEA, aceptado: {}, deCamino: ['A', 'B', 'C'], va: 'el-rojo', luces: ['ana'] },
    { ...ANTES_DE_BEA, luces: ['comun/aceptado'] },
    { ...ANTES_DE_BEA, bea: 2, va: 'prepara', luces: ['preparar'] },
    { ...ANTES_DE_BEA, prometido: [1, 1, 2, 0, 0], bea: 2, luces: ['comun/prometido'] },
    { ...REPOSO, va: 'promesas', luces: ['promesas'] },
    { ...REPOSO, propone: ROJO_DE_BEA, va: 'acepta', luces: ['aceptar'] },
  ],
  'queda-elegido': [
    { ...REPOSO, propone: ROJO_DE_BEA, va: 'acepta', luces: ['aceptar'] },
    {
      ...REPOSO,
      propone: ROJO_DE_BEA,
      aceptado: { C: [ROJO, ROJO_DE_BEA], D: [ROJO_DE_BEA] },
      luces: ['mayoria-de-bea/d', 'comun/aceptado'],
    },
    {
      ...REPOSO,
      propone: ROJO_DE_BEA,
      aceptado: { C: [ROJO, ROJO_DE_BEA], D: [ROJO_DE_BEA], E: [ROJO_DE_BEA] },
      elegidos: ['rojo'],
      luces: LAS_DE_BEA,
    },
  ],
  'ya-estaba-elegido': [
    { ...ANTES_DE_BEA, ...EL_ROJO_ELEGIDO, luces: LAS_DE_ANA },
    { ...REPOSO, ...EL_ROJO_ELEGIDO, va: 'promesas', luces: ['promesas'] },
    { ...REPOSO, ...EL_ROJO_ELEGIDO, propone: ROJO_DE_BEA, va: 'acepta', luces: ['aceptar'] },
  ],
  'cerrar-el-paso': [
    {
      ...REPOSO,
      prometido: [1, 1, 1, 2, 2],
      noEntra: ['D', 'E'],
      promesas: NADA_EN_D_NI_E,
      luces: ['mayoria-de-bea/d', 'mayoria-de-bea/e'],
    },
    { ...REPOSO, noEntra: ['D', 'E'], luces: ['comun/prometido', 'comun/aceptado'] },
    {
      ...REPOSO,
      aceptado: { A: [ROJO], B: [ROJO], C: [ROJO] },
      deCamino: [],
      noEntra: ['D', 'E'],
      propone: ROJO_DE_BEA,
      elegidos: ['rojo'],
      luces: LAS_DE_ANA,
    },
  ],
  'nadie-tenia-nada': [
    { ...SIN_ROJO, va: 'promesas', luces: ['promesas'] },
    { ...SIN_ROJO, propone: AZUL, va: 'acepta', luces: ['aceptar'] },
    {
      ...SIN_ROJO,
      propone: AZUL,
      aceptado: { A: [ROJO], B: [ROJO], C: [AZUL], D: [AZUL], E: [AZUL] },
      noEntra: ['C', 'D', 'E'],
      elegidos: ['azul'],
      luces: LAS_DE_BEA,
    },
  ],
  'sin-preguntar': [
    { ...ANTES_DE_BEA, propone: AZUL, va: 'acepta', luces: ['bea', 'aceptar'] },
    {
      ...ANTES_DE_BEA,
      prometido: [1, 1, 2, 2, 2],
      propone: AZUL,
      aceptado: { C: [ROJO, AZUL], D: [AZUL], E: [AZUL] },
      elegidos: ['azul'],
      luces: LAS_DE_BEA,
    },
    {
      ...ANTES_DE_BEA,
      prometido: [1, 1, 2, 2, 2],
      propone: AZUL,
      aceptado: { A: [ROJO], B: [ROJO], C: [ROJO, AZUL], D: [AZUL], E: [AZUL] },
      deCamino: [],
      elegidos: ['azul', 'rojo'],
      luces: LAS_DE_ANA,
    },
  ],
  'se-apaga-c': [
    {
      ...ANTES_DE_BEA,
      prometido: [1, 1, 1, 2, 2],
      bea: 2,
      promesas: NADA_EN_D_NI_E,
      apagadas: ['C'],
      luces: ['mayoria-de-bea/d', 'mayoria-de-bea/e'],
    },
    {
      ...ANTES_DE_BEA,
      prometido: [2, 1, 1, 2, 2],
      deCamino: ['B'],
      bea: 2,
      promesas: [['A', null], ...NADA_EN_D_NI_E],
      apagadas: ['C'],
      va: 'promesas',
      luces: ['promesas'],
    },
    {
      ...ANTES_DE_BEA,
      prometido: [2, 1, 1, 2, 2],
      deCamino: ['B'],
      bea: 2,
      promesas: [['A', null], ...NADA_EN_D_NI_E],
      propone: AZUL,
      aceptado: { A: [AZUL], C: [ROJO], D: [AZUL], E: [AZUL] },
      apagadas: ['C'],
      elegidos: ['azul'],
      luces: ['mayoria-de-ana/a', 'mayoria-de-bea/d', 'mayoria-de-bea/e'],
    },
    {
      ...ANTES_DE_BEA,
      prometido: [2, 1, 1, 2, 2],
      deCamino: [],
      bea: 2,
      promesas: [['A', null], ...NADA_EN_D_NI_E],
      propone: AZUL,
      aceptado: { A: [AZUL], B: [ROJO], C: [ROJO], D: [AZUL], E: [AZUL] },
      elegidos: ['azul'],
      luces: ['mayoria-de-ana/b', 'comun/aceptado'],
    },
  ],
  'dos-colores': [
    {
      ...ANTES_DE_BEA,
      prometido: [2, 1, 4, 4, 4],
      deCamino: ['B'],
      bea: 4,
      promesas: [
        ['C', ROJO],
        ['D', AZUL],
        ['E', null],
      ],
      aceptado: { C: [ROJO], D: [AZUL] },
      va: 'promesas',
      luces: ['promesas'],
    },
    {
      ...ANTES_DE_BEA,
      prometido: [2, 1, 4, 4, 4],
      deCamino: ['B'],
      bea: 4,
      promesas: [
        ['C', ROJO],
        ['D', AZUL],
        ['E', null],
      ],
      aceptado: { C: [ROJO], D: [AZUL] },
      propone: deBea(4, 'azul'),
      va: 'acepta',
      luces: ['aceptar'],
    },
  ],
  'c-se-olvida': [
    {
      prometido: [1, 1, 1, 0, 0],
      aceptado: { A: [ROJO], B: [ROJO], C: [ROJO] },
      elegidos: ['rojo'],
      luces: LAS_DE_ANA,
    },
    {
      prometido: [1, 1, 0, 0, 0],
      aceptado: { A: [ROJO], B: [ROJO] },
      elegidos: ['rojo'],
      luces: ['comun/disco'],
    },
    {
      ...SIN_ROJO,
      aceptado: { A: [ROJO], B: [ROJO] },
      elegidos: ['rojo'],
      va: 'promesas',
      luces: ['promesas'],
    },
    {
      ...SIN_ROJO,
      aceptado: { A: [ROJO], B: [ROJO], C: [AZUL], D: [AZUL], E: [AZUL] },
      propone: AZUL,
      elegidos: ['rojo', 'azul'],
      luces: LAS_DE_BEA,
    },
  ],
  'quitarse-el-turno': [
    { ...REPOSO, prometido: [3, 3, 3, 2, 2], ana: 3, deCamino: [], luces: ['ana', 'comun/prometido'] },
    {
      ...REPOSO,
      prometido: [3, 3, 3, 2, 2],
      ana: 3,
      deCamino: [],
      propone: ROJO_DE_BEA,
      aceptado: { C: [ROJO], D: [ROJO_DE_BEA], E: [ROJO_DE_BEA] },
      noEntraLoDeBea: ['C'],
      luces: ['mayoria-de-bea/d', 'mayoria-de-bea/e'],
    },
    {
      prometido: [3, 3, 4, 4, 4],
      aceptado: { C: [ROJO], D: [ROJO_DE_BEA], E: [ROJO_DE_BEA] },
      ana: 3,
      bea: 4,
      promesas: [
        ['C', ROJO],
        ['D', ROJO_DE_BEA],
        ['E', ROJO_DE_BEA],
      ],
      va: 'promesas',
      luces: ['bea', 'promesas'],
    },
    {
      prometido: [3, 3, 4, 4, 4],
      aceptado: {
        A: [{ ...ROJO, numero: 3 }],
        B: [{ ...ROJO, numero: 3 }],
        C: [ROJO],
        D: [ROJO_DE_BEA],
        E: [ROJO_DE_BEA],
      },
      ana: 3,
      noEntra: ['C'],
      bea: 4,
      promesas: [
        ['C', ROJO],
        ['D', ROJO_DE_BEA],
        ['E', ROJO_DE_BEA],
      ],
      luces: ['mayoria-de-ana/a', 'mayoria-de-ana/b'],
    },
  ],
  'quedan-dos': [
    {
      ...ANTES_DE_BEA,
      prometido: [1, 1, 1, 2, 2],
      bea: 2,
      promesas: NADA_EN_D_NI_E,
      apagadas: ['A', 'B', 'C'],
      luces: ['mayoria-de-bea/d', 'mayoria-de-bea/e'],
    },
    { ...REPOSO, apagadas: ['A', 'B'], va: 'promesas', luces: ['comun/disco', 'promesas'] },
  ],
}) satisfies EstadoDelPaso<Estado>;

const PASO = 7.4;
const CUERPO = 1.3;
/** Lo alto de un muro o de una propuesta con ese número. */
const alto = (numero: number): number => 0.3 + numero * 0.72;
/** Lo que queda de lo que ya había en el disco cuando se acepta otra cosa encima. */
const DEBAJO = 0.28;
const enX = (maquina: Maquina): number => (MAQUINAS.indexOf(maquina) - 2) * PASO;

const BANDEJA = { ana: 0.4, bea: 0.8 } as const;
const DISCO = { diametro: 7, alto: 0.35 } as const;
const MURO = { z: -1.85, ancho: 4.5, fondo: 1.7 } as const;
const HUECO = { z: 0.3, ancho: 5.6, fondo: 1.9 } as const;
const LETRA = 2.4;
/** Dónde se para el rojo si el muro es más alto que él. */
const PARADO = MURO.z - MURO.fondo / 2 - 1.1 - HUECO.fondo / 2;
/** Las dos filas de detrás: la de las promesas y la de las que proponen. */
const FILA = { promesas: -7.4, mesa: -10.1 } as const;
/** Lo altas que son las dos mesas. Más bajas, lo que se queda parado delante de un muro taparía las promesas. */
const MESA = 1.9;

/** A qué altura está el disco de cada una: la C, en las dos bandejas, sobre la de encima. */
const suelo = (maquina: Maquina): number => (maquina === 'A' || maquina === 'B' ? BANDEJA.ana : BANDEJA.bea);
const encima = (maquina: Maquina): number => suelo(maquina) + DISCO.alto;

const DEL_MURO = { aparte: [0, 1.6, -0.6], turno: 0.4 } as const;
const DEL_ROJO = { aparte: [0, 1.6, 0.6], turno: 0.4 } as const;
const DE_LA_MESA = { aparte: [0, 1, -1], turno: 0.1 } as const;

const mayorias = (): readonly Solido[] =>
  (['ana', 'bea'] as const).flatMap((quien) => {
    const lado = quien === 'ana' ? -1 : 1;
    const pieza = `mayoria-de-${quien}`;
    // La de Ana es más honda y asoma por delante, debajo de la otra: así se ve que se cruzan.
    const [z, fondo] = quien === 'ana' ? [0.52, 10.06] : [0.25, 9.6];
    return [
      caja(
        `bandeja-${quien}`,
        pieza,
        [lado * PASO, 0, z],
        [2 * PASO + DISCO.diametro + 0.5, BANDEJA[quien], fondo],
        quien === 'ana' ? 'carton' : 'oxido',
      ),
      caja(`rotulo-${quien}`, pieza, [lado * 1.5 * PASO, BANDEJA[quien], 4.25], [12.4, 0.12, 1.4], 'papel', {
        impresos: [
          letra(quien === 'ana' ? 'mayoría de Ana' : 'mayoría de Bea', 1.25, [0, 0], { letra: 'interfaz' }),
        ],
      }),
    ];
  });

/** La que está en las dos mayorías lleva un aro y, por detrás del muro, una bandera. */
function enLasDos(pieza: string, x: number): readonly Solido[] {
  const comun = { pieza, material: 'oro', tono: 0.25 } as const;
  const [enX, enZ, alto] = [x - 3.1, -2.3, 3.7];
  return [
    {
      ...comun,
      id: 'aro',
      forma: 'cilindro',
      en: [x, BANDEJA.bea, 0],
      mide: [DISCO.diametro + 0.7, 0.14, DISCO.diametro + 0.7],
    },
    { ...comun, id: 'mastil', forma: 'cilindro', en: [enX, BANDEJA.bea, enZ], mide: [0.22, alto, 0.22] },
    {
      ...comun,
      id: 'bandera',
      forma: 'hoja',
      en: [enX, BANDEJA.bea + alto - 1.2, enZ],
      giro: [84, 0, 0],
      hoja: {
        contorno: [
          [0, 0],
          [-1.8, -0.55],
          [0, -1.1],
        ],
      },
      grosor: 0.14,
    },
  ];
}

function maquina(cual: Maquina, { prometido, aceptado, apagadas = [], luces }: Estado): readonly Solido[] {
  const x = enX(cual);
  const y = encima(cual);
  const { entera: suya, muro, hueco, disco } = PIEZAS[cual];
  const numero = prometido[MAQUINAS.indexOf(cual)] ?? 0;
  const tiene = (aceptado[cual] ?? []).length > 0;
  const apagada = apagadas.includes(cual);
  const luzDe = (pieza: string): number => (luces.includes(pieza) && !apagada ? 1 : 0);
  // Apagada, se queda sin color. Lo que tenía en el disco sigue ahí.
  const papel = apagada ? 'carton' : 'papel';
  return [
    ...(cual === 'C' ? enLasDos(suya, x) : []),
    {
      id: `disco-${cual}`,
      pieza: disco,
      forma: 'cilindro',
      en: [x, suelo(cual), 0],
      mide: [DISCO.diametro, DISCO.alto, DISCO.diametro],
      material: apagada ? 'carton' : 'aluminio',
      ...(apagada && { tono: -0.4 }),
      ...(disco === 'comun/disco' && { luz: luzDe(disco) }),
    },
    caja(`letra-${cual}`, suya, [x, y, LETRA], [2.6, 0.1, 1.6], papel, {
      impresos: [letra(cual, 1.6, [0, 0], { letra: 'interfaz' })],
    }),
    caja(`muro-${cual}`, muro, [x, y, MURO.z], [MURO.ancho, alto(numero), MURO.fondo], papel, {
      ...DEL_MURO,
      luz: luzDe(muro),
      impresos: [
        // Un poco hacia atrás: por delante lo taparían los bloques que se amontonan en el hueco.
        apagada
          ? letra('apagada', 1.1, [0, 0], { letra: 'interfaz' })
          : letra(String(numero), CUERPO, [0, -0.28]),
      ],
    }),
    caja(`hueco-${cual}`, tiene ? suya : hueco, [x, y, HUECO.z], [HUECO.ancho, 0.1, HUECO.fondo], papel, {
      tono: -0.25,
      impresos: tiene ? [] : [letra('nada', CUERPO)],
    }),
  ];
}

const BLOQUE = { rojo: 'cobre', azul: 'silicio' } as const satisfies Record<Color, Material>;
/** El silicio cambia de color según desde dónde se mira. En la «A», que queda a un lado, sin esto saldría amarillo. */
const TONO_DEL_AZUL: Readonly<Partial<Record<Maquina, number>>> = { A: -0.5 };
const deLaPropuesta = ({ numero, color }: Propuesta) => ({
  impresos: [letra(`${String(numero)} ${color}`, CUERPO)],
});

/** Lo que ha aceptado una máquina, lo último encima. Los votos que han elegido un color llevan debajo una chapa dorada. */
function votos(cual: Maquina, { aceptado, elegidos = [], luces }: Estado): readonly Solido[] {
  const { hueco } = PIEZAS[cual];
  let y = encima(cual) + 0.1;
  return (aceptado[cual] ?? []).flatMap((uno, i, todos): readonly Solido[] => {
    const cuenta =
      elegidos.includes(uno.color) && !todos.slice(i + 1).some(({ color }) => color === uno.color);
    const chapa = cuenta ? 0.17 : 0;
    const mide: V3 = [HUECO.ancho, i === todos.length - 1 ? alto(uno.numero) : DEBAJO, HUECO.fondo];
    const en: V3 = [enX(cual), y + chapa, HUECO.z];
    y += chapa + mide[1];
    return [
      ...(cuenta
        ? [
            caja(
              `chapa-${uno.color}-${cual}`,
              hueco,
              [en[0], en[1] - chapa, en[2]],
              [HUECO.ancho + 0.5, chapa, HUECO.fondo + 0.5],
              'oro',
              DEL_ROJO,
            ),
          ]
        : []),
      caja(`${uno.de}-${cual}`, hueco, en, mide, BLOQUE[uno.color], {
        ...DEL_ROJO,
        ...deLaPropuesta(uno),
        tono: uno.color === 'azul' ? (TONO_DEL_AZUL[cual] ?? 0) : 0,
        luz: luces.includes(hueco) && i === todos.length - 1 ? 1 : 0,
      }),
    ];
  });
}

/** Los rojos de Ana, uno para cada máquina. Los que no ha mandado esperan dentro del que tiene en la mesa. */
function rojos({ aceptado, ana = 1, deCamino = [], noEntra = [], luces, va }: Estado): readonly Solido[] {
  const enLaMesa: V3 = [enX('A') + PASO / 2 + 0.7, MESA, FILA.mesa];
  const mide: V3 = [HUECO.ancho, alto(ana), HUECO.fondo];
  const comun = deLaPropuesta({ ...ROJO, numero: ana });
  return [
    caja('el-rojo', 'ana', enLaMesa, mide, 'cobre', {
      ...DE_LA_MESA,
      ...comun,
      luz: luces.includes('ana') ? 1 : 0,
    }),
    ...MAQUINAS.flatMap((cual) => {
      const x = enX(cual);
      const id = `ana-${cual}`;
      const yaTieneOtro = aceptado[cual]?.some(({ de }) => de === 'ana') === true;
      if (noEntra.includes(cual))
        return [
          caja(yaTieneOtro ? `${id}-otra-vez` : id, 'ana', [x, suelo(cual), PARADO], mide, 'cobre', comun),
        ];
      if (yaTieneOtro) return [];
      if (!deCamino.includes(cual))
        return [
          caja(id, 'ana', enLaMesa, [mide[0] * 0.8, mide[1] * 0.8, mide[2] * 0.8], 'cobre', DE_LA_MESA),
        ];
      const aire: V3 = [x, 1.2, FILA.promesas + 1.2];
      const seManda = va === 'el-rojo';
      return [
        caja(id, 'ana', aire, mide, 'cobre', { ...DEL_ROJO, ...comun, luz: seManda ? 1 : 0 }),
        ...(seManda
          ? flecha(
              `hilo-del-rojo-${cual}`,
              'ana',
              [enLaMesa[0], enLaMesa[1] + mide[1] * 0.8, enLaMesa[2] + mide[2] / 2],
              [x, aire[1] + mide[1] / 2, aire[2] - mide[2] / 2],
              { arco: 0.3 },
            )
          : []),
      ];
    }),
  ];
}

/** Quien propone: un peón, su nombre y, si es Bea, el color que querría. */
function persona(quien: 'ana' | 'bea', x: number, luces: readonly string[]): readonly Solido[] {
  const y = MESA;
  const luz = luces.includes(quien) ? 1 : 0;
  return [
    {
      id: `cuerpo-${quien}`,
      pieza: quien,
      forma: 'cilindro',
      en: [x, y, FILA.mesa],
      mide: [1.7, 1.7, 1.7],
      material: 'papel',
      luz,
      ...DE_LA_MESA,
    },
    {
      id: `cabeza-${quien}`,
      pieza: quien,
      forma: 'esfera',
      en: [x, y + 1.6, FILA.mesa],
      mide: [1.5, 1.5, 1.5],
      material: 'papel',
      luz,
      ...DE_LA_MESA,
    },
    caja(`nombre-${quien}`, quien, [x + 2.5, y, FILA.mesa], [2.8, 1.25, 2], 'papel', {
      ...DE_LA_MESA,
      luz,
      impresos: [letra(quien === 'ana' ? 'Ana' : 'Bea', CUERPO, [0, 0], { letra: 'interfaz' })],
    }),
  ];
}

/** Los tres sitios de la mesa de Bea en los que deja lo que le contestan. Delante de cada uno está una de sus máquinas. */
const SITIOS = ['C', 'D', 'E'] as const;

/** Por dónde va lo que manda Bea para no atravesar los muros: de qué punto del borde sale y a qué lado del hueco cae. */
const PASILLO = {
  A: { sale: -2, cae: 2.4 },
  B: { sale: -2, cae: 2.4 },
  C: { sale: -2, cae: 2.62 },
  D: { sale: 1.5, cae: 2.7 },
  E: { sale: 2.5, cae: -2.6 },
} as const satisfies Record<Maquina, { sale: number; cae: number }>;

function mesaDeBea(estado: Estado): readonly Solido[] {
  const { prometido, aceptado, bea, promesas = [], propone, noEntraLoDeBea = [], va, luces } = estado;
  const y = MESA;
  const luzDe = (pieza: string): number => (luces.includes(pieza) ? 1 : 0);
  const sitioDePrepara: V3 = [enX('C') + 0.5, y, FILA.mesa];
  const sitioDeAcepta: V3 = [enX('D') + 0.4, y, FILA.mesa];
  // A quién se lo pide: a las que le han contestado, y si aún no hay ninguna, a las tres de delante.
  const alguien = promesas.length === 0 ? SITIOS : promesas.map(([quien]) => quien);
  const loQueSobra = bea === undefined ? [] : [letra(`${String(bea)} ?`, CUERPO)];
  return [
    caja('mesa-de-bea', 'bea', [7.6, 0, (FILA.promesas + FILA.mesa) / 2], [23, MESA, 5.4], 'carton', {
      tono: 0.1,
    }),
    ...persona('bea', 11.8, luces),
    caja('el-azul', 'bea', [17.2, y, FILA.mesa], [3.4, 1.25, 2], 'silicio', {
      ...DE_LA_MESA,
      impresos: [letra('azul', CUERPO)],
    }),
    caja('prepara', 'preparar', sitioDePrepara, [7.8, bea === undefined ? 0.12 : alto(bea), 2], 'papel', {
      ...DE_LA_MESA,
      luz: luzDe('preparar'),
      impresos: bea === undefined ? [] : [letra(`prepara ${String(bea)}`, CUERPO)],
    }),
    caja(
      'acepta',
      'aceptar',
      sitioDeAcepta,
      [HUECO.ancho, propone === undefined ? 0.12 : alto(propone.numero), 2],
      propone === undefined ? 'papel' : BLOQUE[propone.color],
      {
        ...DE_LA_MESA,
        luz: luzDe('aceptar'),
        impresos: propone === undefined ? loQueSobra : deLaPropuesta(propone).impresos,
      },
    ),
    // Lo que manda Bea sale de su mesa, y si no entra se queda detrás del muro.
    ...(propone === undefined
      ? []
      : MAQUINAS.flatMap((cual) => {
          if (aceptado[cual]?.some(({ de }) => de === 'bea') === true) return [];
          const fuera = noEntraLoDeBea.includes(cual);
          const mide: V3 = [HUECO.ancho, alto(propone.numero), HUECO.fondo];
          return [
            caja(
              `bea-${cual}`,
              'aceptar',
              fuera ? [enX(cual), suelo(cual), PARADO] : sitioDeAcepta,
              fuera ? mide : [mide[0] * 0.8, mide[1] * 0.8, mide[2] * 0.8],
              BLOQUE[propone.color],
              fuera ? deLaPropuesta(propone) : DE_LA_MESA,
            ),
          ];
        })),
    ...SITIOS.flatMap((sitio, i) => {
      const x = enX(sitio);
      const suya =
        promesas.find(([quien]) => quien === sitio) ?? promesas.find(([quien]) => quien < 'C' && i === 0);
      const tiene = suya?.[1] ?? null;
      const llego = suya !== undefined;
      const quien = suya?.[0] ?? sitio;
      const delMuro = encima(quien) + alto(prometido[MAQUINAS.indexOf(quien)] ?? 0);
      return [
        caja(
          `promesa-${sitio}`,
          'promesas',
          [x, y, FILA.promesas],
          [HUECO.ancho, llego ? 0.4 : 0.1, 2],
          tiene === null ? 'papel' : BLOQUE[tiene.color],
          {
            ...DE_LA_MESA,
            luz: luzDe('promesas'),
            impresos: tiene !== null ? deLaPropuesta(tiene).impresos : llego ? [letra('nada', CUERPO)] : [],
          },
        ),
        ...(va === 'promesas' && llego
          ? flecha(
              `hilo-de-la-promesa-${sitio}`,
              'promesas',
              [enX(quien) + 1.8, delMuro, MURO.z],
              [x + 1.8, y + 0.4, FILA.promesas + 0.5],
              { arco: 0.6 },
            )
          : []),
      ];
    }),
    ...alguien.flatMap((cual, i) => {
      const x = enX(cual);
      // Cada hilo sale de su sitio, a lo largo del borde de delante: del mismo punto harían un nudo.
      const desde = ([medio]: V3, corrido: number): V3 => [
        medio + corrido,
        y + alto(2) * 0.55,
        FILA.mesa + 1,
      ];
      const { sale, cae } = PASILLO[cual];
      const tiene = (aceptado[cual] ?? []).reduce((suma, { numero }) => suma + alto(numero), 0.1);
      return [
        ...(va === 'prepara'
          ? flecha(
              `hilo-de-prepara-${cual}`,
              'preparar',
              desde(sitioDePrepara, (i - 1) * 2.4),
              [x - 1.6, encima(cual) + alto(prometido[MAQUINAS.indexOf(cual)] ?? 0), MURO.z],
              { arco: 0.3 },
            )
          : []),
        ...(va === 'acepta'
          ? flecha(
              `hilo-de-acepta-${cual}`,
              'aceptar',
              desde(sitioDeAcepta, sale),
              [x + cae, encima(cual) + tiene + 0.1, HUECO.z],
              { arco: 1.6 },
            )
          : []),
      ];
    }),
  ];
}

const solidosDe = (estado: Estado): readonly Solido[] => [
  ...mayorias(),
  ...MAQUINAS.flatMap((cual) => [...maquina(cual, estado), ...votos(cual, estado)]),
  caja('mesa-de-ana', 'ana', [-11.7, 0, FILA.mesa], [15, MESA, 3.2], 'carton', { tono: 0.1 }),
  ...persona('ana', -17.8, estado.luces),
  ...rojos(estado),
  ...mesaDeBea(estado),
];

const MIRAR = { grados: -10, altura: 48 } as const;
/** La misma en todos los pasos: si se calculara en cada uno, la lámina daría saltos. */
const { pose: POSE } = conCamara(solidosDe(REPOSO), MIRAR);

export function montaje(estado: Estado): Montaje {
  return { ...conCamara(solidosDe(estado), MIRAR), pose: POSE };
}

/**
 * Cinco máquinas en fila y, detrás, las dos que proponen. Lo que una máquina ha prometido es un muro tan alto como su
 * número, y cada propuesta es un bloque tan alto como el suyo: si es más bajo que el muro, no entra. La mayoría de Ana y
 * la de Bea son dos bandejas que se cruzan, y la C está en las dos.
 */
import type { EstadoDelPaso } from '#dominio/montaje/contrato.ts';
import { caja, conCamara, flecha, letra, pasosDe } from '#dominio/montaje/formas.ts';
import type { Montaje, Solido, V3 } from '#dominio/montaje/montaje.ts';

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

export interface Estado {
  /** El número que ha prometido cada una, y 0 si ninguno. */
  readonly prometido: Prometido;
  /** Las que han aceptado el rojo de Ana. */
  readonly tienenElRojo: readonly Maquina[];
  /** A dónde va el rojo de Ana y no ha llegado, y dónde se ha quedado sin entrar. */
  readonly deCamino: readonly Maquina[];
  readonly noEntra?: readonly Maquina[];
  /** Lo que tiene Bea en su mesa. */
  readonly prepara: boolean;
  readonly promesas: readonly Maquina[];
  readonly propone?: boolean;
  /** Lo que se está mandando en este momento. */
  readonly va?: 'el-rojo' | 'prepara' | 'promesas' | 'acepta';
  /** Las piezas encendidas. */
  readonly luces: readonly string[];
}

export const REPOSO: Estado = {
  prometido: [1, 1, 2, 2, 2],
  tienenElRojo: ['C'],
  deCamino: ['A', 'B'],
  prepara: true,
  promesas: ['C', 'D', 'E'],
  luces: [],
};
const ANTES_DE_BEA: Estado = {
  prometido: [1, 1, 1, 0, 0],
  tienenElRojo: ['C'],
  deCamino: ['A', 'B'],
  prepara: false,
  promesas: [],
  luces: [],
};

export const estadoDelPaso = pasosDe<Estado>({
  enterarse: [
    { ...ANTES_DE_BEA, tienenElRojo: [], deCamino: ['A', 'B', 'C'], va: 'el-rojo', luces: ['ana'] },
    { ...ANTES_DE_BEA, luces: ['comun/aceptado'] },
    { ...ANTES_DE_BEA, prepara: true, va: 'prepara', luces: ['preparar'] },
    { ...ANTES_DE_BEA, prometido: [1, 1, 2, 0, 0], prepara: true, luces: ['comun/prometido'] },
    { ...REPOSO, va: 'promesas', luces: ['promesas'] },
    { ...REPOSO, propone: true, va: 'acepta', luces: ['aceptar'] },
  ],
  'cerrar-el-paso': [
    {
      ...REPOSO,
      prometido: [1, 1, 1, 2, 2],
      noEntra: ['D', 'E'],
      promesas: ['D', 'E'],
      luces: ['mayoria-de-bea/d', 'mayoria-de-bea/e'],
    },
    { ...REPOSO, noEntra: ['D', 'E'], luces: ['comun/prometido', 'comun/aceptado'] },
    {
      ...REPOSO,
      tienenElRojo: ['A', 'B', 'C'],
      deCamino: [],
      noEntra: ['D', 'E'],
      propone: true,
      luces: ['mayoria-de-ana/a', 'mayoria-de-ana/b', 'comun/aceptado'],
    },
  ],
}) satisfies EstadoDelPaso<Estado>;

const PASO = 7.4;
const CUERPO = 1.3;
/** Lo alto de un muro o de una propuesta con ese número. */
const alto = (numero: number): number => 0.3 + numero * 0.87;
const enX = (maquina: Maquina): number => (MAQUINAS.indexOf(maquina) - 2) * PASO;

const BANDEJA = { ana: 0.4, bea: 0.8 } as const;
const DISCO = { diametro: 7, alto: 0.35 } as const;
const MURO = { z: -1.75, ancho: 4.5, fondo: 1.5 } as const;
const HUECO = { z: 0.3, ancho: 5.6, fondo: 1.9 } as const;
const LETRA = 2.4;
/** Dónde se para el rojo si el muro es más alto que él. */
const PARADO = MURO.z - MURO.fondo / 2 - 0.95 - HUECO.fondo / 2;
/** Las dos filas de detrás: la de las promesas y la de las que proponen. */
const FILA = { promesas: -7.4, mesa: -10.1 } as const;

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

function maquina(cual: Maquina, { prometido, tienenElRojo, luces }: Estado): readonly Solido[] {
  const x = enX(cual);
  const y = encima(cual);
  const { entera: suya, muro, hueco, disco } = PIEZAS[cual];
  const numero = prometido[MAQUINAS.indexOf(cual)] ?? 0;
  const tieneElRojo = tienenElRojo.includes(cual);
  const luzDe = (pieza: string): number => (luces.includes(pieza) ? 1 : 0);
  return [
    ...(cual === 'C' ? enLasDos(suya, x) : []),
    {
      id: `disco-${cual}`,
      pieza: disco,
      forma: 'cilindro',
      en: [x, suelo(cual), 0],
      mide: [DISCO.diametro, DISCO.alto, DISCO.diametro],
      material: 'aluminio',
    },
    caja(`letra-${cual}`, suya, [x, y, LETRA], [2.6, 0.1, 1.6], 'papel', {
      impresos: [letra(cual, 1.6, [0, 0], { letra: 'interfaz' })],
    }),
    caja(`muro-${cual}`, muro, [x, y, MURO.z], [MURO.ancho, alto(numero), MURO.fondo], 'papel', {
      ...DEL_MURO,
      luz: luzDe(muro),
      impresos: [letra(String(numero), CUERPO)],
    }),
    caja(
      `hueco-${cual}`,
      tieneElRojo ? suya : hueco,
      [x, y, HUECO.z],
      [HUECO.ancho, 0.1, HUECO.fondo],
      'papel',
      { tono: -0.25, impresos: tieneElRojo ? [] : [letra('nada', CUERPO)] },
    ),
  ];
}

/** Los rojos de Ana, uno para cada máquina. Los que no ha mandado esperan dentro del que tiene en la mesa. */
function rojos({ tienenElRojo, deCamino, noEntra = [], luces, va }: Estado): readonly Solido[] {
  const enLaMesa: V3 = [enX('A') + PASO / 2, BANDEJA.ana, FILA.mesa];
  const mide: V3 = [HUECO.ancho, alto(1), HUECO.fondo];
  const comun = { impresos: [letra('1 rojo', CUERPO)] };
  return [
    caja('el-rojo', 'ana', enLaMesa, mide, 'cobre', {
      ...DE_LA_MESA,
      ...comun,
      luz: luces.includes('ana') ? 1 : 0,
    }),
    ...MAQUINAS.flatMap((cual) => {
      const x = enX(cual);
      const { hueco } = PIEZAS[cual];
      const id = `rojo-${cual}`;
      if (tienenElRojo.includes(cual))
        return [
          caja(id, hueco, [x, encima(cual) + 0.1, HUECO.z], mide, 'cobre', {
            ...DEL_ROJO,
            ...comun,
            luz: luces.includes(hueco) ? 1 : 0,
          }),
        ];
      if (noEntra.includes(cual)) return [caja(id, 'ana', [x, suelo(cual), PARADO], mide, 'cobre', comun)];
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
function persona(quien: 'ana' | 'bea', x: number, { luces }: Estado): readonly Solido[] {
  const y = BANDEJA.ana;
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

const MAYORIA_DE_BEA = ['C', 'D', 'E'] as const;

function mesaDeBea({ prometido, prepara, promesas, propone = false, va, luces }: Estado): readonly Solido[] {
  const y = BANDEJA.ana;
  const luzDe = (pieza: string): number => (luces.includes(pieza) ? 1 : 0);
  const sitioDePrepara: V3 = [enX('C') + 0.5, y, FILA.mesa];
  const sitioDeAcepta: V3 = [enX('D') + 0.4, y, FILA.mesa];
  return [
    caja('mesa-de-bea', 'bea', [7.6, 0, (FILA.promesas + FILA.mesa) / 2], [23, BANDEJA.ana, 5.4], 'carton', {
      tono: 0.1,
    }),
    ...persona('bea', 11.8, { prometido, prepara, promesas, luces, tienenElRojo: [], deCamino: [] }),
    caja('el-azul', 'bea', [17.2, y, FILA.mesa], [3.4, 1.25, 2], 'silicio', {
      ...DE_LA_MESA,
      impresos: [letra('azul', CUERPO)],
    }),
    caja('prepara', 'preparar', sitioDePrepara, [7.8, prepara ? alto(2) : 0.12, 2], 'papel', {
      ...DE_LA_MESA,
      luz: luzDe('preparar'),
      impresos: prepara ? [letra('prepara 2', CUERPO)] : [],
    }),
    caja(
      'acepta',
      'aceptar',
      sitioDeAcepta,
      [HUECO.ancho, propone ? alto(2) : 0.12, 2],
      propone ? 'cobre' : 'papel',
      {
        ...DE_LA_MESA,
        luz: luzDe('aceptar'),
        impresos: propone ? [letra('2 rojo', CUERPO)] : prepara ? [letra('2 ?', CUERPO)] : [],
      },
    ),
    ...MAYORIA_DE_BEA.flatMap((cual, i) => {
      const x = enX(cual);
      // Cada hilo sale de su sitio, a lo largo del borde de delante: del mismo punto harían un nudo.
      const deSuSitio = ([medio]: V3, separa: number): V3 => [
        medio + (i - 1) * separa,
        y + alto(2) * 0.55,
        FILA.mesa + 1,
      ];
      const llego = promesas.includes(cual);
      const dice = cual === 'C' ? '1 rojo' : 'nada';
      return [
        caja(
          `promesa-${cual}`,
          'promesas',
          [x, y, FILA.promesas],
          [HUECO.ancho, llego ? 0.4 : 0.1, 2],
          llego && cual === 'C' ? 'cobre' : 'papel',
          { ...DE_LA_MESA, luz: luzDe('promesas'), impresos: llego ? [letra(dice, CUERPO)] : [] },
        ),
        ...(va === 'prepara'
          ? flecha(
              `hilo-de-prepara-${cual}`,
              'preparar',
              deSuSitio(sitioDePrepara, 2.4),
              [x - 1.6, encima(cual) + alto(prometido[MAQUINAS.indexOf(cual)] ?? 0), MURO.z],
              { arco: 0.3 },
            )
          : []),
        ...(va === 'promesas'
          ? flecha(
              `hilo-de-la-promesa-${cual}`,
              'promesas',
              [x + 1.8, encima(cual) + alto(2), MURO.z],
              [x + 1.8, y + 0.4, FILA.promesas + 0.5],
              { arco: 0.6 },
            )
          : []),
        ...(va === 'acepta'
          ? flecha(
              `hilo-de-acepta-${cual}`,
              'aceptar',
              deSuSitio(sitioDeAcepta, 2),
              [x + 2.4, encima(cual) + (cual === 'C' ? alto(1) : 0.2), HUECO.z],
              { arco: 3.4 },
            )
          : []),
      ];
    }),
  ];
}

const solidosDe = (estado: Estado): readonly Solido[] => [
  ...mayorias(),
  ...MAQUINAS.flatMap((cual) => maquina(cual, estado)),
  caja('mesa-de-ana', 'ana', [-11.7, 0, FILA.mesa], [15, BANDEJA.ana, 3.2], 'carton', { tono: 0.1 }),
  ...persona('ana', -17.8, estado),
  ...rojos(estado),
  ...mesaDeBea(estado),
];

const MIRAR = { grados: -10, altura: 48 } as const;
/** La misma en todos los pasos: si se calculara en cada uno, la lámina daría saltos. */
const { pose: POSE } = conCamara(solidosDe(REPOSO), MIRAR);

export function montaje(estado: Estado): Montaje {
  return { ...conCamara(solidosDe(estado), MIRAR), pose: POSE };
}

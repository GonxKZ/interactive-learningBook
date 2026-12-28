/**
 * Tres mesas, una por ciudad, y detrás lo que les llegó de fuera. En Oslo está la cola del peaje, y debajo de cada vehículo,
 * su objeto: lo común primero y lo propio al final. En Palo Alto hay tres cosas distintas con la misma muesca, porque a
 * las tres se les habla igual. En el MIT, un conjunto cerrado por los cuatro lados, con sus operaciones por fuera.
 *
 * Oslo y el MIT tienen cada uno un hueco que rellena otro: la tarifa, en cada subclase, y `equal`, en el tipo que llegue.
 */
import type { EstadoDelPaso } from '#dominio/montaje/contrato.ts';
import { caja, conCamara, letra, pasosDe } from '#dominio/montaje/formas.ts';
import type { Mas } from '#dominio/montaje/formas.ts';
import type { Montaje, Solido, V3 } from '#dominio/montaje/montaje.ts';

type Luz = (id: string) => number;
export interface Estado {
  readonly habla?: string;
  /** Lo que todavía no se ha inventado. */
  readonly sin: readonly string[];
  /** Cuántos vehículos han llegado al peaje. */
  readonly cola: 0 | 2;
  /** Los mensajes han llegado a quien los recibe. */
  readonly llegan: boolean;
  /** Los módulos, abiertos: se ve lo que esconden. */
  readonly abiertos: boolean;
}
export const REPOSO: Estado = { sin: [], cola: 2, llegan: false, abiertos: false };
const DEL_TODO = ['simula-1', 'hoare', 'simula-67', 'virtual', 'mensaje'] as const;
const DEL_TIPO = ['cluster', 'iterador', 'where'] as const;
export const estadoDelPaso = pasosDe<Estado>({
  'del-proceso-al-mensaje': [
    { ...REPOSO, habla: 'oslo', cola: 0, sin: DEL_TODO.slice(1, 4) },
    { ...REPOSO, habla: 'simula-1', sin: DEL_TODO.slice(1, 4) },
    { ...REPOSO, habla: 'hoare', sin: DEL_TODO.slice(2, 4) },
    { ...REPOSO, habla: 'simula-67', sin: ['virtual'] },
    { ...REPOSO, habla: 'virtual' },
    { ...REPOSO, habla: 'mensaje', llegan: true },
  ],
  'del-modulo-al-tipo': [
    { ...REPOSO, habla: 'parnas', abiertos: true, sin: DEL_TIPO },
    { ...REPOSO, habla: 'mit', sin: DEL_TIPO },
    { ...REPOSO, habla: 'cluster', sin: ['iterador', 'where'] },
    { ...REPOSO, habla: 'iterador', sin: ['where'] },
    { ...REPOSO, habla: 'where' },
  ],
}) satisfies EstadoDelPaso<Estado>;

const SUELO = 0.4;
const CUERPO = 1.3;
const SUBE: Mas = { aparte: [0, 0.9, 0.9], turno: 0.3 };

/* — Las mesas ———————————————————————————————————————————————————————————————————— */

interface Mesa {
  readonly x: readonly [desde: number, hasta: number];
  readonly z: readonly [desde: number, hasta: number];
  readonly rotulo: string;
}
const DELANTE = [-3.8, 9.3] as const;
const DETRAS = [-11, -4.7] as const;
const MESAS = {
  oslo: { x: [-25.4, -6.2], z: DELANTE, rotulo: 'Oslo' },
  'palo-alto': { x: [-5.3, 7.3], z: DELANTE, rotulo: 'Palo Alto' },
  mit: { x: [8.2, 24.8], z: DELANTE, rotulo: 'el MIT' },
  hoare: { x: [-25.4, -6.2], z: DETRAS, rotulo: 'Hoare' },
  parnas: { x: [-5.3, 9.6], z: DETRAS, rotulo: 'Parnas' },
  alphard: { x: [10.5, 24.8], z: DETRAS, rotulo: 'Alphard' },
} as const satisfies Readonly<Record<string, Mesa>>;
type Cual = keyof typeof MESAS;
const CUALES = ['oslo', 'palo-alto', 'mit', 'hoare', 'parnas', 'alphard'] as const satisfies readonly Cual[];

const mesas = (luz: Luz): readonly Solido[] =>
  CUALES.flatMap((cual) => {
    const { x, z, rotulo } = MESAS[cual];
    // En la esquina de Oslo está la cabina del peaje.
    const desde = x[0] + (cual === 'oslo' ? 2.7 : 0.5);
    const ancho = 0.5 * 1.4 * rotulo.length + 0.6;
    return [
      caja(
        cual,
        cual,
        [(x[0] + x[1]) / 2, 0, (z[0] + z[1]) / 2],
        [x[1] - x[0], SUELO, z[1] - z[0]],
        'carton',
        {
          luz: luz(cual) * 0.5,
        },
      ),
      caja(`rotulo-${cual}`, null, [desde + ancho / 2, SUELO, z[0] + 1.05], [ancho, 0.02, 1.5], 'carton', {
        impresos: [letra(rotulo, 1.4, [0, 0], { letra: 'interfaz' })],
      }),
    ];
  });

/** Una ficha con un renglón. */
const ficha = (
  id: string,
  pieza: string,
  en: V3,
  [ancho, fondo]: readonly [number, number],
  dice: string,
  mas: Mas = {},
): Solido =>
  caja(id, pieza, en, [ancho, 0.45, fondo], 'papel', {
    ...SUBE,
    impresos: dice === '' ? [] : [letra(dice, CUERPO)],
    ...mas,
  });

/** Cuatro paredes, sin tapa y sin fondo. */
function cajon(
  id: string,
  pieza: string,
  [x, y, z]: V3,
  [ancho, alto, fondo]: V3,
  pared: number,
  mas: Mas,
): readonly Solido[] {
  const lados = [
    { lado: 'detras', en: [x, y, z - (fondo - pared) / 2], mide: [ancho, alto, pared] },
    { lado: 'delante', en: [x, y, z + (fondo - pared) / 2], mide: [ancho, alto, pared] },
    { lado: 'izquierda', en: [x - (ancho - pared) / 2, y, z], mide: [pared, alto, fondo - 2 * pared] },
    { lado: 'derecha', en: [x + (ancho - pared) / 2, y, z], mide: [pared, alto, fondo - 2 * pared] },
  ] as const;
  return lados.map(({ lado, en, mide }) => caja(`${id}/${lado}`, pieza, en, mide, 'carton', mas));
}

/* — Oslo ————————————————————————————————————————————————————————————————————————— */

const CLASES = [
  { id: 'camion', dice: 'camión', x: -18.9, tarifa: '9' },
  { id: 'autobus', dice: 'autobús', x: -10.9, tarifa: '2' },
] as const;
const COLA_Z = 0.3;
const OBJETO_Z = 3.4;
const COLUMNA = 7.5;

/** De perfil, con las ruedas a este lado. El camión lleva la cabina suelta. */
function vehiculo(id: string, dice: string, x: number, luz: number): readonly Solido[] {
  const mas: Mas = { ...SUBE, luz };
  const largo = 6.6;
  const alto = SUELO + 0.35;
  const cabina = id === 'camion' ? 1.35 : 0.5;
  return [
    caja(`cabina-${id}`, 'simula-1', [x - (largo - cabina) / 2, alto, COLA_Z], [cabina, 0.95, 2], 'papel', {
      ...mas,
      tono: -0.3,
    }),
    caja(
      `caja-${id}`,
      'simula-1',
      [x + cabina / 2 + 0.05, alto, COLA_Z],
      [largo - cabina - 0.1, 1.25, 2.1],
      'papel',
      { ...mas, impresos: [letra(dice, CUERPO)] },
    ),
    ...[-2.5, 0.9, 2.3].map((corre, i): Solido => ({
      id: `rueda-${id}-${String(i)}`,
      pieza: 'simula-1',
      forma: 'cilindro',
      en: [x + corre, SUELO + 0.45, COLA_Z + 0.85],
      mide: [0.9, 0.35, 0.9],
      material: 'papel',
      ...mas,
      tono: -0.55,
      giro: [90, 0, 0],
    })),
  ];
}

function oslo({ cola, sin }: Estado, luz: Luz): readonly Solido[] {
  const [izquierda] = MESAS.oslo.x;
  const suya = luz('oslo');
  return [
    // La cabina del peaje y su barrera.
    caja('peaje', 'oslo', [izquierda + 1.3, SUELO, COLA_Z - 2.6], [1.5, 1.2, 1.5], 'papel', {
      tono: -0.2,
      luz: suya,
    }),
    caja('techo', 'oslo', [izquierda + 1.3, SUELO + 1.2, COLA_Z - 2.6], [2, 0.2, 2], 'papel', { luz: suya }),
    caja('barrera', 'oslo', [izquierda + 1.7, SUELO + 0.6, COLA_Z - 0.35], [0.28, 0.2, 3], 'papel', {
      luz: suya,
    }),
    caja('poste', 'oslo', [izquierda + 1.7, SUELO, COLA_Z + 1.05], [0.4, 0.6, 0.4], 'papel', {
      tono: -0.2,
      luz: suya,
    }),
    ...(sin.includes('simula-1')
      ? []
      : CLASES.flatMap(({ id, dice, x }) => vehiculo(id, dice, x + (cola === 0 ? 0.9 : 0), luz('simula-1')))),
    ...CLASES.flatMap(({ id, dice, x, tarifa }): readonly Solido[] => {
      const conHueco = !sin.includes('virtual');
      const parte = (n: number, cual: string, texto: string, mas: Mas = {}): Solido =>
        ficha(`${cual}-de-${id}`, 'simula-67', [x, SUELO, OBJETO_Z + n * 1.9], [COLUMNA, 1.86], texto, {
          luz: luz('simula-67'),
          ...mas,
        });
      return [
        ...(sin.includes('simula-67')
          ? []
          : [
              parte(0, 'enlace', 'enlace', { tono: -0.22 }),
              parte(1, 'vehiculo', '', {
                tono: -0.1,
                impresos: [letra('vehículo', CUERPO, [conHueco ? -1.05 : 0, 0])],
              }),
              parte(2, 'propio', dice),
            ]),
        ...(conHueco
          ? ([
              ...cajon(
                `hueco-${id}`,
                'virtual',
                [x + 2.7, SUELO + 0.45, OBJETO_Z + 1.9],
                [1.8, 0.35, 1.7],
                0.16,
                {
                  ...SUBE,
                  tono: -0.3,
                  luz: luz('virtual'),
                },
              ),
              caja(
                `tarifa-${id}`,
                'virtual',
                [x + 2.7, SUELO + 0.45, OBJETO_Z + 1.9],
                [1.4, 0.55, 1.3],
                'papel',
                {
                  ...SUBE,
                  luz: luz('virtual'),
                  impresos: [letra(tarifa, CUERPO)],
                },
              ),
            ] satisfies readonly Solido[])
          : []),
      ];
    }),
  ];
}

/** Un registro con lo común y otro con lo común y lo suyo. Solo datos. */
const hoare = ({ sin }: Estado, luz: Luz): readonly Solido[] =>
  sin.includes('hoare')
    ? []
    : (['toneladas', 'viajeros'] as const).flatMap((campo, i) => {
        const z = DETRAS[0] + 1.35 + i * 2.1;
        const mas = { luz: luz('hoare') };
        return [
          ficha(`comun-${campo}`, 'hoare', [-15.9, SUELO, z], [4.2, 1.9], 'ejes', { ...mas, tono: -0.1 }),
          ficha(`suyo-${campo}`, 'hoare', [-9.95, SUELO, z], [7.6, 1.9], campo, mas),
        ];
      });

/* — Palo Alto ———————————————————————————————————————————————————————————————————— */

/** A cada uno, su mensaje. Todos los que reciben tienen la misma muesca, y todos los mensajes, la misma punta. */
const HABLAN = [
  { id: 'numero', dice: '3', pide: '+ 4' },
  { id: 'clase', dice: 'Camion', pide: 'new' },
  { id: 'trozo', dice: '[ ]', pide: 'value' },
] as const;
const PUNTA = 0.85;

function paloAlto({ llegan }: Estado, luz: Luz): readonly Solido[] {
  const [izquierda, derecha] = MESAS['palo-alto'].x;
  const [mensaje, objeto] = [4.6, 5.7];
  const objetoX = derecha - 0.5 - objeto / 2;
  const hasta = objetoX - objeto / 2;
  const mensajeX = llegan ? hasta - mensaje / 2 + 0.04 : izquierda + 0.4 + mensaje / 2;
  return HABLAN.flatMap(({ id, dice, pide }, i): readonly Solido[] => {
    const z = -0.2 + i * 3.35;
    const [m, o, f] = [mensaje / 2, objeto / 2, 1.25];
    return [
      {
        id: `objeto-${id}`,
        pieza: 'todo-objeto',
        forma: 'hoja',
        en: [objetoX, SUELO, z],
        grosor: 0.6,
        material: 'papel',
        ...SUBE,
        luz: luz('todo-objeto'),
        hoja: {
          contorno: [
            [-o, -f],
            [o - 0.7, -f],
            [o, -f + 0.7],
            [o, f - 0.7],
            [o - 0.7, f],
            [-o, f],
            [-o, f * 0.72],
            [-o + PUNTA, 0],
            [-o, -f * 0.72],
          ],
          impresos: [letra(dice, CUERPO, [PUNTA / 2, 0])],
        },
      },
      {
        id: `mensaje-${id}`,
        pieza: 'mensaje',
        forma: 'hoja',
        en: [mensajeX, SUELO, z],
        grosor: 0.35,
        material: 'papel',
        tono: -0.15,
        ...SUBE,
        luz: luz('mensaje'),
        hoja: {
          contorno: [
            [-m, -f * 0.72],
            [m, -f * 0.72],
            [m + PUNTA - 0.05, 0],
            [m, f * 0.72],
            [-m, f * 0.72],
          ],
          impresos: [letra(pide, CUERPO)],
        },
      },
    ];
  });
}

/* — El MIT ——————————————————————————————————————————————————————————————————————— */

/** El conjunto de `ejemplos/objetos/iterador`. */
const DENTRO: readonly number[] = [3, 17, 24];
const CAJA = { x: 15.9, z: 0.5, ancho: 14, fondo: 3.1 } as const;
const PUERTAS = [
  { id: 'mete', x: 10.6, ancho: 3.8 },
  { id: 'tiene', x: 14.95, ancho: 4.5 },
] as const;
const PUERTA_Z = CAJA.z + CAJA.fondo / 2 + 1.05;

function mit({ sin }: Estado, luz: Luz): readonly Solido[] {
  const cerrado = !sin.includes('cluster');
  const conIterador = !sin.includes('iterador');
  const FILA_Z = PUERTA_Z + 2.3;
  return [
    // La representación: 32 bits, y en alto los de los números que están.
    ...Array.from({ length: 32 }, (_, bit): Solido => {
      const esta = DENTRO.includes(bit);
      return caja(
        `bit-${String(bit)}`,
        cerrado ? 'cluster' : 'mit',
        [CAJA.x + ((bit % 16) - 7.5) * 0.78, SUELO, CAJA.z + (bit < 16 ? -0.65 : 0.65)],
        [0.66, esta ? 0.95 : 0.3, 1.05],
        'papel',
        { tono: esta ? 0 : -0.3, luz: esta ? Math.max(luz('cluster'), luz('mit')) : 0 },
      );
    }),
    ...(cerrado
      ? [
          ...cajon('paredes', 'cluster', [CAJA.x, SUELO, CAJA.z], [CAJA.ancho, 0.95, CAJA.fondo], 0.28, {
            tono: -0.2,
            luz: luz('cluster') * 0.6,
          }),
          ...PUERTAS.map(({ id, x, ancho }) =>
            ficha(`puerta-${id}`, 'cluster', [x, SUELO, PUERTA_Z], [ancho, 1.8], id, { luz: luz('cluster') }),
          ),
        ]
      : []),
    ...(conIterador
      ? [
          ficha('puerta-elementos', 'iterador', [20.95, SUELO, PUERTA_Z], [7.1, 1.8], 'elementos', {
            luz: luz('iterador'),
          }),
          ficha('for', 'iterador', [10.4, SUELO, FILA_Z], [3.4, 1.9], 'for', {
            tono: -0.15,
            luz: luz('iterador'),
          }),
          // El primero que sale es el que llega antes.
          ...DENTRO.map((n, i): Solido => ({
            id: `sale-${String(n)}`,
            pieza: 'iterador',
            forma: 'cilindro',
            en: [13.6 + i * 2.6, SUELO, FILA_Z],
            mide: [2.1, 0.4, 2.1],
            material: 'papel',
            ...SUBE,
            luz: luz('iterador'),
            impresos: [letra(String(n), CUERPO)],
          })),
        ]
      : []),
    ...(sin.includes('where')
      ? []
      : [
          ficha('exige', 'where', [13.3, SUELO, FILA_Z + 2.2], [9.4, 1.9], 'where t has', {
            luz: luz('where'),
          }),
          ...cajon('hueco-equal', 'where', [20.85, SUELO, FILA_Z + 2.2], [5.5, 0.45, 1.9], 0.16, {
            ...SUBE,
            tono: -0.3,
            luz: luz('where'),
          }),
          caja('equal', 'where', [20.85, SUELO, FILA_Z + 2.2], [5, 0.65, 1.45], 'papel', {
            ...SUBE,
            luz: luz('where'),
            impresos: [letra('equal', CUERPO)],
          }),
        ]),
  ];
}

/* — Los de fuera ————————————————————————————————————————————————————————————————— */

/** Cajas cerradas, con la tapa corredera. Dentro de cada una hay una manera de hacer las cosas. */
const MODULOS = [
  { id: 'lineas', dice: 'líneas', x: -2.4, ancho: 5.1 },
  { id: 'giros', dice: 'giros', x: 2.5, ancho: 4.3 },
  { id: 'orden', dice: 'orden', x: 7, ancho: 4.3 },
] as const;

function parnas({ abiertos }: Estado, luz: Luz): readonly Solido[] {
  const z = DETRAS[1] - 1.7;
  const mas: Mas = { luz: luz('parnas') };
  return MODULOS.flatMap(({ id, dice, x, ancho }, cual): readonly Solido[] => [
    ...cajon(`modulo-${id}`, 'parnas', [x, SUELO, z], [ancho, 1.1, 2.5], 0.2, { tono: -0.25, ...mas }),
    ...[0, 1, 2, 3].map((i) =>
      caja(
        `dentro-${id}-${String(i)}`,
        'parnas',
        [x + (i - 1.5) * (ancho - 0.8) * 0.25, SUELO + 0.1, z - 0.35],
        [(ancho - 0.8) * 0.18, cual === 2 ? 0.25 + i * 0.2 : cual === 1 && i === 0 ? 0.8 : 0.4, 1.4],
        'papel',
        { ...mas, luz: abiertos ? 1 : 0 },
      ),
    ),
    caja(`tapa-${id}`, 'parnas', [x, SUELO + 1.1, z + (abiertos ? 1.55 : 0)], [ancho, 0.2, 2.5], 'papel', {
      ...SUBE,
      ...mas,
      impresos: [letra(dice, CUERPO)],
    }),
  ]);
}

/** Lo que hacía falta en Alphard para recorrer una colección. Las que no llevan nombre son las demás que tenía. */
const alphard = (luz: Luz): readonly Solido[] =>
  [
    { dice: 'empieza', x: 14.2, fila: 0, ancho: 6.2 },
    { dice: 'da otro', x: 20.7, fila: 0, ancho: 6.2 },
    { dice: '¿quedan?', x: 14.5, fila: 1, ancho: 6.8 },
    { dice: '', x: 19.4, fila: 1, ancho: 2.6 },
    { dice: '', x: 22.4, fila: 1, ancho: 2.6 },
  ].map(({ dice, x, fila, ancho }, i) =>
    ficha(
      `generador-${String(i)}`,
      'alphard',
      [x, SUELO, DETRAS[0] + 3.2 + fila * 1.95],
      [ancho, 1.8],
      dice,
      {
        luz: luz('alphard'),
        tono: dice === '' ? -0.25 : 0,
      },
    ),
  );

/* — Lo que pasó de unos a otros ———————————————————————————————————————————————————— */

interface Hilo {
  readonly id: string;
  /** A quién llega. */
  readonly a: string;
  readonly de: string;
  readonly puntos: readonly V3[];
}
const ALTO = SUELO + 0.5;
const HILOS: readonly Hilo[] = [
  {
    id: 'subclases',
    de: 'hoare',
    a: 'simula-67',
    puntos: [
      [-6.75, ALTO, DETRAS[0] + 3.45],
      [-6.6, ALTO, DELANTE[0] + 1],
      [-6.6, ALTO, OBJETO_Z + 1.9],
      [-7.1, ALTO, OBJETO_Z + 1.9],
    ],
  },
  {
    id: 'pasillo',
    de: 'simula-1',
    a: 'mensaje',
    puntos: [
      [-7.6, SUELO + 1.2, COLA_Z],
      [-4.9, ALTO, -0.2],
    ],
  },
  {
    id: 'sin-esconder',
    de: 'simula-67',
    a: 'cluster',
    puntos: [
      [-7.1, ALTO, OBJETO_Z + 4.6],
      [-4.6, ALTO, 8.75],
      [7.7, ALTO, 8.75],
      [7.75, ALTO, CAJA.z],
      [CAJA.x - CAJA.ancho / 2, ALTO + 0.4, CAJA.z],
    ],
  },
  {
    id: 'modulos',
    de: 'parnas',
    a: 'cluster',
    puntos: [
      [9, SUELO + 0.8, DETRAS[1] - 1.7],
      [15.4, SUELO + 1, CAJA.z - CAJA.fondo / 2],
    ],
  },
  {
    id: 'avion',
    de: 'alphard',
    a: 'iterador',
    puntos: [
      [23.85, ALTO, DETRAS[1] - 1.6],
      [24.35, ALTO, DELANTE[0] + 1],
      [24.35, ALTO, PUERTA_Z - 1.4],
      [23.9, ALTO, PUERTA_Z - 0.7],
    ],
  },
];

const hilos = ({ sin, habla }: Estado): readonly Solido[] =>
  HILOS.flatMap(({ id, a, de, puntos }): readonly Solido[] => {
    if (sin.includes(a) || sin.includes(de)) return [];
    const luz = habla === a ? 1 : 0;
    const radio = luz > 0 ? 0.13 : 0.07;
    const comun = { pieza: a, material: 'cobre' as const, luz };
    return puntos.slice(1).flatMap((hasta, i): readonly Solido[] => {
      const mide = i === puntos.length - 2 ? Math.max(0.4, radio * 4) : radio * 2;
      return [
        {
          ...comun,
          id: `${id}/${String(i)}`,
          forma: 'hilo',
          en: puntos[i] ?? hasta,
          hasta,
          radio,
          arco: puntos.length === 2 ? 0.7 : 0,
        },
        {
          ...comun,
          id: `${id}/${String(i)}/bola`,
          forma: 'esfera',
          en: [hasta[0], hasta[1] - mide / 2, hasta[2]],
          mide: [mide, mide, mide],
        },
      ];
    });
  });

function todos(estado: Estado): readonly Solido[] {
  const luz: Luz = (id) => (estado.habla === id ? 1 : 0);
  return [
    ...mesas(luz),
    ...hoare(estado, luz),
    ...oslo(estado, luz),
    ...paloAlto(estado, luz),
    ...parnas(estado, luz),
    ...alphard(luz),
    ...mit(estado, luz),
    ...hilos(estado),
  ];
}
/** La misma en todos los pasos: si se calculara en cada uno, la lámina daría saltos. */
const { pose: POSE } = conCamara(todos(REPOSO), { grados: -2, altura: 57 });
export const montaje = (estado: Estado): Montaje => ({ metros: 1e-2, pose: POSE, solidos: todos(estado) });

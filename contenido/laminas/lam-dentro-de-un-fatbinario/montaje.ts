/**
 * Un cubin es un bloque con las patillas de su generación, y cada tarjeta tiene las ranuras de la suya. A la izquierda está
 * el paquete, con dos cubins de la 8 y la hoja del PTX. En medio, el controlador, que prueba por orden. Si ninguno de los
 * dos entra, saca de la hoja uno a la medida de la tarjeta que hay, y guarda otro igual en el cajón.
 */
import type { EstadoDelPaso } from '#dominio/montaje/contrato.ts';
import { caja, cartela, conCamara, flecha, letra, pasosDe } from '#dominio/montaje/formas.ts';
import type { Mas } from '#dominio/montaje/formas.ts';
import type { Montaje, Solido, V3 } from '#dominio/montaje/montaje.ts';

export interface Estado {
  /** La capacidad de cómputo de la tarjeta que hay puesta. */
  readonly tarjeta: '8.9' | '12.0';
  /** Si se está probando el cubin de la 8.9 en la medida. */
  readonly prueba: boolean;
  /** Dónde está la hoja del PTX. */
  readonly ptx: 'paquete' | 'fuera' | 'traductor';
  /** Dónde está el cubin que se va a usar, si ya hay alguno. */
  readonly elegido: 'nadie' | 'traductor' | 'tarjeta';
  readonly guardado: boolean;
  readonly enciende: string | null;
}

export const REPOSO: Estado = {
  tarjeta: '8.9',
  prueba: false,
  ptx: 'paquete',
  elegido: 'tarjeta',
  guardado: false,
  enciende: null,
};
const NUEVA: Estado = { ...REPOSO, tarjeta: '12.0', elegido: 'nadie' };

export const estadoDelPaso = pasosDe<Estado>({
  'una-tarjeta-nueva': [
    { ...NUEVA, enciende: 'gpu' },
    { ...NUEVA, prueba: true, enciende: 'controlador/cubin-que-vale' },
    { ...NUEVA, ptx: 'fuera', enciende: 'fatbinario/ptx' },
    { ...NUEVA, ptx: 'traductor', elegido: 'traductor', enciende: 'controlador/jit' },
    { ...NUEVA, elegido: 'tarjeta', guardado: true, enciende: 'cache' },
  ],
}) satisfies EstadoDelPaso<Estado>;

type Patillas = 2 | 3;
/** Las de la generación 8 llevan dos patillas, y las de esta otra, tres. */
const PATILLAS: Readonly<Record<Estado['tarjeta'], Patillas>> = { '8.9': 2, '12.0': 3 };
/** A qué distancia del medio va cada una. */
const SITIOS: Readonly<Record<Patillas, readonly number[]>> = { 2: [-0.55, 0.55], 3: [-1, 0, 1] };

const luzDe = ({ enciende }: Estado, pieza: string, cuanta = 0.8): number =>
  enciende === pieza ? cuanta : 0;

/** Un cubin: el bloque, con su nombre encima, y las patillas a la derecha. */
const cubin = (
  id: string,
  pieza: string,
  [x, y, z]: V3,
  dice: string,
  cuantas: Patillas,
  mas: Mas = {},
): readonly Solido[] => [
  caja(id, pieza, [x, y, z], [3.7, 0.85, 2.9], 'resina', {
    impresos: [letra(dice, 1.1, [0, 0], { tinta: 'claro' })],
    turno: 0.3,
    ...mas,
  }),
  ...([0, 1, 2] as const).map((cual) => {
    const donde = SITIOS[cuantas][cual];
    return caja(
      `${id}/patilla/${String(cual)}`,
      pieza,
      [x + (donde === undefined ? 0 : 2.2), y + 0.25, z + (donde ?? 0)],
      donde === undefined ? [0.1, 0.1, 0.1] : [0.9, 0.35, 0.42],
      'oro',
      { turno: 0.3, ...mas, impresos: [] },
    );
  }),
];

/** Donde se enchufa un cubin: una barra con una ranura por patilla. */
const ranuras = (
  id: string,
  pieza: string,
  [x, y, z]: V3,
  cuantas: Patillas,
  luz: number,
): readonly Solido[] => [
  caja(id, pieza, [x, y, z], [1.3, 0.85, 3.3], 'aluminio', { luz }),
  ...([0, 1, 2] as const).map((cual) => {
    const donde = SITIOS[cuantas][cual];
    return caja(
      `${id}/ranura/${String(cual)}`,
      pieza,
      [x - 0.1, y + (donde === undefined ? 0.1 : 0.2), z + (donde ?? 0)],
      donde === undefined ? [0.1, 0.1, 0.1] : [1.15, 0.7, 0.55],
      'vidrio',
      {},
    );
  }),
];

const [PAQUETE_X, MESA_X] = [-11.8, 1.8];
/** Las tres puertas del controlador, de la primera que prueba a la última. */
const PUERTAS = { cubin: -4.6, jit: 0, nada: 4.4 } as const;
const SUELO = 0.3;

function paquete(estado: Estado): readonly Solido[] {
  const { prueba, ptx, enciende } = estado;
  const probando = enciende === 'controlador/cubin-que-vale';
  const pared = (id: string, en: V3, mide: V3): Solido =>
    caja(`paquete/${id}`, 'fatbinario', en, mide, 'carton', { tono: -0.2 });
  const hoja: Readonly<Record<Estado['ptx'], V3>> = {
    paquete: [PAQUETE_X - 0.2, SUELO, 4.4],
    fuera: [PAQUETE_X + 1, 2.1, 4.4],
    traductor: [-5.3, 0.9, PUERTAS.jit],
  };
  return [
    pared('suelo', [PAQUETE_X, 0, 0.1], [7.4, SUELO, 13.4]),
    pared('fondo', [PAQUETE_X, SUELO, -6.45], [7.4, 0.9, 0.3]),
    pared('izquierda', [PAQUETE_X - 3.55, SUELO, 0.1], [0.3, 0.9, 13.4]),
    pared('derecha', [PAQUETE_X + 3.55, SUELO, 0.1], [0.3, 0.5, 13.4]),
    ...cartela('paquete/nombre', 'fatbinario', [PAQUETE_X, 0, 8.1], {
      renglones: ['fatbinario'],
      cuerpo: 1.1,
    }),
    ...cubin('sm-86', 'fatbinario/sm-86', [PAQUETE_X - 0.4, SUELO, -4.4], 'sm_86', 2, {
      luz: probando ? 0.6 : 0,
    }),
    ...cubin(
      'sm-89',
      'fatbinario/sm-89',
      prueba ? [-2.9, SUELO, PUERTAS.cubin] : [PAQUETE_X - 0.4, SUELO, 0],
      'sm_89',
      2,
      { luz: probando ? 0.6 : 0 },
    ),
    caja('hoja', 'fatbinario/ptx', hoja[ptx], [4.6, 0.15, 3.1], 'papel', {
      impresos: [letra('PTX', 1.15, [0, -0.65]), letra('compute_80', 0.72, [0, 0.75])],
      luz: luzDe(estado, 'fatbinario/ptx', 0.7),
      turno: 0.3,
    }),
  ];
}

function controlador(estado: Estado): readonly Solido[] {
  const { tarjeta, ptx } = estado;
  const [vale, jit, nada] = ['controlador/cubin-que-vale', 'controlador/jit', 'controlador/nada'];
  const puerta = (pieza: string, x: number, z: number, dice: string): readonly Solido[] =>
    cartela(
      `${pieza}/nombre`,
      pieza,
      [x, SUELO, z],
      { renglones: [dice], cuerpo: 1.1 },
      { luz: luzDe(estado, pieza) },
    );
  return [
    caja('mesa', 'controlador', [MESA_X, 0, 0.1], [15.2, SUELO, 13.4], 'oxido'),
    ...cartela('controlador/nombre', 'controlador', [MESA_X, 0, 8.1], {
      renglones: ['controlador'],
      cuerpo: 1.2,
    }),
    // Primero se mira si alguno entra. La medida es la de la tarjeta que hay.
    ...ranuras('medida', vale, [0.8, SUELO, PUERTAS.cubin], PATILLAS[tarjeta], luzDe(estado, vale, 0.6)),
    ...puerta(vale, 5.6, PUERTAS.cubin, '1.º cubin'),
    // El traductor: por un lado entra la hoja y por el otro sale un bloque a la medida.
    caja('traductor', jit, [-2.6, SUELO, PUERTAS.jit], [1.7, 1.9, 3.7], 'aluminio', {
      luz: luzDe(estado, jit, 0.6),
    }),
    caja('traductor/boca', jit, [-2.6, SUELO + 0.5, PUERTAS.jit], [1.9, 0.4, 3.3], 'vidrio'),
    ...puerta(jit, 6.25, PUERTAS.jit, '2.º JIT'),
    // Y si no hay de dónde sacarlo, una bandeja vacía y el número del error, que son dos.
    caja('bandeja', nada, [-3.4, SUELO, PUERTAS.nada], [3.6, 0.12, 2.7], 'carton', { tono: 0.2 }),
    ...(['209', '222'] as const).map((cual, i) =>
      caja(`error/${cual}`, nada, [0.1, SUELO, PUERTAS.nada - 0.85 + 1.7 * i], [2.7, 0.2, 1.5], 'papel', {
        impresos: [letra(cual, 1)],
      }),
    ),
    ...puerta(nada, 5.6, PUERTAS.nada, '3.º error'),
    ...flecha(
      'hoja-al-traductor',
      'fatbinario/ptx',
      [PAQUETE_X + 2.6, 1.6, 4],
      [-3.8, 1.6, PUERTAS.jit + 0.6],
      { arco: 1.2, tendida: ptx === 'fuera' },
    ),
  ];
}

function tarjeta(estado: Estado): readonly Solido[] {
  const { tarjeta: cual, elegido, guardado } = estado;
  const [X, Z] = [16.2, -1.6];
  const patillas = PATILLAS[cual];
  const dice = cual === '8.9' ? 'sm_89' : 'sm_120';
  const cajon = (id: string, en: V3, mide: V3): Solido =>
    caja(`cajon/${id}`, 'cache', en, mide, 'carton', { tono: -0.2 });
  return [
    caja('placa', 'gpu', [X, 0, Z], [11.4, 0.4, 8.6], 'plastico', { luz: luzDe(estado, 'gpu', 0.3) }),
    ...ranuras('zocalo', 'gpu', [X - 0.5, 0.4, Z], patillas, luzDe(estado, 'gpu', 0.6)),
    caja('chip', 'gpu', [X + 2.9, 0.4, Z], [4.2, 0.6, 4.2], 'silicio', {
      impresos: [letra(cual, 1.6, [0, 0], { tinta: 'claro' })],
      luz: luzDe(estado, 'gpu', 0.6),
    }),
    ...cartela(
      'placa/nombre',
      'gpu',
      [X, 0, 4.2],
      { renglones: ['tarjeta'], cuerpo: 1.2 },
      { luz: luzDe(estado, 'gpu') },
    ),
    // El elegido: recién salido del traductor, o ya enchufado en la tarjeta.
    ...(elegido === 'nadie'
      ? []
      : elegido === 'traductor'
        ? cubin('elegido', 'controlador/jit', [0.4, SUELO, PUERTAS.jit], dice, patillas, { luz: 0.7 })
        : cubin('elegido', 'gpu', [X - 3.25, 0.4, Z], dice, patillas)),
    // Lo traducido se guarda, y la próxima vez ya está hecho.
    caja('cajon', 'cache', [X, 0, 8.3], [6.6, 0.3, 3.8], 'carton', { luz: luzDe(estado, 'cache', 0.4) }),
    cajon('fondo', [X, 0.3, 6.55], [6.6, 0.8, 0.3]),
    cajon('izquierda', [X - 3.15, 0.3, 8.3], [0.3, 0.8, 3.8]),
    cajon('derecha', [X + 3.15, 0.3, 8.3], [0.3, 0.8, 3.8]),
    ...(guardado
      ? cubin('guardado', 'cache', [X - 0.45, 0.3, 8.45], dice, patillas, {
          luz: luzDe(estado, 'cache', 0.6),
        })
      : []),
    ...cartela(
      'cajon/nombre',
      'cache',
      [X, 0, 11.4],
      { renglones: ['caché'], cuerpo: 1.2 },
      { luz: luzDe(estado, 'cache') },
    ),
  ];
}

export const montaje = (estado: Estado): Montaje =>
  conCamara([...paquete(estado), ...controlador(estado), ...tarjeta(estado)], { grados: -8, altura: 47 });

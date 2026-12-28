/**
 * Al fondo, la memoria, con una columna por banco. Delante, los treinta y dos carriles, cada uno con un hilo hasta la
 * palabra que pide. Lo que sale de un banco se va amontonando en su puerta, y lo alto que llega el montón son las
 * pasadas. En medio, las dieciséis unidades por las que todo tiene que pasar. Los números que cambian están en dos letreros.
 */
import type { EstadoDelPaso } from '#dominio/montaje/contrato.ts';
import { caja, cartela, conCamara, flecha, pasosDe } from '#dominio/montaje/formas.ts';
import type { Montaje, Solido, V3 } from '#dominio/montaje/montaje.ts';

/** La palabra que pide cada carril en cada recorrido. */
const PIDEN = {
  fila: (carril: number) => carril,
  dos: (carril: number) => 2 * carril,
  columna: (carril: number) => 32 * carril,
  relleno: (carril: number) => 33 * carril,
  misma: () => 5,
} as const;

/** Hasta dónde se ha contado: ni se ha pedido, ya se ha pedido, las puertas amontonadas, o pasando por las unidades. */
type Momento = 'antes' | 'pedidas' | 'fuera' | 'pasando';
export interface Estado {
  readonly piden: keyof typeof PIDEN;
  readonly momento: Momento;
  readonly enciende: 'carril' | 'banco' | 'pasada' | 'unidades' | 'relleno' | null;
}

export const REPOSO: Estado = { piden: 'fila', momento: 'fuera', enciende: null };

const contar = (
  piden: Estado['piden'],
  pasos: readonly Exclude<Estado['enciende'], null>[],
): readonly Estado[] =>
  pasos.map((enciende) => ({
    piden,
    enciende,
    momento: (
      { relleno: 'antes', carril: 'pedidas', banco: 'pedidas', pasada: 'fuera', unidades: 'pasando' } as const
    )[enciende],
  }));

export const estadoDelPaso = pasosDe<Estado>({
  'una-fila': contar('fila', ['carril', 'banco', 'pasada', 'unidades']),
  'de-dos-en-dos': contar('dos', ['carril', 'banco', 'pasada', 'unidades']),
  'una-columna': contar('columna', ['carril', 'banco', 'pasada']),
  'con-relleno': contar('relleno', ['relleno', 'carril', 'banco', 'pasada']),
  'todos-la-misma': contar('misma', ['carril', 'banco', 'pasada']),
}) satisfies EstadoDelPaso<Estado>;

const [BANCOS, FILAS, UNIDADES] = [32, 33, 16];
/** Lo que hay de un banco al siguiente, y de una fila de la memoria a la de detrás. */
const [ANCHO, FONDO] = [0.8, 0.21];
const TABLA = 0.3;
/** Dónde queda cada cosa, de atrás adelante. La fila 0 de la memoria es la de z = 0. */
const [PUERTAS, SALIDA, PASO, CARRILES, LETREROS] = [0.8, 2, 3.7, 6, 8.6];
const PIEZA = 0.25;

const xDe = (banco: number): number => (banco - (BANCOS - 1) / 2) * ANCHO;
const xDeUnidad = (cual: number): number => (cual - (UNIDADES - 1) / 2) * 2 * ANCHO;
/** El sitio de una palabra en la tabla. */
const celdaDe = (palabra: number, y = TABLA): V3 => [
  xDe(palabra % BANCOS),
  y,
  -Math.floor(palabra / BANCOS) * FONDO,
];

interface Pedido {
  readonly carril: number;
  readonly palabra: number;
  readonly banco: number;
  /** Cuántas palabras distintas le han pedido antes a su banco: la pasada en la que sale. */
  readonly pasada: number;
}

/** Lo que piden los carriles, sin repetir palabras: la que quieren varios sale una vez. */
function pedidosDe({ piden }: Estado): readonly Pedido[] {
  const suyas = Array.from({ length: BANCOS }, (_, carril) => PIDEN[piden](carril));
  return suyas.flatMap((palabra, carril) => {
    if (suyas.indexOf(palabra) !== carril) return [];
    const banco = palabra % BANCOS;
    const pasada = suyas.slice(0, carril).filter((otra) => otra % BANCOS === banco).length;
    return [{ carril, palabra, banco, pasada }];
  });
}

const luzDe = ({ enciende }: Estado, pieza: Estado['enciende'], cuanta = 0.7): number =>
  enciende !== null && enciende === pieza ? cuanta : 0;

function memoria(estado: Estado): readonly Solido[] {
  const pedidos = pedidosDe(estado);
  const llamados = new Set(pedidos.map(({ banco }) => banco));
  const dentro = estado.piden === 'relleno';
  return [
    caja(
      'tabla',
      'compartida',
      [0, 0, (-(FILAS - 1) * FONDO) / 2],
      [BANCOS * ANCHO + 0.3, TABLA - 0.1, FILAS * FONDO + 0.3],
      'resina',
    ),
    {
      ...caja(
        'tabla/palabras',
        'compartida',
        [xDe(0), TABLA - 0.1, (1 - FILAS) * FONDO],
        [0.7, 0.1, 0.17],
        'ceramica',
      ),
      copias: { cuantas: [BANCOS, 1, FILAS], paso: [ANCHO, 1, FONDO] },
    },
    // La puerta de cada banco, con su número.
    ...Array.from({ length: BANCOS }, (_, banco) =>
      caja(`puerta/${String(banco)}`, 'banco', [xDe(banco), 0, PUERTAS], [0.7, 0.4, 0.7], 'aluminio', {
        luz: llamados.has(banco) ? luzDe(estado, 'banco') : 0,
      }),
    ),
    ...[0, BANCOS - 1].flatMap((banco) =>
      cartela(`numero/${String(banco)}`, 'banco', [xDe(banco) + (banco === 0 ? -1.7 : 2), 0, PUERTAS], {
        renglones: [String(banco)],
        cuerpo: 1.3,
      }),
    ),
    // La palabra de más de cada fila. Aparcadas a un lado, en su bandeja, o ya metidas en la tabla, donde caen en diagonal.
    caja(
      'relleno/bandeja',
      'relleno',
      [xDe(BANCOS) + 0.6, 0, (-(BANCOS - 1) * FONDO) / 2],
      [0.95, 0.08, BANCOS * FONDO + 0.15],
      'resina',
    ),
    ...Array.from({ length: BANCOS }, (_, fila) => {
      const [x, y, z] = dentro ? celdaDe(33 * fila + 32) : [xDe(BANCOS) + 0.6, 0.08, -fila * FONDO];
      return caja(`relleno/${String(fila)}`, 'relleno', [x, y, z], [0.7, 0.12, 0.17], 'oxido', {
        luz: luzDe(estado, 'relleno', 0.9),
        turno: 0.2,
      });
    }),
    // Las que se han pedido.
    ...pedidos.map(({ carril, palabra }) =>
      caja(`pedida/${String(carril)}`, 'palabra', celdaDe(palabra), [0.7, 0.05, 0.17], 'oro', {
        luz: luzDe(estado, 'banco', 0.4),
      }),
    ),
  ];
}

/** Los datos que van saliendo: en su celda, en la puerta de su banco o pasando de dieciséis en dieciséis. */
function datos(estado: Estado): readonly Solido[] {
  const { momento } = estado;
  if (momento === 'antes') return [];
  return pedidosDe(estado).map(({ carril, palabra, banco, pasada }) => {
    const id = `dato/${String(carril)}`;
    if (momento === 'pedidas')
      return caja(id, 'palabra', celdaDe(palabra, TABLA + 0.05), [0.6, 0.14, 0.16], 'papel', { luz: 0.9 });
    const primeras = carril < UNIDADES;
    const [pieza, en]: readonly [string, V3] =
      momento === 'fuera'
        ? ['pasada', [xDe(banco), 0.1 + pasada * PIEZA, SALIDA]]
        : ['unidades', [xDeUnidad(carril % UNIDADES), 0.1, primeras ? PASO + 0.95 : PASO - 0.95]];
    return caja(id, pieza, en, [0.62, PIEZA - 0.03, 0.62], 'papel', {
      luz: estado.enciende === null ? 0.5 : 1,
      turno: 0.2 + 0.4 * (carril / BANCOS),
    });
  });
}

const pasadasDe = (estado: Estado): number => Math.max(...pedidosDe(estado).map(({ pasada }) => pasada)) + 1;

function carriles(estado: Estado): readonly Solido[] {
  const { piden, momento } = estado;
  const pide = momento !== 'antes';
  // Hasta que no salen no se sabe cuántas veces ha habido que ir.
  const contadas = momento === 'fuera' || momento === 'pasando';
  const palabra = PIDEN[piden];
  return [
    {
      ...caja('carril', 'carril', [xDe(0), 0, CARRILES], [0.7, 0.3, 1.1], 'papel', {
        luz: luzDe(estado, 'carril', 0.45),
      }),
      copias: { cuantas: [BANCOS, 1, 1], paso: [ANCHO, 1, 1] },
    },
    ...Array.from({ length: BANCOS }, (_, carril) =>
      flecha(
        `pide/${String(carril)}`,
        'carril',
        [xDe(carril), 0.35, CARRILES - 0.4],
        celdaDe(palabra(carril), TABLA + 0.12),
        { arco: 1.1, radio: 0.045, tendida: pide },
        { luz: luzDe(estado, 'carril', 1) },
      ),
    ).flat(),
    ...cartela(
      'dice/piden',
      'palabra',
      [-6.3, 0, LETREROS],
      {
        renglones: [
          pide
            ? `${[0, 1, 2].map((n) => String(palabra(n))).join(', ')} … ${String(palabra(BANCOS - 1))}`
            : '…',
        ],
        cuerpo: 1.2,
        ancho: 12.8,
      },
      { luz: luzDe(estado, 'carril') },
    ),
    ...cartela(
      'dice/pasadas',
      'pasada',
      [6.5, 0, LETREROS],
      {
        renglones: [
          contadas ? `${String(pasadasDe(estado))} ${pasadasDe(estado) === 1 ? 'pasada' : 'pasadas'}` : '…',
        ],
        cuerpo: 1.2,
        ancho: 12.4,
      },
      { luz: luzDe(estado, 'pasada') },
    ),
  ];
}

function salida(estado: Estado): readonly Solido[] {
  return [
    caja('salida', 'pasada', [0, 0, SALIDA], [BANCOS * ANCHO + 0.3, 0.1, 0.85], 'carton', {
      luz: luzDe(estado, 'pasada', 0.2),
    }),
    // Dieciséis, cada una delante de dos bancos.
    {
      ...caja('unidad', 'unidades', [xDeUnidad(0), 0, PASO], [1.35, 0.5, 0.8], 'laca', {
        luz: luzDe(estado, 'unidades', 0.4),
      }),
      copias: { cuantas: [UNIDADES, 1, 1], paso: [2 * ANCHO, 1, 1] },
    },
  ];
}

export const montaje = (estado: Estado): Montaje =>
  conCamara([...memoria(estado), ...salida(estado), ...carriles(estado), ...datos(estado)], {
    grados: -6,
    altura: 45,
  });

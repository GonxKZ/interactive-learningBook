/**
 * Nueve objetos en una estantería, cada uno con su año. Los tres primeros van seguidos. A partir del EDVAC el camino se
 * parte en dos: en el estante de arriba, lo que hay que escribir para pedir una suma, y en el de abajo, quién la hace.
 *
 * Los objetos no están a la misma escala. Los agujeros de la tarjeta son los de sus letras.
 */
import type { EstadoDelPaso } from '#dominio/montaje/contrato.ts';
import { suPaso, suRecorrido } from '#dominio/montaje/contrato.ts';
import { caja, conCamara, enFila, flecha, letra } from '#dominio/montaje/formas.ts';
import type { Mas } from '#dominio/montaje/formas.ts';
import type { Hoja, Material, Montaje, Solido, V3 } from '#dominio/montaje/montaje.ts';

const RECORRIDOS = {
  'lo-que-se-escribe': ['persona', 'edvac', 'fortran', 'c', 'cuda'],
  'quien-suma': ['persona', 'reles', 'tomasulo', 'cuda', 'tensor'],
} as const;
type Recorrido = keyof typeof RECORRIDOS;
const PIEZAS = ['persona', 'reles', 'edvac', 'fortran', 'c', 'llvm', 'tomasulo', 'cuda', 'tensor'] as const;
type Pieza = (typeof PIEZAS)[number];

export interface Estado {
  readonly recorrido: Recorrido | null;
  /** Por dónde ha pasado ya el recorrido. La última es la que toca. */
  readonly vistas: readonly Pieza[];
}
export const REPOSO: Estado = { recorrido: null, vistas: [] };
export const estadoDelPaso = ((nombre, paso) => {
  const recorrido = suRecorrido(RECORRIDOS, nombre);
  const suyas: readonly Pieza[] = RECORRIDOS[recorrido];
  suPaso(suyas, paso);
  return { recorrido, vistas: suyas.slice(0, paso + 1) };
}) satisfies EstadoDelPaso<Estado>;

/* ---- La estantería ---- */

const PASO = 10.6;
const ARRIBA = 8.4;
interface Sitio {
  readonly ano: string;
  readonly columna: number;
  readonly estante: 'comun' | 'arriba' | 'abajo';
}
const SITIOS: Readonly<Record<Pieza, Sitio>> = {
  persona: { ano: '1936', columna: 0, estante: 'comun' },
  reles: { ano: '1938', columna: 1, estante: 'comun' },
  edvac: { ano: '1945', columna: 2, estante: 'comun' },
  fortran: { ano: '1957', columna: 3, estante: 'arriba' },
  c: { ano: '1972', columna: 4, estante: 'arriba' },
  llvm: { ano: '2004', columna: 5, estante: 'arriba' },
  tomasulo: { ano: '1967', columna: 3, estante: 'abajo' },
  cuda: { ano: '2007', columna: 4, estante: 'abajo' },
  tensor: { ano: '2017', columna: 5, estante: 'abajo' },
};
const GRUESO = 0.8;
const ESTANTES = {
  comun: { y: 4.4, z: -1.5, fondo: 9 },
  arriba: { y: ARRIBA, z: -5, fondo: 7 },
  abajo: { y: GRUESO, z: 4, fondo: 8.5 },
} as const;

/** El centro del sitio de cada una, sobre su estante. */
const sitio = (pieza: Pieza): V3 => {
  const { columna, estante } = SITIOS[pieza];
  return [(columna - 2.5) * PASO, ESTANTES[estante].y, ESTANTES[estante].z];
};
const desde =
  ([x, y, z]: V3) =>
  (dx: number, dy: number, dz: number): V3 => [x + dx, y + dy, z + dz];

const estanteria = (['comun', 'arriba', 'abajo'] as const).flatMap((cual): readonly Solido[] => {
  const { y, z, fondo } = ESTANTES[cual];
  const x = (cual === 'comun' ? -1.5 : 1.5) * PASO;
  const ancho = 3 * PASO - 0.4;
  return [
    caja(`estante-${cual}`, null, [x, y - GRUESO, z], [ancho, GRUESO, fondo], 'carton', { canto: 0.15 }),
    caja(`pie-${cual}`, null, [x, 0, z - 0.6], [ancho - 1.2, y - GRUESO, fondo - 1.6], 'carton', {
      tono: -0.35,
      canto: 0.15,
    }),
  ];
});

/** El año, en el canto del estante, inclinado hacia quien lee. */
const anos = ({ vistas }: Estado): readonly Solido[] =>
  PIEZAS.map((pieza) => {
    const { estante, ano } = SITIOS[pieza];
    const [x, y, z] = sitio(pieza);
    return caja(
      `ano-${pieza}`,
      pieza,
      [x, y - GRUESO / 2, z + ESTANTES[estante].fondo / 2],
      [5, 0.3, 2],
      'papel',
      {
        giro: [58, 0, 0],
        impresos: [letra(ano, 1.7, [0, 0], { letra: 'interfaz' })],
        luz: vistas.at(-1) === pieza ? 1 : vistas.includes(pieza) ? 0.35 : 0,
      },
    );
  });

const CAMINO: readonly (readonly [Pieza, Pieza])[] = [
  ['persona', 'reles'],
  ['reles', 'edvac'],
  ['edvac', 'fortran'],
  ['fortran', 'c'],
  ['c', 'llvm'],
  ['edvac', 'tomasulo'],
  ['tomasulo', 'cuda'],
  ['cuda', 'tensor'],
];
/** De un año al siguiente, por el borde del estante. */
const camino: readonly Solido[] = CAMINO.flatMap(([de, a]) => {
  const borde = (pieza: Pieza, dx: number): V3 => {
    const [x, y, z] = sitio(pieza);
    return [x + dx, y + 0.25, z + ESTANTES[SITIOS[pieza].estante].fondo / 2 - 0.7];
  };
  return flecha(`de-${de}-a-${a}`, a, borde(de, 3), borde(a, -3), { arco: 0.3, radio: 0.12 }, { luz: 0 });
});

/* ---- Los objetos ---- */

interface DeLaPieza {
  readonly en: (dx: number, dy: number, dz: number) => V3;
  /** Si es la que toca. */
  readonly toca: boolean;
  readonly recorrido: Recorrido | null;
}

/** Una ficha en un plano inclinado, apoyada en su canto de delante. */
const atril = (
  id: string,
  pieza: Pieza,
  en: V3,
  [ancho, alto]: readonly [number, number],
  material: Material,
  mas: Mas = {},
  grados = 62,
): Solido => {
  const g = (grados * Math.PI) / 180;
  const [x, y, z] = en;
  return caja(
    id,
    pieza,
    [x, y + (alto / 2) * Math.sin(g), z - (alto / 2) * Math.cos(g)],
    [ancho, 0.25, alto],
    material,
    { giro: [grados, 0, 0], ...mas },
  );
};

/** La hoja cuadriculada, con la suma de una libreta de escuela, y el lápiz. */
function persona({ en, toca }: DeLaPieza): readonly Solido[] {
  const cifras = [
    ['', '2', '7'],
    ['+', '1', '5'],
    ['', '4', '2'],
  ];
  const lineas = [-2.18, -0.73, 0.73, 2.18];
  const papel = atril('hoja-cuadriculada', 'persona', en(-0.9, 0, 1.6), [6, 6.4], 'papel', {
    impresos: cifras.flatMap((fila, f) =>
      fila.flatMap((texto, c) =>
        texto === ''
          ? []
          : [letra(texto, 1.5, [(c - 1) * 1.45, (f - 1) * 1.75], f === 2 ? { tinta: 'acento' } : {})],
      ),
    ),
    luz: toca ? 0.35 : 0,
  });
  const g = (62 * Math.PI) / 180;
  const enElPapel = (dx: number, abajo: number, fuera: number): V3 =>
    en(
      -0.9 + dx,
      (3.2 - abajo) * Math.sin(g) + fuera * Math.cos(g),
      1.6 - (3.2 - abajo) * Math.cos(g) + fuera * Math.sin(g),
    );
  return [
    papel,
    ...lineas.map((dx, i): Solido => ({
      id: `raya-de-pie-${String(i)}`,
      pieza: 'persona',
      forma: 'hilo',
      en: enElPapel(dx, 3, 0.27),
      hasta: enElPapel(dx, -3, 0.27),
      radio: 0.025,
      material: 'tungsteno',
    })),
    ...[-2.6, -0.87, 0.87, 2.6].map((abajo, i): Solido => ({
      id: `raya-tumbada-${String(i)}`,
      pieza: 'persona',
      forma: 'hilo',
      en: enElPapel(-2.9, abajo, 0.27),
      hasta: enElPapel(2.9, abajo, 0.27),
      radio: 0.025,
      material: 'tungsteno',
    })),
    // El lápiz, con la punta en la última cifra.
    {
      id: 'lapiz',
      pieza: 'persona',
      forma: 'hilo',
      en: toca ? enElPapel(2, 1.9, 0.5) : en(3.5, 0.35, 0.6),
      hasta: toca ? enElPapel(4.4, -2.2, 3) : en(4.1, 0.35, -5),
      radio: 0.3,
      material: 'oro',
    },
  ];
}

/** Dos relés, que son los que gasta una columna del sumador de Shannon. */
function reles({ en, toca }: DeLaPieza): readonly Solido[] {
  return [-2.3, 2.3].flatMap((dx, i): readonly Solido[] => {
    const cual = String(i);
    const baja = toca ? 0 : 0.55;
    return [
      caja(`rele-base-${cual}`, 'reles', en(dx, 0, 0), [4, 0.5, 5.6], 'plastico'),
      ...enFila(6, 0.46, en(dx + 0.5, 0.5, 0)).map((_, vuelta): Solido => ({
        id: `rele-bobina-${cual}-${String(vuelta)}`,
        pieza: 'reles',
        forma: 'cilindro',
        en: en(dx + 0.5, 0.5 + vuelta * 0.42, 0.2),
        mide: [2.2, 0.36, 2.2],
        material: 'cobre',
        luz: toca ? 1 : 0,
      })),
      {
        id: `rele-nucleo-${cual}`,
        pieza: 'reles',
        forma: 'cilindro',
        en: en(dx + 0.5, 0.5, 0.2),
        mide: [1, 2.85, 1],
        material: 'aluminio',
      },
      caja(`rele-soporte-${cual}`, 'reles', en(dx - 1.6, 0.5, 0.2), [0.4, 3.1, 1.8], 'aluminio'),
      {
        id: `rele-lamina-${cual}`,
        pieza: 'reles',
        forma: 'hilo',
        en: en(dx - 1.6, 3.65, 0.2),
        hasta: en(dx + 1.8, 3.65 + baja, 0.2),
        radio: 0.22,
        material: 'estaño',
        luz: toca ? 0.6 : 0,
      },
      caja(`rele-contacto-${cual}`, 'reles', en(dx + 1.75, 0.5, 0.2), [0.35, 2.85, 0.9], 'oro', {
        luz: toca ? 1 : 0,
      }),
    ];
  });
}

/** Un armario con sus válvulas y, delante, el tubo por el que dan vueltas las órdenes y los números. */
function edvac({ en, toca }: DeLaPieza): readonly Solido[] {
  return [
    caja('armario', 'edvac', en(0, 0, -2.4), [8, 7.4, 2.4], 'aluminio', { tono: -0.25, canto: 0.15 }),
    {
      id: 'valvulas',
      pieza: 'edvac',
      forma: 'cilindro',
      en: en(-3, 2.9, -1.0),
      mide: [0.62, 1.1, 0.62],
      material: 'electrodo',
      copias: { cuantas: [7, 3, 1], paso: [1, 1.45, 1] },
      luz: toca ? 0.5 : 0,
    },
    ...[0, 1, 2].map((fila) =>
      caja(`balda-${String(fila)}`, 'edvac', en(0, 2.6 + fila * 1.45, -0.95), [7.4, 0.22, 0.9], 'aluminio'),
    ),
    caja('tanque', 'edvac', en(0, 0, 1.4), [8.4, 0.5, 1.8], 'plastico', { canto: 0.12 }),
    {
      id: 'orden',
      pieza: 'edvac',
      forma: 'caja',
      en: en(-15.5 * 0.25, 0.5, 1.4),
      mide: [0.2, 0.5, 1.1],
      material: 'cobre',
      copias: {
        cuantas: [32, 1, 1],
        paso: [0.25, 1, 1],
        luces: Uint8Array.from({ length: 32 }, (_, i) =>
          toca && [0, 5, 6, 9, 14, 20, 27, 28].includes(i) ? 255 : 0,
        ),
        edicion: toca ? 1 : 0,
      },
    },
  ];
}

/** Las filas de una tarjeta, de arriba abajo, y los agujeros de cada letra en una perforadora 026 para FORTRAN. */
const FILAS = ['12', '11', '0', '1', '2', '3', '4', '5', '6', '7', '8', '9'] as const;
const AGUJEROS: Readonly<Record<string, readonly (typeof FILAS)[number][]>> = {
  S: ['0', '2'],
  U: ['0', '4'],
  M: ['11', '4'],
  A: ['12', '1'],
  I: ['12', '9'],
  '=': ['3', '8'],
  '+': ['12'],
  '(': ['0', '4', '8'],
  ')': ['12', '4', '8'],
};
const LINEA_DE_FORTRAN = 'SUM = SUM + A(I)';

const TARJETA: Hoja = {
  contorno: [
    [-3.4, -2],
    [4.2, -2],
    [4.2, 2],
    [-4.2, 2],
    [-4.2, -1.2],
  ],
  huecos: Array.from(LINEA_DE_FORTRAN).flatMap((cual, columna) =>
    (AGUJEROS[cual] ?? []).map((fila) => {
      const x = -3.6 + columna * 0.46;
      const z = -1 + FILAS.indexOf(fila) * 0.24;
      return [
        [x - 0.09, z - 0.09],
        [x + 0.09, z - 0.09],
        [x + 0.09, z + 0.09],
        [x - 0.09, z + 0.09],
      ] as const;
    }),
  ),
  impresos: [letra(LINEA_DE_FORTRAN, 0.62, [0.1, -1.55])],
};

function fortran({ en, toca }: DeLaPieza): readonly Solido[] {
  return [
    ...[2, 1].map((i): Solido => ({
      id: `tarjeta-de-detras-${String(i)}`,
      pieza: 'fortran',
      forma: 'hoja',
      en: en(0.25 * i, toca ? 2.5 : 1.9, -0.55 * i),
      giro: [66, 0, 0],
      grosor: 0.1,
      hoja: { contorno: TARJETA.contorno },
      material: 'carton',
      tono: 0.4 - 0.2 * i,
    })),
    {
      id: 'tarjeta',
      pieza: 'fortran',
      forma: 'hoja',
      en: en(0, toca ? 2.5 : 1.9, 0.2),
      giro: [66, 0, 0],
      grosor: 0.1,
      hoja: TARJETA,
      material: 'papel',
      luz: toca ? 0.5 : 0,
    },
  ];
}

/** El papel del teletipo, que sale de su rodillo. */
function lineaDeC({ en, toca }: DeLaPieza): readonly Solido[] {
  return [
    {
      id: 'rodillo',
      pieza: 'c',
      forma: 'cilindro',
      en: en(-4.2, 0.9, -1.8),
      giro: [0, 0, -90],
      mide: [1.8, 8.4, 1.8],
      material: 'resina',
    },
    atril('papel-del-teletipo', 'c', en(0, 0.3, 1.3), [7.4, 5.4], 'papel', {
      impresos: [
        letra('s =+ x[i]', 1.28, [0, -1.15]),
        letra('s += x[i]', 1.28, [0, 1.15], toca ? { tinta: 'acento' } : {}),
      ],
      luz: toca ? 0.3 : 0,
    }),
  ];
}

/** El `add` de en medio, con los lenguajes que entraban y las máquinas para las que salía en 2004. */
function llvm({ en }: DeLaPieza): readonly Solido[] {
  const enchufes = [
    ['C', -2.2],
    ['C++', 2.2],
    ['x86', -2.2],
    ['SPARC', 2.2],
  ] as const;
  return [
    atril('intermedia', 'llvm', en(0, 2.75, 0.6), [8.8, 1.9], 'cobre', { impresos: [letra('add', 1.5)] }, 74),
    caja('apoyo', 'llvm', en(0, 0, -0.6), [7.4, 6.4, 0.5], 'aluminio', { tono: -0.2 }),
    ...enchufes.map(([texto, dx], i) =>
      atril(
        `enchufe-${String(i)}`,
        'llvm',
        en(dx, i < 2 ? 5 : 0.5, i < 2 ? 0 : 1.2),
        [4, 1.7],
        i < 2 ? 'papel' : 'silicio',
        { impresos: [letra(texto, 1.25)] },
        74,
      ),
    ),
  ];
}

/** Un sumador con tres estaciones. La de en medio ya tiene sus dos números, y entra antes que la primera. */
function tomasulo({ en, toca }: DeLaPieza): readonly Solido[] {
  return [
    caja('el-sumador', 'tomasulo', en(0, 0, 2.1), [7.6, 1.9, 1.7], 'cobre', {
      canto: 0.15,
      luz: toca ? 0.7 : 0,
    }),
    ...[0, 1, 2].flatMap((fila): readonly Solido[] => {
      const entra = fila === 1;
      const corre = toca && entra ? 1.1 : 0;
      const [y, z] = [1.4 + fila * 1.35, 0.2 - fila * 1.5 + corre];
      return [
        caja(
          `pata-${String(fila)}`,
          'tomasulo',
          en(0, 0, 0.2 - fila * 1.5),
          [7, 1.4 + fila * 1.35, 1.2],
          'plastico',
          {
            tono: 0.12 * fila,
          },
        ),
        ...[-1.8, 1.8].map((dx, lado) => {
          const esta = entra || lado === 0;
          return caja(
            `operando-${String(fila)}-${String(lado)}`,
            'tomasulo',
            en(dx, y, z),
            [3, esta ? 0.7 : 0.12, 1.05],
            esta ? 'papel' : 'aluminio',
            { luz: esta && toca ? (entra ? 1 : 0.25) : 0 },
          );
        }),
      ];
    }),
  ];
}

/** La tarjeta, con los 128 procesadores de la G80, y detrás los hilos que esperan turno. */
function cuda({ en, toca, recorrido }: DeLaPieza): readonly Solido[] {
  return [
    caja('placa', 'cuda', en(0, 0, 0), [9.4, 0.4, 6.8], 'laca'),
    caja('chip', 'cuda', en(0, 0.4, 0.7), [8, 0.6, 3], 'silicio'),
    {
      id: 'procesadores',
      pieza: 'cuda',
      forma: 'caja',
      en: en(-7.5 * 0.48, 1, 0.7 - 3.5 * 0.35),
      mide: [0.36, 0.22, 0.25],
      material: 'cobre',
      copias: { cuantas: [16, 1, 8], paso: [0.48, 1, 0.35] },
      luz: toca && recorrido === 'quien-suma' ? 1 : 0,
    },
    {
      id: 'hilos',
      pieza: 'cuda',
      forma: 'caja',
      en: en(-15.5 * 0.27, 0.4, -3.1),
      mide: [0.09, 3.6, 0.09],
      material: 'papel',
      copias: { cuantas: [32, 1, 5], paso: [0.27, 1, 0.5] },
      luz: toca ? 0.6 : 0,
    },
    atril(
      'kernel',
      'cuda',
      en(0, 0.35, 3.7),
      [8, 1.5],
      'papel',
      { impresos: [letra('s += x[i]', 1.1)], luz: toca && recorrido === 'lo-que-se-escribe' ? 1 : 0 },
      58,
    ),
  ];
}

/** Los 64 productos, en un cubo de cuatro por cuatro por cuatro, y las dos matrices de las que salen. */
function tensor({ en, toca }: DeLaPieza): readonly Solido[] {
  const LADO = 1.05;
  return [
    caja('tensor-base', 'tensor', en(0, 0, 0), [9.2, 0.5, 6.8], 'silicio'),
    {
      id: 'productos',
      pieza: 'tensor',
      forma: 'caja',
      en: en(-1.5 * LADO, 1.2, -1.5 * LADO + 0.2),
      mide: [0.8, 0.8, 0.8],
      material: 'cobre',
      copias: { cuantas: [4, 4, 4], paso: [LADO, LADO, LADO] },
      luz: toca ? 0.9 : 0,
    },
    caja('tensor-peana', 'tensor', en(0, 0.5, 0.2), [4.4, 0.5, 4.4], 'aluminio'),
    {
      id: 'matriz-a',
      pieza: 'tensor',
      forma: 'caja',
      en: en(-3.5, 1.2, -1.5 * LADO + 0.2),
      mide: [0.3, 0.8, 0.8],
      material: 'papel',
      copias: { cuantas: [1, 4, 4], paso: [1, LADO, LADO] },
      luz: toca ? 0.35 : 0,
    },
    {
      id: 'matriz-b',
      pieza: 'tensor',
      forma: 'caja',
      en: en(3.5, 1.2, -1.5 * LADO + 0.2),
      mide: [0.3, 0.8, 0.8],
      material: 'papel',
      copias: { cuantas: [1, 4, 4], paso: [1, LADO, LADO] },
      luz: toca ? 0.35 : 0,
    },
  ];
}

const DIBUJO: Readonly<Record<Pieza, (suya: DeLaPieza) => readonly Solido[]>> = {
  persona,
  reles,
  edvac,
  fortran,
  c: lineaDeC,
  llvm,
  tomasulo,
  cuda,
  tensor,
};

const solidosDe = (estado: Estado): readonly Solido[] => [
  ...estanteria,
  ...anos(estado),
  ...camino,
  ...PIEZAS.flatMap((pieza) =>
    DIBUJO[pieza]({
      en: desde(sitio(pieza)),
      toca: estado.vistas.at(-1) === pieza,
      recorrido: estado.recorrido,
    }).map((solido) => ({
      aparte: [0, SITIOS[pieza].estante === 'arriba' ? 3 : 1.5, 0] as const,
      ...solido,
    })),
  ),
];

const { pose } = conCamara(solidosDe(REPOSO), { grados: -12, altura: 26 });
export const montaje = (estado: Estado): Montaje => ({ metros: 1e-2, pose, solidos: solidosDe(estado) });

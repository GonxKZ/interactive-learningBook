/**
 * Dos placas iguales y un bus. En cada una, de fuera adentro, están quien toca el vector, su tabla de páginas y el sitio
 * de la página en la memoria. La página es una hoja, y solo hay una: donde no está ella, queda el hueco. Detrás está el
 * controlador, con un cable a cada tabla y otro por el que le llegan los fallos.
 */
import type { EstadoDelPaso } from '#dominio/montaje/contrato.ts';
import { caja, cartela, conCamara, enFila, flecha, letra, pasosDe } from '#dominio/montaje/formas.ts';
import type { Montaje, Solido, V3 } from '#dominio/montaje/montaje.ts';

type Lado = 'cpu' | 'gpu';
type Cable = 'mira-cpu' | 'mira-gpu' | 'falla-cpu' | 'falla-gpu' | 'pide' | 'corrige-cpu' | 'corrige-gpu';

export interface Estado {
  /** Dónde está la página. */
  readonly pagina: Lado | 'bus';
  /** Qué tabla la tiene apuntada. Mientras viaja, ninguna. */
  readonly apuntada: Lado | null;
  /** Qué hace el programa con ella. */
  readonly programa: string;
  /** Qué hace el warp. */
  readonly warp: 'fuera' | 'corre' | 'espera';
  /** Lo que se está usando en este paso. */
  readonly cables: readonly Cable[];
  /** Si van todas las del vector juntas, y no una sola. */
  readonly juntas: boolean;
}

export const REPOSO: Estado = {
  pagina: 'cpu',
  apuntada: 'cpu',
  programa: 'v[i] = i',
  warp: 'fuera',
  cables: [],
  juntas: false,
};

const EN_LA_CPU: Estado = { ...REPOSO, programa: 'kernel(v)' };
const EN_LA_GPU: Estado = { ...REPOSO, pagina: 'gpu', apuntada: 'gpu', programa: 'lee v[i]' };
const JUNTAS: Estado = { ...REPOSO, programa: 'prefetch(v)', juntas: true };

export const estadoDelPaso = pasosDe<Estado>({
  'primer-toque': [
    { ...REPOSO, cables: ['mira-cpu'] },
    { ...EN_LA_CPU, warp: 'corre' },
    { ...EN_LA_CPU, warp: 'espera', cables: ['mira-gpu'] },
    { ...EN_LA_CPU, warp: 'espera', cables: ['falla-gpu'] },
    { ...EN_LA_CPU, warp: 'espera', apuntada: null, cables: ['corrige-cpu'] },
    { ...EN_LA_CPU, warp: 'espera', apuntada: null, pagina: 'bus' },
    { ...EN_LA_CPU, warp: 'espera', apuntada: 'gpu', pagina: 'gpu', cables: ['corrige-gpu'] },
    { ...EN_LA_CPU, warp: 'corre', apuntada: 'gpu', pagina: 'gpu', cables: ['mira-gpu'] },
  ],
  vuelve: [
    EN_LA_GPU,
    { ...EN_LA_GPU, cables: ['mira-cpu'] },
    { ...EN_LA_GPU, apuntada: null, cables: ['falla-cpu', 'corrige-gpu'] },
    { ...EN_LA_GPU, apuntada: null, pagina: 'bus' },
    { ...EN_LA_GPU, apuntada: 'cpu', pagina: 'cpu', cables: ['corrige-cpu'] },
  ],
  'con-prefetch': [
    JUNTAS,
    { ...JUNTAS, apuntada: null, cables: ['pide', 'corrige-cpu'] },
    { ...JUNTAS, apuntada: null, pagina: 'bus' },
    { ...JUNTAS, apuntada: 'gpu', pagina: 'gpu', warp: 'corre', cables: ['mira-gpu'] },
  ],
}) satisfies EstadoDelPaso<Estado>;

/** De la CPU a la GPU se pasa cambiando de signo la x: las dos placas son la misma, vista en un espejo. */
const SIGNO: Readonly<Record<Lado, -1 | 1>> = { cpu: -1, gpu: 1 };
const DONDE = { toca: 15.2, tabla: 10.4, pagina: 5.9 } as const;
/** Por dónde pasa la fila en la que está todo, de atrás adelante. */
const FILA_Z = 1.6;
const PLACA = 0.35;
const HOJA: V3 = [2.9, 0.18, 2.9];
/** Las hojas que se dibujan de las 512 que hay en 2 MiB. */
const PILA = 9;

const placa = (lado: Lado): Solido =>
  caja(`placa-${lado}`, lado, [SIGNO[lado] * 11, -0.4, -0.2], [14, 0.4, 11], 'laca', {
    tono: lado === 'cpu' ? 0.1 : -0.35,
  });

/** El hueco de la página en la memoria: cuatro listones sobre un chip. */
function hueco(lado: Lado): readonly Solido[] {
  const x = SIGNO[lado] * DONDE.pagina;
  const pieza = `${lado}/pagina`;
  const liston = (id: string, en: V3, mide: V3): Solido =>
    caja(`liston-${lado}-${id}`, pieza, en, mide, 'aluminio');
  return [
    caja(`chip-${lado}`, pieza, [x, 0, FILA_Z], [4, PLACA, 4], 'plastico'),
    liston('fondo', [x, PLACA, FILA_Z - 1.75], [3.9, 0.3, 0.3]),
    liston('frente', [x, PLACA, FILA_Z + 1.75], [3.9, 0.3, 0.3]),
    liston('izquierda', [x - 1.8, PLACA, FILA_Z], [0.3, 0.3, 3.3]),
    liston('derecha', [x + 1.8, PLACA, FILA_Z], [0.3, 0.3, 3.3]),
    ...cartela(`memoria-${lado}`, pieza, [x + (lado === 'gpu' ? 0.7 : 0), 0, FILA_Z + 3.1], {
      renglones: [lado === 'cpu' ? 'RAM' : 'memoria'],
      cuerpo: 0.95,
      ancho: 4,
    }),
  ];
}

/** La hoja, o la pila. Es siempre la misma, esté donde esté. */
function pagina({ pagina: donde, juntas }: Estado): readonly Solido[] {
  const x = donde === 'bus' ? 0 : SIGNO[donde] * DONDE.pagina;
  const pieza = donde === 'bus' ? 'bus' : `${donde}/pagina`;
  const y = donde === 'bus' ? 0.5 : PLACA;
  const alto = juntas ? PILA * 0.2 : 0;
  return [
    ...(juntas
      ? [
          {
            ...caja('pila', pieza, [x, y, FILA_Z], HOJA, 'papel', {
              luz: 0.5,
              aparte: [0, 1.5, 0],
              turno: 0.2,
            }),
            copias: { cuantas: [1, PILA, 1], paso: [1, 0.2, 1] },
          } satisfies Solido,
        ]
      : []),
    caja('pagina', pieza, [x, y + alto, FILA_Z], HOJA, 'papel', {
      luz: 0.75,
      aparte: [0, 1.5, 0],
      turno: 0.2,
      impresos: juntas ? [letra('2 MiB', 0.8)] : [letra('v', 1.9)],
    }),
  ];
}

/** Una tabla de páginas: un libro de tres renglones. En el de en medio se apunta `v`, y de él sale el hilo a la hoja. */
function tabla(lado: Lado, { apuntada, cables }: Estado): readonly Solido[] {
  const signo = SIGNO[lado];
  const x = signo * DONDE.tabla;
  const pieza = `${lado}/tabla`;
  const esta = apuntada === lado;
  const mirada = cables.includes(`mira-${lado}`);
  const corregida = cables.includes(`corrige-${lado}`);
  return [
    caja(`libro-${lado}`, pieza, [x, 0, FILA_Z], [3.6, PLACA, 4.9], 'carton'),
    ...enFila(3, 1.5, [x, PLACA, FILA_Z], 'z').map((en, i) =>
      caja(
        `renglon-${lado}/${String(i)}`,
        pieza,
        en,
        [3.1, 0.16, 1.35],
        i === 1 && esta ? 'papel' : 'aluminio',
        {
          aparte: [0, 0.9, 0],
          turno: 0.3,
          ...(i === 1 && {
            luz: mirada || corregida ? 0.7 : 0,
            impresos: esta ? [letra('v', 1.4)] : [],
          }),
        },
      ),
    ),
    ...flecha(
      `apunta-${lado}`,
      pieza,
      [x - signo * 1.5, PLACA + 0.2, FILA_Z],
      [signo * (DONDE.pagina + 1.5), PLACA + 0.35, FILA_Z],
      { radio: 0.12, arco: 0.7, tendida: esta },
      { luz: esta && mirada ? 1 : 0 },
    ),
  ];
}

/** Quién toca el vector en la CPU: un hilo del programa, con la línea por la que va. */
const programa = ({ programa: linea, cables, warp }: Estado): readonly Solido[] => {
  const x = -DONDE.toca;
  const atiende = warp === 'fuera' && !cables.includes('corrige-cpu');
  return [
    caja('hilo-de-cpu', 'cpu/programa', [x, 0, FILA_Z], [3.8, 0.6, 3.5], 'ceramica'),
    caja('tapa-de-cpu', 'cpu/programa', [x, 0.6, FILA_Z], [2.9, 0.35, 2.7], 'aluminio', {
      luz: atiende ? 0.7 : 0,
      impresos: [letra('CPU', 1.15)],
    }),
    ...cartela(
      'linea',
      'cpu/programa',
      [x + 0.3, 0, FILA_Z + 2.9],
      { renglones: [linea], cuerpo: 0.95, ancho: 5.4 },
      { luz: atiende ? 0.5 : 0 },
    ),
  ];
};

/** Los 32 hilos de un warp. Corriendo están en alto y encendidos; esperando, hundidos y apagados. */
const warpDe = ({ warp }: Estado): readonly Solido[] => {
  const x = DONDE.toca;
  const alto = warp === 'corre' ? 0.95 : 0.35;
  return [
    caja('nucleo', 'gpu/warp', [x, 0, FILA_Z], [3.4, 0.45, 3.9], 'silicio'),
    {
      id: 'hilos-del-warp',
      pieza: 'gpu/warp',
      forma: 'cilindro',
      en: [x - 1.05, 0.45, FILA_Z - 1.54],
      mide: [0.5, alto, 0.34],
      material: 'cobre',
      luz: warp === 'corre' ? 1 : 0,
      copias: { cuantas: [4, 1, 8], paso: [0.7, 1, 0.44] },
    },
    ...cartela(
      'que-hace-el-warp',
      'gpu/warp',
      [x - 0.3, 0, FILA_Z + 2.9],
      {
        renglones: [warp === 'corre' ? 'lee v[i]' : warp === 'espera' ? 'parado' : 'un warp'],
        cuerpo: 0.95,
        ancho: 5.4,
      },
      { luz: warp === 'corre' ? 0.5 : 0 },
    ),
  ];
};

function controlador({ cables }: Estado): readonly Solido[] {
  const EN: V3 = [-9.1, 0, -3.9];
  const cable = (id: Cable, de: V3, a: V3, arco: number, pieza = 'controlador'): readonly Solido[] =>
    flecha(id, pieza, de, a, { radio: 0.11, arco }, { luz: cables.includes(id) ? 1 : 0 });
  const [arriba, delante] = [1, EN[2] + 1];
  const atiende = cables.some((uno) => uno !== 'mira-cpu' && uno !== 'mira-gpu');
  return [
    caja('controlador', 'controlador', EN, [9.6, 1, 2.4], 'resina', {
      luz: atiende ? 0.8 : 0,
      impresos: [letra('controlador', 1.3, [0, 0], { tinta: 'claro' })],
    }),
    // Lo que pide el programa y lo que falla en cada lado.
    ...cable('pide', [-DONDE.toca - 0.8, 0.9, FILA_Z - 1.2], [EN[0] - 4.8, 0.7, EN[2]], 0.9, 'cpu/programa'),
    ...cable(
      'falla-cpu',
      [-DONDE.tabla - 1, 0.5, FILA_Z - 1.6],
      [EN[0] - 2.4, arriba, delante],
      0.8,
      'cpu/tabla',
    ),
    ...cable('falla-gpu', [DONDE.toca, 0.6, FILA_Z - 1.9], [EN[0] + 4.7, 0.8, EN[2]], 2.2),
    // Y lo que corrige él.
    ...cable('corrige-cpu', [EN[0], arriba, delante], [-DONDE.tabla + 1, 0.5, FILA_Z - 1.6], 0.8),
    ...cable('corrige-gpu', [EN[0] + 4.2, arriba, delante], [DONDE.tabla, 0.5, FILA_Z - 1.6], 1.5),
    // Quien toca el vector mira en su tabla.
    ...cable(
      'mira-cpu',
      [-DONDE.toca + 1.3, 0.8, FILA_Z],
      [-DONDE.tabla - 1.6, 0.5, FILA_Z],
      0.6,
      'cpu/programa',
    ),
    ...cable('mira-gpu', [DONDE.toca - 1.6, 0.6, FILA_Z], [DONDE.tabla + 1.6, 0.5, FILA_Z], 0.6, 'gpu/warp'),
  ];
}

const bus = ({ pagina: donde }: Estado): readonly Solido[] => [
  caja('ranura', 'bus', [0, -0.3, FILA_Z], [7.8, 0.3, 4.4], 'plastico'),
  ...enFila(8, 0.5, [0, 0, FILA_Z], 'z').map((en, i) =>
    caja(`carril/${String(i)}`, 'bus', en, [7.6, 0.22, 0.3], 'cobre', {
      luz: donde === 'bus' ? 0.7 : 0,
      aparte: [0, 1.2, 0],
      turno: 0.5,
    }),
  ),
  ...([-3.6, 3.6] as const).map((x, i) =>
    caja(`contactos/${String(i)}`, 'bus', [x, 0, FILA_Z], [0.4, 0.4, 4.2], 'oro'),
  ),
];

export const montaje = (estado: Estado): Montaje =>
  conCamara(
    [
      placa('cpu'),
      placa('gpu'),
      ...hueco('cpu'),
      ...hueco('gpu'),
      ...tabla('cpu', estado),
      ...tabla('gpu', estado),
      ...programa(estado),
      ...warpDe(estado),
      ...controlador(estado),
      ...bus(estado),
      ...pagina(estado),
    ],
    { grados: -12, altura: 42 },
  );

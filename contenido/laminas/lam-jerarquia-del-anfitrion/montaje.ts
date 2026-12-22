/**
 * El procesador es una bandeja de cartón, y cada caché, un taco de hojas. Las cachés tienen tantas hojas como vías, y
 * el volumen de las tres guarda la proporción de su capacidad: la L2 es treinta y dos veces la L1 de datos, y la L3,
 * dieciséis veces la L2. La memoria, que es dos mil veces la L3, no cabría en la mesa.
 *
 * Un núcleo está abierto y enseña lo que lleva dentro. Los otros siete son carpetas cerradas, de pie. AMD no publica
 * la forma ni el sitio de estas piezas, así que lo demás está puesto para que se vea el camino. Una unidad es un
 * centímetro.
 *
 * El encargo es una ficha que va de puerta en puerta. Lo que vuelve es la línea.
 */
import { suPaso, suRecorrido } from '#dominio/montaje/contrato.ts';
import type { EstadoDelPaso } from '#dominio/montaje/contrato.ts';
import type { Material, Montaje, Solido, V3 } from '#dominio/montaje/montaje.ts';

/** Por dónde va el encargo. */
export type Puerta =
  | 'registros'
  | 'tlb-l1'
  | 'l1-de-datos'
  | 'prebuscadores-l1'
  | 'fallos-en-camino'
  | 'l2'
  | 'l3'
  | 'etiquetas-sombra'
  | 'controlador'
  | 'memoria';

/** Hasta dónde ha llegado lo que se ha pedido. */
export type Alcance = 'memoria' | 'sale' | 'l2' | 'l1';

export interface Estado {
  readonly encargo: Puerta | null;
  /** Cuántas líneas se han pedido. Una si la pide el programa, y varias si las adivinan los prebuscadores. */
  readonly lineas: 1 | 3;
  readonly traducida: boolean;
  readonly apuntadas: boolean;
  readonly alcance: Alcance;
  /** Si los ocho bytes que quería el programa están ya en su registro. */
  readonly enElRegistro: boolean;
  /** Los nodos que la lista ha leído antes y siguen en la L1. */
  readonly leidas: 0 | 3;
}

export const REPOSO: Estado = {
  encargo: null,
  lineas: 1,
  traducida: false,
  apuntadas: false,
  alcance: 'memoria',
  enElRegistro: false,
  leidas: 0,
};

const PEDIDA: Estado = { ...REPOSO, traducida: true };
const APUNTADA: Estado = { ...PEDIDA, apuntadas: true };
const ADIVINADA: Estado = { ...REPOSO, lineas: 3, leidas: 3 };

/** Cómo está todo en cada paso de cada recorrido de la lámina. */
export const PASOS = {
  'un-fallo-hasta-la-memoria': [
    { ...REPOSO, encargo: 'registros' },
    { ...PEDIDA, encargo: 'tlb-l1' },
    { ...PEDIDA, encargo: 'l1-de-datos' },
    { ...APUNTADA, encargo: 'fallos-en-camino' },
    { ...APUNTADA, encargo: 'l2' },
    { ...APUNTADA, encargo: 'l3' },
    { ...APUNTADA, encargo: 'etiquetas-sombra' },
    { ...APUNTADA, encargo: 'controlador' },
    { ...APUNTADA, encargo: 'memoria', alcance: 'sale' },
    { ...APUNTADA, alcance: 'l2' },
    { ...PEDIDA, alcance: 'l1', enElRegistro: true },
  ],
  'una-lectura-adivinada': [
    ADIVINADA,
    { ...ADIVINADA, encargo: 'prebuscadores-l1' },
    { ...ADIVINADA, encargo: 'fallos-en-camino', apuntadas: true },
    { ...ADIVINADA, encargo: 'memoria', apuntadas: true, alcance: 'sale' },
    { ...ADIVINADA, alcance: 'l1', enElRegistro: true },
  ],
} as const satisfies Readonly<Record<string, readonly Estado[]>>;

/** Cada paso de los recorridos de la lámina, contado desde 0. */
export const estadoDelPaso = ((recorrido, paso) =>
  suPaso<Estado>(PASOS[suRecorrido(PASOS, recorrido)], paso)) satisfies EstadoDelPaso<Estado>;

/* ---- Medidas ---- */

interface Taco {
  readonly en: V3;
  readonly mide: V3;
  /** Una hoja por vía. */
  readonly vias: number;
}

/** El suelo de la bandeja del núcleo abierto. */
const SUELO = 0.4;

export const TACOS = {
  'l1-de-datos': { en: [-20, SUELO, 14.5], mide: [4.5, 4, 2], vias: 8 },
  'l1-de-instrucciones': { en: [-31, SUELO, 14.5], mide: [4.5, 4, 2], vias: 8 },
  l2: { en: [-20, SUELO, 2], mide: [12, 8, 12], vias: 8 },
  l3: { en: [-6, 0, -21.2], mide: [36, 20, 25.6], vias: 16 },
} as const satisfies Readonly<Record<string, Taco>>;

const NUCLEO = { x: -14, z: 8.5, ancho: 40, fondo: 27 } as const;
const REGISTROS = { x: -9, z: 18.5 } as const;
const FALLOS = { x: -11, z: 12 } as const;
const TLB = { x: 1.6, chica: 12, grande: 1 } as const;
const CONTROLADOR = { x: 29, z: -20 } as const;
const MEMORIA = { x: 53, z: -12 } as const;
/** La línea es igual de grande en todos los pisos. */
const LINEA: V3 = [1.3, 0.34, 0.6];

const rango = (cuantos: number): readonly number[] => Array.from({ length: cuantos }, (_, i) => i);

type Mas = Partial<
  Pick<Solido, 'giro' | 'tono' | 'canto' | 'luz' | 'aparte' | 'turno' | 'copias' | 'impresos'>
>;

const caja = (id: string, pieza: string, en: V3, mide: V3, material: Material, mas: Mas = {}): Solido => ({
  id,
  pieza,
  forma: 'caja',
  en,
  mide,
  material,
  ...mas,
});

const hilo = (
  id: string,
  pieza: string,
  en: V3,
  hasta: V3,
  mas: Mas & { readonly arco?: number } = {},
): Solido => ({ id, pieza, forma: 'hilo', en, hasta, radio: 0.12, material: 'cobre', ...mas });

/** Una etiqueta de papel encima de una caja, para que la letra se lea también sobre la laca. */
const rotulo = (
  id: string,
  pieza: string,
  en: V3,
  mide: readonly [ancho: number, fondo: number],
  texto: string,
  cuerpo: number,
  mas: Mas,
): Solido =>
  caja(`${id}/rotulo`, pieza, en, [mide[0], 0.06, mide[1]], 'papel', {
    impresos: [{ texto, en: [0, 0], cuerpo, letra: 'codigo' }],
    ...mas,
  });

const luces = (cuantas: number, encendidas: readonly number[]): Uint8Array =>
  Uint8Array.from({ length: cuantas }, (_, i) => (encendidas.includes(i) ? 255 : 0));

/* ---- Los tacos ---- */

/** Un taco de hojas, una por vía, con su nombre en la de arriba. */
function taco(pieza: keyof typeof TACOS, nombre: string, cuerpo: number, mas: Mas): readonly Solido[] {
  const { en, mide, vias } = TACOS[pieza];
  const paso = mide[1] / vias;
  const hoja: V3 = [mide[0], paso * 0.86, mide[2]];
  const [x, y, z] = en;
  return [
    caja(`${pieza}/hojas`, pieza, en, hoja, 'papel', {
      copias: { cuantas: [1, vias - 1, 1], paso: [0, paso, 0] },
      ...mas,
    }),
    caja(`${pieza}/hoja-de-arriba`, pieza, [x, y + (vias - 1) * paso, z], hoja, 'papel', {
      impresos: [{ texto: nombre, en: [0, 0], cuerpo }],
      ...mas,
    }),
  ];
}

/** Dónde asoma una línea en un taco: en qué hoja y en qué columna del canto que mira hacia delante. */
export function ranura(pieza: keyof typeof TACOS, via: number, columna: number): V3 {
  const { en, mide, vias } = TACOS[pieza];
  return [en[0] + columna, en[1] + (via * mide[1]) / vias, en[2] + mide[2] / 2 + LINEA[2] / 2];
}

const CONJUNTO = { columna: 4, vias: TACOS.l3.vias } as const;

const TACOS_EN_PIE: readonly Solido[] = [
  ...taco('l1-de-datos', 'L1 D', 1.5, { aparte: [0, 5, 6], turno: 0.4 }),
  ...taco('l1-de-instrucciones', 'L1 I', 1.5, { aparte: [-5, 5, 6], turno: 0.4 }),
  ...taco('l2', 'L2', 4, { aparte: [-3, 7, 0], turno: 0.6 }),
  ...taco('l3', 'L3', 9, { aparte: [0, 0, -6], turno: 0.9 }),
];

/* ---- Los núcleos ---- */

const NUCLEOS: readonly Solido[] = [
  // La bandeja de todo el procesador no es ninguna pieza de la lámina, y no se señala.
  {
    id: 'procesador',
    forma: 'caja',
    en: [0, -0.8, -5.5],
    mide: [76, 0.8, 58],
    material: 'carton',
    aparte: [0, -5, 0],
    turno: 1,
  },
  caja('nucleo/abierto', 'nucleo', [NUCLEO.x, 0, NUCLEO.z], [NUCLEO.ancho, SUELO, NUCLEO.fondo], 'papel', {
    tono: -0.3,
    aparte: [-3, -2, 3],
    turno: 0.9,
  }),
  ...rango(7).map((cual) =>
    caja(`nucleo/${String(cual + 1)}`, 'nucleo', [11 + cual * 3.6, 0, NUCLEO.z], [2.4, 6, 24], 'carton', {
      tono: cual % 2 === 0 ? 0.1 : -0.1,
      impresos: [{ texto: String(cual + 1), en: [0, 9.5], cuerpo: 2 }],
      aparte: [3 + cual, 0, 3],
      turno: 0.7,
    }),
  ),
];

/* ---- Lo que hay en el núcleo abierto ---- */

function traduccion({ traducida }: Estado): readonly Solido[] {
  const { x, chica, grande } = TLB;
  const aparte: V3 = [4, 5, 5];
  return [
    caja('tlb-l1/bandeja', 'tlb-l1', [x, SUELO, chica], [7, 0.5, 5], 'carton', { aparte, turno: 0.5 }),
    caja('tlb-l1/entradas', 'tlb-l1', [x - 3.025, SUELO + 0.5, chica - 1.85], [0.4, 0.5, 0.55], 'estaño', {
      copias: {
        cuantas: [12, 1, 6],
        paso: [0.55, 0, 0.74],
        luces: luces(72, traducida ? [40] : []),
        edicion: traducida ? 1 : 0,
      },
      aparte: [4, 7, 5],
      turno: 0.4,
    }),
    caja('tlb-l2/bandeja', 'tlb-l2', [x, SUELO, grande], [7.6, 0.5, 8], 'carton', {
      aparte: [6, 4, 0],
      turno: 0.6,
    }),
    // Veinticuatro vías, una hoja de canto por cada una.
    caja('tlb-l2/vias', 'tlb-l2', [x - 3.45, SUELO + 0.5, grande], [0.2, 4, 7], 'papel', {
      copias: { cuantas: [24, 1, 1], paso: [0.3, 0, 0] },
      aparte: [6, 7, 0],
      turno: 0.5,
    }),
    caja('recorredor', 'recorredor', [-10.4, SUELO, -2], [2.4, 1.6, 2.2], 'laca', {
      copias: { cuantas: [2, 1, 3], paso: [3.4, 0, 3] },
      aparte: [2, 5, -1],
      turno: 0.6,
    }),
    hilo('tlb-l2/hilo', 'tlb-l2', [x, 1.2, grande + 4], [x, 1.2, chica - 2.5], {
      aparte: [5, 5, 3],
      turno: 0.5,
    }),
    hilo('recorredor/hilo', 'recorredor', [-5.8, 1.2, grande], [x - 3.8, 1.2, grande], {
      aparte: [4, 5, 0],
      turno: 0.6,
    }),
    hilo('tlb-l1/hilo', 'tlb-l1', [x - 3.5, 1, chica + 1.8], [-17.75, 1.2, 15.2], {
      arco: 1.4,
      luz: traducida ? 1 : 0,
      aparte: [2, 5, 6],
      turno: 0.4,
    }),
  ];
}

/** Un circuito con su nombre en una etiqueta. */
const circuito = (pieza: string, nombre: string, en: V3, mide: V3, mas: Mas): readonly Solido[] => [
  caja(`${pieza}/${nombre}`, pieza, en, mide, 'laca', mas),
  rotulo(`${pieza}/${nombre}`, pieza, [en[0], en[1] + mide[1], en[2]], [mide[0] - 0.4, 1.5], nombre, 1, mas),
];

const PREBUSCADORES: readonly Solido[] = [
  ...['stream', 'stride', 'region'].flatMap((nombre, i) =>
    circuito('prebuscadores-l1', nombre, [-25.6, SUELO, 11.6 + i * 2.6], [4.6, 1, 2.1], {
      aparte: [-3, 3, 7],
      turno: 0.3,
    }),
  ),
  ...['stream', 'up/down'].flatMap((nombre, i) =>
    circuito('prebuscadores-l2', nombre, [-30.4, SUELO, 3.6 + i * 4], [5.6, 1.2, 3], {
      aparte: [-6, 4, 0],
      turno: 0.5,
    }),
  ),
];

function interior(estado: Estado): readonly Solido[] {
  const { apuntadas, lineas, enElRegistro, alcance } = estado;
  const pendientes = apuntadas ? lineas : 0;
  return [
    caja('registros/bandeja', 'registros', [REGISTROS.x, SUELO, REGISTROS.z], [14, 0.5, 4.6], 'carton', {
      aparte: [1, 3, 9],
      turno: 0.2,
    }),
    caja(
      'registros/casillas',
      'registros',
      [REGISTROS.x - 5.95, SUELO + 0.5, REGISTROS.z - 1],
      [1.5, 0.12, 1.6],
      'papel',
      { copias: { cuantas: [8, 1, 2], paso: [1.7, 0, 2] }, aparte: [1, 4, 9], turno: 0.1 },
    ),
    caja(
      'fallos-en-camino/bandeja',
      'fallos-en-camino',
      [FALLOS.x, SUELO, FALLOS.z],
      [9, 0.5, 4.4],
      'carton',
      { aparte: [1, 5, 3], turno: 0.3 },
    ),
    caja(
      'fallos-en-camino/lista',
      'fallos-en-camino',
      [FALLOS.x - 3.71, SUELO + 0.5, FALLOS.z - 1.35],
      [0.9, 0.2, 1.1],
      'papel',
      {
        copias: {
          cuantas: [8, 1, 3],
          paso: [1.06, 0, 1.35],
          luces: luces(24, rango(pendientes)),
          edicion: pendientes,
        },
        aparte: [1, 6, 3],
        turno: 0.3,
      },
    ),
    hilo('registros/hilo', 'registros', [-17.7, 1.6, 15], [-14.5, 1.1, 17], {
      luz: enElRegistro ? 1 : 0,
      aparte: [0, 4, 8],
      turno: 0.2,
    }),
    hilo('fallos-en-camino/hilo', 'fallos-en-camino', [-13, 0.9, 9.8], [-14, 0.9, 7], {
      luz: apuntadas ? 1 : 0,
      aparte: [0, 5, 2],
      turno: 0.4,
    }),
    hilo('l2/hacia-la-l1', 'l2', [-21.6, 2.4, 8], [-21.6, 2.4, 13.5], {
      luz: alcance === 'l1' ? 1 : 0,
      aparte: [-1, 6, 3],
      turno: 0.5,
    }),
    hilo('l2/hacia-las-instrucciones', 'l2', [-25.5, 1.6, 8], [-31, 1.6, 13.5], {
      arco: 1,
      aparte: [-4, 6, 3],
      turno: 0.5,
    }),
  ];
}

/* ---- La L3 y lo que hay detrás ---- */

const ARRIBA_DE_LA_L3 = TACOS.l3.mide[1];

function compartida({ encargo }: Estado): readonly Solido[] {
  const mirando = encargo === 'l3';
  const preguntando = encargo === 'etiquetas-sombra';
  const [x, y, z] = ranura('l3', 0, CONJUNTO.columna);
  return [
    // Un hueco en cada hoja, siempre en el mismo sitio: eso es un conjunto.
    caja('conjunto-de-la-l3', 'conjunto-de-la-l3', [x, y, z], [2.2, 0.8, LINEA[2]], 'estaño', {
      copias: {
        cuantas: [1, CONJUNTO.vias, 1],
        paso: [0, ARRIBA_DE_LA_L3 / CONJUNTO.vias, 0],
        luces: luces(CONJUNTO.vias, mirando ? rango(CONJUNTO.vias) : []),
        edicion: mirando ? 1 : 0,
      },
      aparte: [0, 0, 3],
      turno: 0.8,
    }),
    // Ocho tarjetas, una por cada L2 del procesador.
    caja(
      'etiquetas-sombra',
      'etiquetas-sombra',
      [TACOS.l3.en[0] - 10.5, ARRIBA_DE_LA_L3, -33],
      [2.4, 3, 0.3],
      'papel',
      {
        copias: {
          cuantas: [8, 1, 1],
          paso: [3, 0, 0],
          luces: luces(8, preguntando ? rango(8) : []),
          edicion: preguntando ? 1 : 0,
        },
        tono: -0.2,
        aparte: [0, 5, -6],
        turno: 0.7,
      },
    ),
    hilo('l3/hacia-la-l2', 'l3', [-20, 4.5, -4], [-20, 4.5, -8.4], {
      luz: mirando ? 1 : 0,
      aparte: [0, 2, -4],
      turno: 0.8,
    }),
  ];
}

function fuera({ alcance, encargo, lineas }: Estado): readonly Solido[] {
  const { x, z } = MEMORIA;
  const saliendo = alcance === 'sale';
  const pidiendo = encargo === 'controlador' || encargo === 'memoria';
  const lejos = { aparte: [7, 0, 0], turno: 0.8 } as const;
  return [
    caja('controlador/caja', 'controlador', [CONTROLADOR.x, 0, CONTROLADOR.z], [13, 5, 16], 'laca', {
      luz: encargo === 'controlador' ? 0.5 : 0,
      aparte: [4, 0, -2],
      turno: 0.7,
    }),
    hilo('controlador/hacia-la-l3', 'controlador', [12, 2.5, -20], [22.5, 2.5, -20], {
      luz: pidiendo ? 1 : 0,
      aparte: [2, 0, -3],
      turno: 0.7,
    }),
    // Las patillas por las que se sale del procesador.
    caja('controlador/patillas', 'controlador', [36.4, 0, -26.8], [1.6, 0.4, 0.5], 'oro', {
      copias: { cuantas: [1, 1, 15], paso: [0, 0, 1] },
      aparte: [4, 0, -2],
      turno: 0.7,
    }),
    ...rango(4).map((cual) =>
      hilo(
        `controlador/bus/${String(cual)}`,
        'controlador',
        [37.2, 0.3, -25 + cual * 4],
        [42.4, 0.3, -21 + cual * 4],
        {
          luz: pidiendo || saliendo ? 1 : 0,
          aparte: [5, 0, -1],
          turno: 0.8,
        },
      ),
    ),
    caja('memoria/placa', 'memoria', [x, -0.8, z], [21, 0.8, 38], 'laca', lejos),
    caja('memoria/bloque', 'memoria', [x, 0, z], [17, 3, 34], 'resina', {
      ...lejos,
    }),
    rotulo('memoria', 'memoria', [x, 3, z + 13.8], [14, 4], 'memoria', 2.6, lejos),
    // Las filas del chip. Se abre una sola.
    caja('memoria/filas', 'memoria', [x, 3, z - 14.6], [14, 0.25, 1], 'silicio', {
      copias: {
        cuantas: [1, 1, 16],
        paso: [0, 0, 1.6],
        luces: luces(16, saliendo ? [FILA] : []),
        edicion: saliendo ? lineas : 0,
      },
      aparte: [7, 4, 0],
      turno: 0.7,
    }),
  ];
}

/* ---- Lo que se mueve ---- */

const FILA = 9;

/** Dónde se posa la ficha del encargo en cada puerta. */
const POSADA: Readonly<Record<Puerta, V3>> = {
  registros: [REGISTROS.x - 4, 1.2, REGISTROS.z],
  'tlb-l1': [TLB.x, 1.5, TLB.chica],
  'l1-de-datos': [-20, SUELO + 4.2, 14.5],
  'prebuscadores-l1': [-25.6, SUELO + 1.2, 11.6],
  'fallos-en-camino': [FALLOS.x - 2, 1.4, FALLOS.z],
  l2: [-20, SUELO + 8.2, 5.8],
  l3: [TACOS.l3.en[0] + CONJUNTO.columna, ARRIBA_DE_LA_L3 + 0.2, -9.8],
  'etiquetas-sombra': [TACOS.l3.en[0], ARRIBA_DE_LA_L3 + 3.2, -33],
  controlador: [CONTROLADOR.x, 5.2, CONTROLADOR.z],
  memoria: [MEMORIA.x - 4, 3.6, MEMORIA.z + 7],
};

function encargos({ encargo, lineas }: Estado): readonly Solido[] {
  if (encargo === null) return [];
  const [x, y, z] = POSADA[encargo];
  return rango(lineas).map((cual) => {
    // Los prebuscadores hacen un encargo cada uno, y luego van los tres juntos.
    const alLado: V3 = encargo === 'prebuscadores-l1' ? [x, y, z + cual * 2.6] : [x + cual * 2.6, y, z];
    return {
      id: `encargo/${String(cual)}`,
      forma: 'caja',
      en: alLado,
      mide: [2.3, 0.25, 1.6],
      material: 'dato',
      luz: 1,
      impresos: [{ texto: '¿?', en: [0, 0], cuerpo: 1.1 }],
      aparte: [0, 9, 0],
      turno: 0,
    };
  });
}

/** Dónde está una de las líneas pedidas. */
export function sitioDeLaLinea({ alcance }: Estado, cual: number): V3 {
  switch (alcance) {
    case 'memoria':
      return [MEMORIA.x + 2 + cual * 1.6, 3.25, MEMORIA.z - 14.6 + FILA * 1.6];
    case 'sale':
      return [MEMORIA.x + 2 + cual * 1.6, 7, MEMORIA.z - 14.6 + FILA * 1.6];
    case 'l2':
      return ranura('l2', 5, 3 + cual * 1.5);
    case 'l1':
      return ranura('l1-de-datos', 6, (cual - 1) * 1.5);
  }
}

const linea = (id: string, en: V3, mas: Mas = {}): Solido =>
  caja(id, 'linea', en, LINEA, 'dato', { luz: 1, ...mas });

function lineas(estado: Estado): readonly Solido[] {
  const { alcance, leidas, enElRegistro } = estado;
  const cuantas = rango(estado.lineas);
  const enCamino = alcance !== 'memoria';
  return [
    ...cuantas.map((cual) =>
      linea(`linea/${String(cual)}`, sitioDeLaLinea(estado, cual), {
        luz: enCamino ? 1 : 0.4,
        aparte: alcance === 'l1' ? [0, 5, 9] : alcance === 'l2' ? [-3, 7, 3] : [7, 8, 0],
        turno: 0.1,
      }),
    ),
    // Las cachés solo tienen copias: en la memoria se queda la suya, y en la L2, otra.
    ...(enCamino
      ? cuantas.map((cual) =>
          linea(
            `linea/en-la-memoria/${String(cual)}`,
            sitioDeLaLinea({ ...estado, alcance: 'memoria' }, cual),
            {
              luz: 0.4,
              aparte: [7, 5, 0],
              turno: 0.5,
            },
          ),
        )
      : []),
    ...(alcance === 'l1'
      ? cuantas.map((cual) =>
          linea(`linea/en-la-l2/${String(cual)}`, sitioDeLaLinea({ ...estado, alcance: 'l2' }, cual), {
            luz: 0.4,
            aparte: [-3, 7, 3],
            turno: 0.4,
          }),
        )
      : []),
    ...rango(leidas).map((cual) =>
      linea(`linea/leida/${String(cual)}`, ranura('l1-de-datos', 2, (cual - 1) * 1.5), {
        luz: 0.4,
        aparte: [0, 5, 9],
        turno: 0.2,
      }),
    ),
    ...(enElRegistro
      ? [
          caja(
            'registros/dato',
            'registros',
            [REGISTROS.x - 5.95, SUELO + 0.62, REGISTROS.z - 1],
            [1.3, 0.3, 1.4],
            'dato',
            {
              luz: 1,
              aparte: [1, 6, 9],
              turno: 0,
            },
          ),
        ]
      : []),
  ];
}

export function montaje(estado: Estado): Montaje {
  return {
    metros: 0.01,
    pose: { mira: [13, 2, -2], distancia: 206, grados: 6, altura: 37 },
    solidos: [
      ...NUCLEOS,
      ...TACOS_EN_PIE,
      ...PREBUSCADORES,
      ...traduccion(estado),
      ...interior(estado),
      ...compartida(estado),
      ...fuera(estado),
      ...encargos(estado),
      ...lineas(estado),
    ],
  };
}

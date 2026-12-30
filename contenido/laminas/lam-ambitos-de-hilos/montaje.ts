/**
 * Cada ámbito es una bandeja con la anterior dentro. Se enciende hasta donde llega lo prometido, y el hilo que tiene que
 * enterarse está dentro o fuera. El mensaje pasa por la primera caché que comparten los dos. Delante están las vallas,
 * tan largas como los ciclos que cuestan.
 */
import type { EstadoDelPaso } from '#dominio/montaje/contrato.ts';
import { caja, conCamara, flecha, letra, pasosDe } from '#dominio/montaje/formas.ts';
import type { Mas } from '#dominio/montaje/formas.ts';
import type { Material, Montaje, Solido, V3 } from '#dominio/montaje/montaje.ts';

type Ambito = 'bloque' | 'gpu' | 'sistema';
const AMBITOS: readonly Ambito[] = ['bloque', 'gpu', 'sistema'];
/** Los que imprime `vallas.cu` en la GPU de este portátil. */
const CICLOS: Readonly<Record<Ambito, number>> = { bloque: 7, gpu: 206, sistema: 2254 };

export interface Estado {
  /** Hasta dónde llega lo que se promete. */
  readonly alcance: Ambito | null;
  /** Dónde está el hilo que tiene que enterarse. */
  readonly para: Ambito | null;
  /** Si el mensaje ya va por la caché que comparten. */
  readonly llega?: boolean;
  /** La valla que se está pagando. */
  readonly valla?: Ambito;
  /** Se habla de la caché en la que se encuentran. */
  readonly cache?: boolean;
}

export const REPOSO: Estado = { alcance: null, para: null };
const con = (ambito: Ambito, resto: Partial<Estado> = {}): Estado => ({
  alcance: ambito,
  para: ambito,
  llega: true,
  ...resto,
});

export const estadoDelPaso = pasosDe<Estado>({
  'cada-vez-mas-lejos': [
    con('bloque'),
    con('bloque', { valla: 'bloque' }),
    con('gpu', { llega: false }),
    con('gpu', { cache: true }),
    con('gpu', { valla: 'gpu' }),
    con('sistema'),
    con('sistema', { valla: 'sistema' }),
  ],
  'el-ambito-corto': [
    { alcance: null, para: 'gpu', valla: 'bloque' },
    { alcance: 'bloque', para: null },
    { alcance: 'bloque', para: 'gpu' },
  ],
}) satisfies EstadoDelPaso<Estado>;

const ESCALON = 0.4;
/** Cada bandeja, de fuera adentro: de dónde a dónde llega y a qué altura está. */
const BANDEJAS = {
  sistema: { x: [-20, 20.2], z: [-10.9, 5.1], piso: 0, material: 'carton' },
  gpu: { x: [-19.3, 12.2], z: [-10.4, 3.5], piso: 1, material: 'laca' },
  cluster: { x: [-18.7, 1.7], z: [-7.4, 1.9], piso: 2, material: 'aluminio' },
} as const satisfies Readonly<Record<string, Bandeja>>;
interface Bandeja {
  readonly x: readonly [number, number];
  readonly z: readonly [number, number];
  readonly piso: number;
  readonly material: Material;
}
const encima = (piso: number): number => piso * ESCALON;

/** Los tres bloques: el que habla, su vecino de clúster y uno de fuera. */
const BLOQUE = { ancho: 9.4, fondo: 7.2, z: -3.5 } as const;
const BLOQUES = [
  { id: 'propio', x: -13.7, piso: 3, nombre: 'bloque' },
  { id: 'vecino', x: -3.6, piso: 3, nombre: 'otro bloque' },
  { id: 'lejano', x: 7, piso: 2, nombre: 'otro bloque' },
] as const;
const [PROPIO, , LEJANO] = BLOQUES;
const FILA = { l1: -5.9, warps: -3.3, l2: -8.9 } as const;
const WARP = { ancho: 4.1, fondo: 3, separa: 4.4 } as const;
const CPU = { x: 16.2, z: -3.2 } as const;

const VALLA = { desde: -6.6, largo: 26.8, z: 6.8, paso: 1.95, letrero: 13 } as const;
const NOMBRE_DE_LA_VALLA: Readonly<Record<Ambito, string>> = {
  bloque: 'valla de bloque',
  gpu: 'valla de GPU',
  sistema: 'valla de sistema',
};

const SE_LEVANTA = { aparte: [0, 1.2, 0], turno: 0.6 } as const;

/** Un nombre en el borde de delante de una bandeja. */
const rotulo = (
  id: string,
  pieza: string,
  en: V3,
  {
    texto,
    ancho,
    cuerpo = 1.35,
  }: { readonly texto: string; readonly ancho: number; readonly cuerpo?: number },
  mas: Mas = {},
): Solido =>
  caja(id, pieza, en, [ancho, 0.1, 1.45], 'papel', {
    ...mas,
    impresos: [letra(texto, cuerpo, [0, 0], { letra: 'interfaz' })],
  });

function bandejas({ alcance }: Estado): readonly Solido[] {
  const una = (
    cual: 'sistema' | 'gpu' | 'cluster',
    texto: string,
    ancho: number,
    cuerpo?: number,
  ): readonly Solido[] => {
    const { x, z, piso, material } = BANDEJAS[cual];
    return [
      caja(
        `bandeja-${cual}`,
        cual,
        [(x[0] + x[1]) / 2, encima(piso), (z[0] + z[1]) / 2],
        [x[1] - x[0], ESCALON, z[1] - z[0]],
        material,
        { luz: alcance === cual ? 0.55 : 0 },
      ),
      rotulo(`nombre-${cual}`, cual, [x[0] + 0.4 + ancho / 2, encima(piso + 1), z[1] - 0.8], {
        texto,
        ancho,
        ...(cuerpo !== undefined && { cuerpo }),
      }),
    ];
  };
  // El del sistema es mayor: en un teléfono se ve entero, de punta a punta, y desde más lejos.
  return [
    ...una('sistema', 'sistema', 6.6, 1.55),
    ...una('gpu', 'GPU', 3.2),
    ...una('cluster', 'clúster', 5.8),
  ];
}

/** Treinta y dos hilos juntos. */
function warp(id: string, pieza: string, [x, y, z]: V3, nombre: string): readonly Solido[] {
  return [
    caja(id, pieza, [x, y, z], [WARP.ancho, 0.2, WARP.fondo], 'papel', {
      ...SE_LEVANTA,
      impresos: nombre === '' ? [] : [letra(nombre, 1.2, [0, 0.8], { letra: 'interfaz' })],
    }),
    {
      id: `${id}/hilos`,
      pieza,
      forma: 'cilindro',
      en: [x - 1.61, y + 0.2, z - 1.15],
      mide: [0.28, 0.55, 0.28],
      material: 'cobre',
      copias: { cuantas: [8, 1, 4], paso: [0.46, 1, 0.42] },
      ...SE_LEVANTA,
    },
  ];
}

const enElBloque = (x: number, piso: number, cual: 0 | 1): V3 => [
  x + (cual - 0.5) * WARP.separa,
  encima(piso + 1),
  FILA.warps,
];

function bloques({ alcance }: Estado): readonly Solido[] {
  return BLOQUES.flatMap(({ id, x, piso, nombre }) => {
    const esPropio = id === 'propio';
    const pieza = esPropio ? 'bloque' : id === 'vecino' ? 'cluster' : 'gpu';
    const y = encima(piso + 1);
    return [
      caja(
        `bloque-${id}`,
        pieza,
        [x, encima(piso), BLOQUE.z],
        [BLOQUE.ancho, ESCALON, BLOQUE.fondo],
        'papel',
        {
          tono: -0.12,
          luz: esPropio && alcance === 'bloque' ? 0.55 : 0,
        },
      ),
      caja(`l1-${id}`, esPropio ? 'bloque/l1' : pieza, [x, y, FILA.l1], [8.5, 0.45, 1.7], 'estaño', {
        ...SE_LEVANTA,
        // A un lado, para que el mensaje no pase por encima.
        impresos: [letra('L1', 1.4, [esPropio ? -3.2 : 3.2, 0], { letra: 'interfaz' })],
      }),
      ...warp(`warp-${id}-0`, esPropio ? 'warp' : pieza, enElBloque(x, piso, 0), esPropio ? 'warp' : ''),
      ...warp(`warp-${id}-1`, pieza, enElBloque(x, piso, 1), ''),
      rotulo(`nombre-${id}`, pieza, [x, y, BLOQUE.z + BLOQUE.fondo / 2 - 0.9], {
        texto: nombre,
        ancho: 8.5,
      }),
    ];
  });
}

/** Lo que comparten la tarjeta y la CPU: una caché a cada lado y el cable que las une. */
function caches({ cache = false, para }: Estado): readonly Solido[] {
  const { x } = BANDEJAS.gpu;
  const y = encima(BANDEJAS.gpu.piso + 1);
  const largo = x[1] - x[0] - 1;
  return [
    caja('l2', 'gpu/l2', [(x[0] + x[1]) / 2, y, FILA.l2], [largo, 0.6, 2.1], 'estaño', {
      ...SE_LEVANTA,
      luz: cache && para === 'gpu' ? 1 : 0,
      impresos: [letra('L2', 1.4, [-largo / 2 + 1.6, 0], { letra: 'interfaz' })],
    }),
    caja('cable', 'sistema/cpu', [12.4, y + 0.1, FILA.l2], [1.8, 0.3, 0.9], 'cobre', SE_LEVANTA),
    caja('cache-de-la-cpu', 'sistema/cpu', [CPU.x, y, FILA.l2], [6.4, 0.6, 2.1], 'estaño', {
      ...SE_LEVANTA,
      impresos: [letra('cachés', 1.35, [0.6, 0], { letra: 'interfaz' })],
    }),
    caja('cpu', 'sistema', [CPU.x, encima(1), CPU.z], [6.4, 0.9, 6.2], 'resina', {
      ...SE_LEVANTA,
      luz: para === 'sistema' ? 1 : 0,
      impresos: [letra('CPU', 1.9, [0, 0], { letra: 'interfaz' })],
    }),
  ];
}

/** El hilo que escribe y el que tiene que enterarse, y por dónde va lo que se dicen. */
function mensaje({ para, llega = false, valla }: Estado): readonly Solido[] {
  if (para === null) return [];
  // Mientras se habla de lo que cuesta la valla, el mensaje sigue ahí, pero no es lo que hay que mirar.
  const luz = valla === undefined ? 1 : 0.35;
  const [xPropio, ,] = enElBloque(PROPIO.x, PROPIO.piso, 0);
  const alto = 0.75;
  const deQuien: V3 = [xPropio + 1.6, encima(PROPIO.piso + 1) + alto, FILA.warps - 1.15];
  const [xOtro, yOtro] =
    para === 'bloque' ? enElBloque(PROPIO.x, PROPIO.piso, 1) : enElBloque(LEJANO.x, LEJANO.piso, 0);
  const paraQuien: V3 =
    para === 'sistema'
      ? [CPU.x, encima(1) + 0.9, CPU.z - 2.4]
      : [xOtro + 0.1, yOtro + alto, FILA.warps - 1.15];
  const pasaPor: V3 =
    para === 'bloque'
      ? [PROPIO.x, encima(PROPIO.piso + 1) + 0.5, FILA.l1]
      : para === 'gpu'
        ? [-2, encima(2) + 0.65, FILA.l2]
        : [12.4, encima(2) + 0.45, FILA.l2];
  const bola = (id: string, [x, y, z]: V3): Solido => ({
    id,
    pieza: para,
    forma: 'esfera',
    en: [x, y - 0.35, z],
    mide: [0.9, 0.9, 0.9],
    material: 'dato',
    luz,
    ...SE_LEVANTA,
  });
  return [
    bola('quien-escribe', deQuien),
    ...(para === 'sistema' ? [] : [bola('quien-lee', paraQuien)]),
    ...(llega
      ? [
          ...flecha('va', para, deQuien, pasaPor, { arco: 0.9, radio: 0.14 }, { ...SE_LEVANTA, luz }),
          ...flecha('viene', para, pasaPor, paraQuien, { arco: 0.9, radio: 0.14 }, { ...SE_LEVANTA, luz }),
        ]
      : []),
  ];
}

/** Las tres vallas, a la misma escala. La del bloque es tan corta que apenas se ve. */
const vallas = ({ valla }: Estado): readonly Solido[] =>
  AMBITOS.flatMap((cual, i) => {
    const z = VALLA.z + i * VALLA.paso;
    const largo = (VALLA.largo * CICLOS[cual]) / CICLOS.sistema;
    const luz = valla === cual ? 1 : 0;
    const pieza = `${cual}/valla`;
    const cabeDentro = largo > 10;
    const texto = `${String(CICLOS[cual])} ciclos`;
    const ancho = texto.length * 0.62 * 1.35 + 0.5;
    return [
      rotulo(
        `nombre-de-la-valla-${cual}`,
        pieza,
        [VALLA.desde - 0.35 - VALLA.letrero / 2, 0, z],
        { texto: NOMBRE_DE_LA_VALLA[cual], ancho: VALLA.letrero },
        { luz },
      ),
      caja(`valla-${cual}`, pieza, [VALLA.desde + largo / 2, 0, z], [largo, 0.5, 1.35], 'cobre', {
        luz,
        canto: 0.03,
        impresos: cabeDentro ? [letra(texto, 1.35)] : [],
      }),
      ...(cabeDentro
        ? []
        : [
            caja(
              `ciclos-${cual}`,
              pieza,
              [VALLA.desde + largo + 0.3 + ancho / 2, 0, z],
              [ancho, 0.1, 1.4],
              'papel',
              {
                luz,
                impresos: [letra(texto, 1.35)],
              },
            ),
          ]),
    ];
  });

const solidosDe = (estado: Estado): readonly Solido[] => [
  ...bandejas(estado),
  ...bloques(estado),
  ...caches(estado),
  ...mensaje(estado),
  ...vallas(estado),
];

const MIRAR = { grados: -8, altura: 50 } as const;
/** La misma en todos los pasos: si se calculara en cada uno, la lámina daría saltos. */
const { pose: POSE } = conCamara(solidosDe(REPOSO), MIRAR);

export function montaje(estado: Estado): Montaje {
  return { ...conCamara(solidosDe(estado), MIRAR), pose: POSE };
}

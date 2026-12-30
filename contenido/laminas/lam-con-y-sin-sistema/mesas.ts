/**
 * Las dos máquinas, cada una en su mesa. Aquí va lo que está siempre igual y las medidas que usan los demás archivos. Lo
 * que cambia de un paso a otro está en `montaje.ts`.
 *
 * Lo que hace el mismo trabajo está en el mismo sitio de las dos mesas, y donde el ordenador tiene a Linux el chip tiene un
 * hueco. Las hojas son de 4 KiB en las dos, a la misma escala. Lo que no se mide en bytes es un atril con su nombre: blanco
 * si lo escribe quien hace el programa, de cartón si lo han escrito otros y de metal si es un circuito.
 */
import { caja, letra } from '#dominio/montaje/formas.ts';
import type { Mas } from '#dominio/montaje/formas.ts';
import { anchoDeLetra } from '#dominio/montaje/camara.ts';
import type { Impreso, Material, Solido, V3 } from '#dominio/montaje/montaje.ts';

export type Maquina = 'ordenador' | 'chip';

const MESA = { ordenador: -14.6, chip: 14.6, ancho: 26, fondo: 21, alto: 0.5 } as const;

/** Por dónde sale una pieza al separarla: hacia arriba y un poco hacia quien mira, para no tapar lo de detrás. */
export const FUERA = { aparte: [0, 2.2, 0.8], turno: 0.2 } as const;

/** Un sitio de una mesa: lo que está a la derecha de su centro, hacia quien mira y por encima de la mesa. */
export const sobre = (maquina: Maquina, x: number, z: number, y = 0): V3 => [
  MESA[maquina] + x,
  MESA.alto + y,
  z,
];

/* ---- Las hojas ---- */

export const BYTES_DE_HOJA = 4096;
/** Una hoja mide 4 de ancho, así que 1 KiB es 1. */
export const HOJA = { ancho: 4, fondo: 4, grosor: 0.01, paso: 0.012 } as const;
export const hojasDe = (bytes: number): number => Math.ceil(bytes / BYTES_DE_HOJA);
export const altoDe = (bytes: number): number => hojasDe(bytes) * HOJA.paso;

interface Monton {
  readonly pieza: string;
  readonly bytes: number;
  readonly en: V3;
  readonly material: Material;
  /** En cuántas partes se abre al separarlo, y cuánto sube cada una sobre la de debajo. */
  readonly partes: number;
  readonly separa: number;
}

/** Los montones van sobre una peana, para que no los tape el atril que tienen delante. */
const PEANA = 1.2;

/** Lo que se cuenta en hojas y no cambia: el ejecutable, la biblioteca y la flash. */
export const MONTONES = {
  disco: {
    pieza: 'ordenador/disco',
    bytes: 15_960,
    en: sobre('ordenador', -0.7, -7.9, PEANA),
    material: 'papel',
    partes: 4,
    separa: 0.8,
  },
  biblioteca: {
    pieza: 'ordenador/biblioteca',
    bytes: 2_190_608,
    en: sobre('ordenador', -8.7, -7.9, PEANA),
    material: 'carton',
    partes: 5,
    separa: 0.7,
  },
  flash: {
    pieza: 'chip/flash',
    bytes: 128 * 1024,
    en: sobre('chip', -0.7, -7.9, PEANA),
    material: 'silicio',
    partes: 4,
    separa: 0.9,
  },
} as const satisfies Readonly<Record<string, Monton>>;

/** Un montón, en tantas partes como se abra. */
export const monton = (
  { pieza, bytes, en: [x, y, z], material, partes, separa }: Monton,
  mas: Mas = {},
): readonly Solido[] => {
  const hojas = hojasDe(bytes) / partes;
  const peana = caja(
    `${pieza}/peana`,
    pieza,
    [x, y - PEANA, z],
    [HOJA.ancho, PEANA, HOJA.fondo],
    'aluminio',
    { tono: -0.2 },
  );
  const suyas = Array.from({ length: partes }, (_, i): Solido => ({
    ...caja(
      `${pieza}/hojas/${String(i)}`,
      pieza,
      [x, y + i * hojas * HOJA.paso, z],
      [HOJA.ancho, HOJA.grosor, HOJA.fondo],
      material,
      { aparte: [0, (i + 1) * separa, 0], turno: 0.6 - (0.6 * i) / partes, ...mas },
    ),
    copias: { cuantas: [1, hojas, 1], paso: [1, HOJA.paso, 1] },
  }));
  return [peana, ...suyas];
};

/* ---- Los atriles ---- */

interface Puesto {
  readonly maquina: Maquina;
  readonly pieza: string;
  readonly nombre: string;
  readonly material: Material;
  readonly x: number;
  readonly z: number;
  readonly ancho: number;
}

/** Lo que se inclina un atril, su fondo y su grosor. */
const ATRIL = { grados: 25, fondo: 3.3, grosor: 0.22 } as const;
const SENO = Math.sin((ATRIL.grados * Math.PI) / 180);
/** Lo que sube el canto de detrás, y lo que hay de su centro a cada canto, a lo hondo. */
export const CANTO = {
  alto: ATRIL.fondo * SENO,
  medio: (ATRIL.fondo / 2) * Math.cos((ATRIL.grados * Math.PI) / 180),
} as const;

export const ATRILES = {
  biblioteca: {
    maquina: 'ordenador',
    pieza: 'ordenador/biblioteca',
    nombre: 'biblioteca',
    material: 'carton',
    x: -8.7,
    z: -4.3,
    ancho: 7.8,
  },
  disco: {
    maquina: 'ordenador',
    pieza: 'ordenador/disco',
    nombre: 'disco',
    material: 'aluminio',
    x: -0.9,
    z: -4.3,
    ancho: 6.6,
  },
  linux: {
    maquina: 'ordenador',
    pieza: 'ordenador/linux',
    nombre: 'Linux',
    material: 'carton',
    x: 5.9,
    z: -7.6,
    ancho: 6.4,
  },
  otro: {
    maquina: 'ordenador',
    pieza: 'ordenador/linux',
    nombre: 'otro',
    material: 'carton',
    x: 11.1,
    z: -7.6,
    ancho: 3.7,
  },
  cargador: {
    maquina: 'ordenador',
    pieza: 'ordenador/cargador',
    nombre: 'cargador',
    material: 'carton',
    x: -9.1,
    z: -0.9,
    ancho: 7.2,
  },
  programa: {
    maquina: 'ordenador',
    pieza: 'ordenador/programa',
    nombre: 'programa',
    material: 'papel',
    x: -1.4,
    z: -0.9,
    ancho: 7.2,
  },
  pantalla: {
    maquina: 'ordenador',
    pieza: 'ordenador',
    nombre: 'pantalla',
    material: 'resina',
    x: 9.1,
    z: -0.9,
    ancho: 7.2,
  },
  mmu: {
    maquina: 'ordenador',
    pieza: 'ordenador/mmu',
    nombre: 'MMU',
    material: 'aluminio',
    x: 8.8,
    z: 2.6,
    ancho: 7.6,
  },
  memoria: {
    maquina: 'ordenador',
    pieza: 'ordenador/memoria',
    nombre: 'memoria',
    material: 'aluminio',
    x: 8.8,
    z: 6.3,
    ancho: 7.6,
  },
  ayudas: {
    maquina: 'chip',
    pieza: 'chip/ayudas',
    nombre: 'ayudas',
    material: 'papel',
    x: -9.1,
    z: -7.6,
    ancho: 6.4,
  },
  flash: {
    maquina: 'chip',
    pieza: 'chip/flash',
    nombre: 'flash',
    material: 'aluminio',
    x: -0.9,
    z: -4.3,
    ancho: 6.6,
  },
  arranque: {
    maquina: 'chip',
    pieza: 'chip/arranque',
    nombre: 'arranque',
    material: 'papel',
    x: -9.1,
    z: -0.9,
    ancho: 7.2,
  },
  main: {
    maquina: 'chip',
    pieza: 'chip/main',
    nombre: 'main',
    material: 'papel',
    x: -1.4,
    z: -0.9,
    ancho: 7.2,
  },
  perifericos: {
    maquina: 'chip',
    pieza: 'chip/perifericos',
    nombre: 'periféricos',
    material: 'aluminio',
    x: 8.1,
    z: -0.9,
    ancho: 7.2,
  },
  mpu: {
    maquina: 'chip',
    pieza: 'chip/mpu',
    nombre: 'MPU',
    material: 'aluminio',
    x: 8.8,
    z: 2.6,
    ancho: 7.6,
  },
  sram: {
    maquina: 'chip',
    pieza: 'chip/sram',
    nombre: 'SRAM',
    material: 'aluminio',
    x: 8.8,
    z: 6.3,
    ancho: 7.6,
  },
} as const satisfies Readonly<Record<string, Puesto>>;

export type Atril = keyof typeof ATRILES;

/** El cuerpo mayor con el que un texto cabe a lo ancho, sin pasar de `tope`. */
const cabe = (texto: string, ancho: number, tope: number): number =>
  Math.min(tope, (ancho - 0.5) / anchoDeLetra(texto, 1));

interface EnElAtril {
  /** Lo que hace o lo que dice, debajo de su nombre. */
  readonly pone?: string;
  readonly luz?: number;
  readonly tono?: number;
  /** En blanco: quien se sienta ahí no está. */
  readonly vacio?: boolean;
}

/** Un atril, con el nombre en medio o, si dice algo, encima de lo que dice. */
export function atril(
  cual: Atril,
  { pone = '', luz = 0, tono = 0, vacio = false }: EnElAtril = {},
): readonly Solido[] {
  const { maquina, pieza, nombre, material, x, z, ancho } = ATRILES[cual];
  const [suX, suY, suZ] = sobre(maquina, x, z);
  const tinta: Impreso['tinta'] = material === 'resina' ? 'claro' : 'tinta';
  // Todo hacia el fondo, porque el canto de delante lo tapa el atril de la fila siguiente.
  const escrito: readonly Impreso[] = vacio
    ? []
    : pone === ''
      ? [{ texto: nombre, en: [0, -0.35], cuerpo: cabe(nombre, ancho, 1.4), tinta }]
      : [
          { texto: nombre, en: [0, -0.92], cuerpo: cabe(nombre, ancho, 1.1), tinta },
          letra(pone, cabe(pone, ancho, 1), [0, 0.16], { tinta }),
        ];
  return [
    caja(
      `atril/${cual}`,
      pieza,
      [suX, suY + CANTO.alto / 2, suZ],
      [ancho, ATRIL.grosor, ATRIL.fondo],
      material,
      {
        giro: [ATRIL.grados, 0, 0],
        luz,
        tono,
        impresos: escrito,
        ...FUERA,
      },
    ),
    caja(
      `atril/${cual}/pie`,
      pieza,
      [suX, suY, suZ - 0.35],
      [ancho * 0.6, CANTO.alto / 2, 0.4],
      'aluminio',
      FUERA,
    ),
  ];
}

/* ---- Las mesas ---- */

/** La SRAM: dos hojas seguidas, y dónde empieza la primera. */
export const TIRA = { x: -8, z: 6.1, bytes: 8192 } as const;
/** El sitio de un byte de la SRAM, contado desde el primero, a lo ancho de la mesa. */
export const xDe = (byte: number): number => TIRA.x + (byte / BYTES_DE_HOJA) * HOJA.ancho;

const mesa = (maquina: Maquina, nombre: string, tono: number, impresos: readonly Impreso[] = []): Solido =>
  caja(maquina, maquina, [MESA[maquina], 0, 0], [MESA.ancho, MESA.alto, MESA.fondo], 'laca', {
    tono,
    impresos: [{ texto: nombre, en: [8.8, 9.6], cuerpo: 1.05, tinta: 'claro' }, ...impresos],
  });

export const MESAS: readonly Solido[] = [
  mesa('ordenador', 'tu ordenador', 0),
  // La primera empieza donde la tira, y así no la corta el borde cuando se mira de cerca.
  mesa('chip', 'el chip', 0.3, [
    letra('0x20000000', 0.8, [xDe(0) + 2.45, 8.9], { tinta: 'claro' }),
    letra('0x20002000', 0.8, [xDe(TIRA.bytes) + 0.7, 8.9], { tinta: 'claro' }),
  ]),
];

/** El hueco que hay en el chip donde el ordenador tiene a Linux. */
const HUECO = { x: 7.6, z: -7.6, ancho: 10.2, fondo: 3.4, borde: 0.22 } as const;

export function hueco(luz: number): readonly Solido[] {
  const { x, z, ancho, fondo, borde } = HUECO;
  const lado = (cual: string, corre: readonly [x: number, z: number], mide: V3): Solido =>
    caja(`hueco/${cual}`, 'chip', sobre('chip', x + corre[0], z + corre[1]), mide, 'aluminio', { luz });
  return [
    lado('detras', [0, -fondo / 2], [ancho, borde, borde]),
    lado('delante', [0, fondo / 2], [ancho, borde, borde]),
    lado('izquierda', [-ancho / 2, 0], [borde, borde, fondo]),
    lado('derecha', [ancho / 2, 0], [borde, borde, fondo]),
    caja('hueco/nadie', 'chip', sobre('chip', x, z), [ancho - 1, 0.02, fondo - 1], 'laca', {
      tono: 0.3,
      impresos: [{ texto: 'nadie', en: [0.8, -0.1], cuerpo: 2, tinta: 'claro' }],
    }),
  ];
}

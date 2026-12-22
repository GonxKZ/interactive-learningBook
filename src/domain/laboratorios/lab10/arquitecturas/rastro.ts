/**
 * Lo que dejan los accesos de un programa: qué líneas de caché ha tocado, qué bytes de cada una y de
 * dónde ha venido. La caché es la del laboratorio 2.
 */
import { NIVELES_ZEN4, recorrer } from '../../lab02/comun/cache.ts';
import type { Acceso, ConfiguracionDeCache, EstadoDeCache } from '../../lab02/comun/cache.ts';
import { BYTES_POR_LINEA } from './pisada.ts';
import type { AccesoDePrograma } from './programas.ts';

/** De dónde llega una línea: de un nivel de la caché, por su nombre, o de la memoria. */
export type Origen = 'L1' | 'L2' | 'memoria';

/** Un bit por byte de la línea: los 32 primeros y los 32 últimos. */
export type MascaraDeBytes = readonly [number, number];

export interface LineaTocada {
  /** Dirección de la línea entre 64. */
  readonly linea: number;
  readonly leidos: MascaraDeBytes;
  readonly escritos: MascaraDeBytes;
  /** Dónde estaba la primera vez que se pidió. */
  readonly desde: Origen;
  /** Veces que no estaba en L1. */
  readonly fallos: number;
  /** La última visita que la ha tocado. */
  readonly visita: number;
}

export interface Rastro {
  /** En el orden en que se tocaron por primera vez. */
  readonly lineas: readonly LineaTocada[];
  /** Lecturas y escrituras del código fuente, una a una. */
  readonly accesos: number;
  readonly fallos: number;
}

export const RASTRO_VACIO: Rastro = { lineas: [], accesos: 0, fallos: 0 };

/** Cuántas veces menor es la L2 en miniatura que la de verdad: lo mismo que la L1. */
const L2_POR_L1 = 32;

/**
 * Una caché con las proporciones de la de un Zen 4 (8 vías, líneas de 64 bytes y una L2 32 veces mayor
 * que la L1), pero pequeña, para que con unas decenas de partículas pase lo que en la de verdad pasa
 * con miles.
 */
export function cacheEnMiniatura(bytesDeL1: number): ConfiguracionDeCache {
  const [modelo] = NIVELES_ZEN4;
  return {
    niveles: [
      { ...modelo, nombre: 'L1', bytes: bytesDeL1 },
      { ...modelo, nombre: 'L2', bytes: bytesDeL1 * L2_POR_L1, inclusion: 'inclusiva' },
    ],
    semilla: 0,
    clasificar: false,
  };
}

const ORIGENES: readonly Origen[] = ['L1', 'L2'];

/** Los bits de `bytes` bytes seguidos a partir de `desde`. Ningún acceso de estos programas cruza la mitad. */
const mascara = (desde: number, bytes: number): MascaraDeBytes => {
  const bits = ((2 ** bytes - 1) * 2 ** (desde % 32)) >>> 0;
  return desde < 32 ? [bits, 0] : [0, bits];
};

const unir = (a: MascaraDeBytes, b: MascaraDeBytes): MascaraDeBytes => [
  (a[0] | b[0]) >>> 0,
  (a[1] | b[1]) >>> 0,
];

const contarBits = (palabra: number): number => {
  let resto = palabra;
  let cuantos = 0;
  while (resto !== 0) {
    resto = (resto & (resto - 1)) >>> 0;
    cuantos += 1;
  }
  return cuantos;
};

export const bytesDe = (bits: MascaraDeBytes): number => contarBits(bits[0]) + contarBits(bits[1]);

/** Bytes de la línea que se han leído o escrito. */
export const bytesTocados = ({ leidos, escritos }: LineaTocada): number => bytesDe(unir(leidos, escritos));

/** Bytes distintos que se han usado en todas las líneas del rastro. */
export const bytesUsados = ({ lineas }: Rastro): number =>
  lineas.reduce((suma, linea) => suma + bytesTocados(linea), 0);

/** Accesos seguidos a la misma línea. Solo el primero puede fallar, así que a la caché le basta con uno. */
interface Racha {
  readonly linea: number;
  readonly tipo: Acceso['tipo'];
  leidos: MascaraDeBytes;
  escritos: MascaraDeBytes;
}

const NADA: MascaraDeBytes = [0, 0];

function enRachas(accesos: readonly AccesoDePrograma[]): readonly Racha[] {
  const rachas: Racha[] = [];
  for (const { tipo, direccion, bytes } of accesos) {
    const linea = Math.floor(direccion / BYTES_POR_LINEA);
    const suyos = mascara(direccion % BYTES_POR_LINEA, bytes);
    const ultima = rachas.at(-1);
    const leidos = tipo === 'lectura' ? suyos : NADA;
    const escritos = tipo === 'escritura' ? suyos : NADA;
    if (ultima?.linea !== linea) {
      rachas.push({ linea, tipo, leidos, escritos });
      continue;
    }
    ultima.leidos = unir(ultima.leidos, leidos);
    ultima.escritos = unir(ultima.escritos, escritos);
  }
  return rachas;
}

/** Pasa unos accesos por la caché y los añade al rastro que ya había. */
export function seguir(
  rastro: Rastro,
  accesos: readonly AccesoDePrograma[],
  configuracion: ConfiguracionDeCache,
  cache: EstadoDeCache,
  visita: number,
): { readonly rastro: Rastro; readonly cache: EstadoDeCache } {
  if (accesos.length === 0) return { rastro, cache };
  const rachas = enRachas(accesos);
  const { estado, ocurridos } = recorrer(
    configuracion,
    cache,
    rachas.map(({ linea, tipo, escritos }) => ({
      tipo: tipo === 'lectura' && bytesDe(escritos) > 0 ? 'modificacion' : tipo,
      direccion: linea * BYTES_POR_LINEA,
      bytes: 1,
    })),
  );
  const lineas = new Map(rastro.lineas.map((una) => [una.linea, una]));
  let fallos = 0;
  rachas.forEach(({ linea, leidos, escritos }, lugar) => {
    const ocurrido = ocurridos[lugar];
    const nivel = ocurrido?.lineas[0]?.desde ?? 'memoria';
    const falla = ocurrido?.fallo === true ? 1 : 0;
    fallos += falla;
    const antes = lineas.get(linea);
    lineas.set(linea, {
      linea,
      leidos: unir(antes?.leidos ?? NADA, leidos),
      escritos: unir(antes?.escritos ?? NADA, escritos),
      desde: antes?.desde ?? (nivel === 'memoria' ? nivel : (ORIGENES[nivel] ?? 'memoria')),
      fallos: (antes?.fallos ?? 0) + falla,
      visita,
    });
  });
  return {
    rastro: {
      lineas: [...lineas.values()],
      accesos: rastro.accesos + accesos.length,
      fallos: rastro.fallos + fallos,
    },
    cache: estado,
  };
}

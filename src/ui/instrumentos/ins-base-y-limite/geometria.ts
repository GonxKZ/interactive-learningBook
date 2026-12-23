/**
 * Dónde cae cada cosa en la RAM dibujada. La memoria se lee por renglones, como el texto: donde el papel es ancho,
 * cada renglón lleva 64 KiB; donde es estrecho, 32. Se calculan los dos, y la hoja de estilos elige.
 */
import {
  DIRECCIONES,
  ESPACIO,
  KIB,
  MEMORIA,
  tramosDe,
} from '#dominio/instrumentos/ins-base-y-limite/reparto.ts';
import type { Programa, Zona } from '#dominio/instrumentos/ins-base-y-limite/reparto.ts';

/** Bytes que caben en un renglón, con el papel ancho y con el estrecho. */
export const RENGLON = { ancho: 64 * KIB, estrecho: 32 * KIB } as const;
export type Papel = keyof typeof RENGLON;
export const PAPELES: readonly Papel[] = ['ancho', 'estrecho'];

export const renglonesDe = (papel: Papel): number => MEMORIA / RENGLON[papel];

export interface Intervalo {
  readonly desde: number;
  readonly hasta: number;
}

/** Lo que se ve de algo en un renglón. Las medidas de lado son partes del renglón, de 0 a 1. */
export interface Pedazo {
  readonly renglon: number;
  readonly desde: number;
  readonly hasta: number;
  /** Viene del renglón de arriba, o sigue en el de abajo: por ahí el papel no acaba, está rasgado. */
  readonly viene: boolean;
  readonly sigue: boolean;
}

/** Parte un trozo de memoria por los finales de renglón. */
export function partir({ desde, hasta }: Intervalo, papel: Papel): readonly Pedazo[] {
  const mide = RENGLON[papel];
  const primero = Math.floor(desde / mide);
  const ultimo = Math.ceil(hasta / mide) - 1;
  return Array.from({ length: Math.max(0, ultimo - primero + 1) }, (_, lugar) => {
    const renglon = primero + lugar;
    const principio = renglon * mide;
    return {
      renglon,
      desde: Math.max(0, desde - principio) / mide,
      hasta: Math.min(mide, hasta - principio) / mide,
      viene: lugar > 0,
      sigue: renglon < ultimo,
    };
  });
}

/** Las partes de una zona que el programa usa de verdad, en direcciones físicas. Lo demás está reservado y vacío. */
export function usadasDe({ base, tramo, usados }: Zona, programa: Programa): readonly Intervalo[] {
  if (tramo !== 'espacio') return [{ desde: base, hasta: base + usados }];
  return tramosDe(programa).map(({ desde, tamano }) => ({
    desde: base + desde,
    hasta: base + desde + tamano,
  }));
}

/** En una página que no se llena, lo usado puede estar al final: es lo que pasa con la pila. */
export function usadasDeLaPagina(zona: Zona, programa: Programa, pagina: number, mide: number): Intervalo {
  const suyo = tramosDe(programa).find(({ nombre }) => nombre === zona.tramo);
  const principio = pagina * mide;
  const desde = Math.max(0, (suyo?.desde ?? principio) - principio);
  return { desde: zona.base + desde, hasta: zona.base + desde + zona.usados };
}

/** Qué parte de cada pedazo está usada, contada dentro del propio pedazo. */
export function usadoEn(
  { renglon, desde, hasta }: Pedazo,
  usadas: readonly Intervalo[],
  papel: Papel,
): readonly Intervalo[] {
  const mide = RENGLON[papel];
  const [principio, final] = [(renglon + desde) * mide, (renglon + hasta) * mide];
  return usadas.flatMap((una) => {
    const [a, b] = [Math.max(principio, una.desde), Math.min(final, una.hasta)];
    return a < b
      ? [{ desde: (a - principio) / (final - principio), hasta: (b - principio) / (final - principio) }]
      : [];
  });
}

/** Lo menos que hay que escribir de cada nombre para no confundirlo con otro: «com» y «cor», pero «ju». */
export function abreviar(nombres: readonly string[], nombre: string): string {
  const otros = nombres.filter((otro) => otro !== nombre);
  for (let letras = 2; letras < nombre.length; letras += 1) {
    const corto = nombre.slice(0, letras);
    if (!otros.some((otro) => otro.startsWith(corto))) return corto;
  }
  return nombre;
}

/**
 * La tira de lo que ve un programa. Sus 48 KiB van a escala. Detrás se ve un poco de lo que ya no es suyo, encogido:
 * se puede pedir, y es lo que tiene que parar el límite. Se elige por pasos, que son los del mando que la recorre.
 */
const PASO_DENTRO = 64;
const PASO_FUERA = 192;
const DENTRO = ESPACIO / PASO_DENTRO;
export const PASOS_DE_LA_TIRA = DENTRO + Math.floor((DIRECCIONES - ESPACIO - 1) / PASO_FUERA);
/** Qué parte de la tira es del programa. */
export const PARTE_SUYA = DENTRO / PASOS_DE_LA_TIRA;

export const direccionDelPaso = (paso: number): number =>
  paso <= DENTRO ? paso * PASO_DENTRO : ESPACIO + (paso - DENTRO) * PASO_FUERA;

export const pasoDeLaDireccion = (direccion: number): number =>
  direccion <= ESPACIO ? direccion / PASO_DENTRO : DENTRO + (direccion - ESPACIO) / PASO_FUERA;

/** Dónde está una dirección en la tira, de 0 a 1. */
export const enLaTira = (direccion: number): number =>
  Math.min(1, pasoDeLaDireccion(direccion) / PASOS_DE_LA_TIRA);

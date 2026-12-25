/**
 * El edificio de las direcciones. Cada piso son 512 MiB, que es lo que se elige con los tres bits de más peso. La planta
 * baja es la dirección cero.
 *
 * Las ventanas no están a escala: 192 KiB en medio gigabyte no llegarían a verse. Lo que sí se respeta es el orden, y que
 * una dirección caiga dentro de una ventana solo si es de quien vive ahí.
 */
import type { IdPieza } from '#dominio/compartido/identificadores.ts';
import { MAPA, STM32F429, ZONAS_DE_BITS } from '#dominio/cortex-m/mapa.ts';
import type { RegionDelMapa } from '#dominio/cortex-m/mapa.ts';

const BYTES_DE_PISO = 2 ** 29;
const pisoDe = (direccion: number): number => Math.floor(direccion / BYTES_DE_PISO);

export interface Planta {
  readonly regiones: readonly IdPieza[];
  /** Cuántos medios gigabytes ocupa. */
  readonly pisos: number;
}

const enSuPiso = Map.groupBy(MAPA, ({ desde }) => pisoDe(desde));

/** De la más alta a la más baja, que es como se dibujan. */
export const PLANTAS: readonly Planta[] = [...enSuPiso]
  .map(([piso, regiones]) => ({
    regiones: regiones.map(({ id }) => id),
    pisos: Math.max(...regiones.map(({ hasta }) => pisoDe(hasta))) - piso + 1,
  }))
  .reverse();

/** Cómo empiezan sus direcciones: con la primera cifra basta para saber a qué planta van. */
export function cifrasDe({ regiones }: Planta): string {
  const desde = MAPA.find(({ id }) => id === regiones[0])?.desde ?? 0;
  return `0x${Math.floor(desde / 2 ** 28)
    .toString(16)
    .toUpperCase()}`;
}

/** Un trozo de la fachada, de 0 a 1. */
export type Trozo = readonly [number, number];

/** El trozo de su planta que ocupa cada región. Solo arriba hay dos en la misma. */
const TROZOS: Readonly<Record<IdPieza, Trozo>> = { 'bus-privado': [0, 0.44], fabricante: [0.47, 1] };
export const trozoDe = (region: IdPieza): Trozo => TROZOS[region] ?? [0, 1];

export interface Ventana {
  /** Quién vive ahí, o `null` si son los alias de los bits de esa región. */
  readonly de: IdPieza | null;
  readonly desde: number;
  readonly hasta: number;
  readonly sitio: Trozo;
}

const DE_LOS_ALIAS: Trozo = [0.67, 0.95];
const BYTES_DE_ALIAS = 32 * 2 ** 20;
const SITIOS: Readonly<Record<IdPieza, Trozo>> = {
  flash: [0.12, 0.6],
  'memoria-sram': [0, 0.6],
  'puerto-a': [0.05, 0.6],
  'bloque-de-control': [0.03, 0.4],
};

const contiene = ({ desde, hasta }: RegionDelMapa, direccion: number): boolean =>
  desde <= direccion && direccion <= hasta;

export function ventanasDe(region: RegionDelMapa): readonly Ventana[] {
  const vecinos = STM32F429.filter(({ desde }) => contiene(region, desde)).map(
    ({ id, desde, hasta }): Ventana => ({ de: id, desde, hasta, sitio: SITIOS[id] ?? trozoDe(region.id) }),
  );
  const alias = ZONAS_DE_BITS.filter((zona) => contiene(region, zona.alias)).map((zona): Ventana => ({
    de: null,
    desde: zona.alias,
    hasta: zona.alias + BYTES_DE_ALIAS - 1,
    sitio: DE_LOS_ALIAS,
  }));
  return [...vecinos, ...alias];
}

/** Lo que se aparta una dirección del borde de una ventana, para que se vea de qué lado está. */
const PARED = 0.03;

/** Dónde cae una dirección en la fachada, de 0 a 1. */
export function enLaFachada(region: RegionDelMapa, direccion: number): number {
  const [empiezaRegion, acabaRegion] = trozoDe(region.id);
  const deVentanas = ventanasDe(region).flatMap(({ desde, hasta, sitio: [empieza, acaba] }) => [
    { direccion: desde - 1, x: empieza - PARED },
    { direccion: desde, x: empieza + PARED },
    { direccion: hasta, x: acaba - PARED },
    { direccion: hasta + 1, x: acaba + PARED },
  ]);
  const nudos = [
    ...(deVentanas.some((nudo) => nudo.direccion === region.desde)
      ? []
      : [{ direccion: region.desde, x: empiezaRegion }]),
    ...deVentanas.filter((nudo) => nudo.direccion >= region.desde),
    { direccion: region.hasta, x: acabaRegion },
  ];
  const siguiente = nudos.find((nudo) => nudo.direccion > direccion);
  const anterior = nudos.findLast((nudo) => nudo.direccion <= direccion);
  if (anterior === undefined) return empiezaRegion;
  if (siguiente === undefined) return anterior.x;
  const parte = (direccion - anterior.direccion) / (siguiente.direccion - anterior.direccion);
  return anterior.x + parte * (siguiente.x - anterior.x);
}

/** El 31 va arriba a la izquierda y el 0 abajo a la derecha, como las cifras de un número. */
export function sitioDelBit(bit: number): { readonly fila: number; readonly columna: number } {
  const lugar = 31 - bit;
  return { fila: Math.floor(lugar / 8), columna: lugar % 8 };
}

/** Los puntos encendidos hechos trazos, y el sitio de la ventana en el nivel. */
import { corridaDe, primeraDe, puntosDe } from '#dominio/instrumentos/ins-mapa-de-mosaicos/motor.ts';
import type { Estado, Suceso } from '#dominio/instrumentos/ins-mapa-de-mosaicos/motor.ts';
import {
  FILAS,
  GUARDADAS,
  LADO,
  LARGO,
  VISTAS,
  estaEncendido,
} from '#dominio/instrumentos/ins-mapa-de-mosaicos/nivel.ts';
import type { Viaje } from '#ui/laboratorio/vista.ts';

const LINEAS = Array.from({ length: LADO }, (_, linea) => linea);

/** Un trazo con un rectángulo por cada tira de puntos seguidos. */
export function trazoDe(encendidos: (x: number, y: number) => boolean): string {
  return LINEAS.flatMap((y) =>
    LINEAS.flatMap((x) => {
      if (!encendidos(x, y) || (x > 0 && encendidos(x - 1, y))) return [];
      let largo = 1;
      while (x + largo < LADO && encendidos(x + largo, y)) largo += 1;
      return [`M${x} ${y}h${largo}v1h-${largo}z`];
    }),
  ).join('');
}

export const trazoDeLaTesela = (tesela: number, dibujo: number): string =>
  trazoDe((x, y) => estaEncendido(tesela, dibujo, x, y));

export function trazoDelTrozo(estado: Estado, trozo: number): string {
  const lineas = LINEAS.map((linea) => puntosDe(estado, trozo, linea));
  return trazoDe((x, y) => lineas[y]?.[x] ?? false);
}

export interface Losa {
  readonly tesela: number;
  readonly x: number;
  readonly y: number;
}

/** Las casillas de la memoria puestas en la pantalla, en puntos, con lo corridas que están. */
export const losasDe = (estado: Pick<Estado, 'origen' | 'casillas'>): readonly Losa[] =>
  estado.casillas.map((tesela, lugar) => ({
    tesela,
    x: (lugar % GUARDADAS) * LADO - corridaDe(estado),
    y: Math.floor(lugar / GUARDADAS) * LADO,
  }));

/** Dónde empieza la ventana en el nivel, en casillas. Al llegar al final hay un trozo en cada punta. */
export function ventanas(estado: Pick<Estado, 'origen'>): readonly number[] {
  const desde = primeraDe(estado) + corridaDe(estado) / LADO;
  return desde + VISTAS > LARGO ? [desde, desde - LARGO] : [desde];
}

/** La columna nueva sale del nivel. El dibujo cambiado llega a la pantalla desde su tesela. */
export function viajes({
  sucesos,
}: {
  readonly sucesos: readonly Suceso[];
  readonly estado: Estado;
}): readonly Viaje[] {
  return sucesos.flatMap((suceso): readonly Viaje[] => {
    if (suceso.manera === 'puntos') return [];
    if (suceso.tipo === 'imagen' && suceso.entra !== null) {
      return [{ desde: 'nivel', hacia: `memoria/1-${GUARDADAS - 1}`, que: `${FILAS} números` }];
    }
    return [];
  });
}

/** El corro: ocho grupos en un cuadrado de 100 por 100, con el 0 arriba y en el sentido de las agujas. */
import { GRUPOS } from '#dominio/instrumentos/ins-sonda-por-grupos/corro.ts';

/** Lo que mide un grupo, y el radio que lo deja tocando el borde. */
export const LADO = 16;
const RADIO = (100 - LADO) / 2;
/** El blanco que queda entre un grupo y las flechas que salen o llegan. */
const BLANCO = 1.5;
/** Por debajo de esto, una cuerda es tan corta que lo que lleva escrito la taparía. */
const CORTA = 40;

export interface Punto {
  readonly x: number;
  readonly y: number;
}

const redondo = (numero: number): number => Math.round(numero * 100) / 100;

export function sitioDe(grupo: number): Punto {
  const angulo = (2 * Math.PI * grupo) / GRUPOS - Math.PI / 2;
  return { x: redondo(50 + RADIO * Math.cos(angulo)), y: redondo(50 + RADIO * Math.sin(angulo)) };
}

export interface Cuerda {
  readonly de: number;
  readonly a: number;
  readonly traza: string;
  readonly punta: Punto;
  /** Hacia dónde mira la punta, desde la derecha y en el sentido de las agujas. */
  readonly grados: number;
  /** Dónde va escrito cuántos se salta: en medio o, si es muy corta, a su lado y hacia dentro del corro. */
  readonly letrero: Punto;
}

export function cuerda(de: number, a: number): Cuerda {
  const [desde, hasta] = [sitioDe(de), sitioDe(a)];
  const [dx, dy] = [hasta.x - desde.x, hasta.y - desde.y];
  const largo = Math.hypot(dx, dy);
  const en = (lejos: number): Punto => ({
    x: redondo(desde.x + (dx * lejos) / largo),
    y: redondo(desde.y + (dy * lejos) / largo),
  });
  // Lo que hay del centro de un cuadrado a su borde, yendo en esa dirección.
  const fuera = ((LADO / 2 + BLANCO) * largo) / Math.max(Math.abs(dx), Math.abs(dy));
  const [sale, llega, medio] = [en(fuera), en(largo - fuera), en(largo / 2)];
  const dentro = largo < CORTA ? 0.2 : 0;
  return {
    ...{ de, a, punta: llega, grados: redondo((Math.atan2(dy, dx) * 180) / Math.PI) },
    traza: `M${sale.x} ${sale.y}L${llega.x} ${llega.y}`,
    letrero: {
      x: redondo(medio.x + (50 - medio.x) * dentro),
      y: redondo(medio.y + (50 - medio.y) * dentro),
    },
  };
}

/** Los saltos de un camino, en orden. */
export const cuerdasDe = (camino: readonly number[]): readonly Cuerda[] =>
  camino.slice(1).map((a, lugar) => cuerda(camino[lugar] ?? a, a));

/** El color de cada tono de la tabla, y si encima se lee mejor un número negro o uno blanco. */
import type { Color } from '#dominio/instrumentos/ins-paleta-y-ciclo-de-color/paisaje.ts';

/** Claridad, y las dos coordenadas de color de OKLab. */
type Oklab = readonly [claridad: number, a: number, b: number];

const enOklab = (claridad: number, viveza: number, angulo: number): Oklab => {
  const giro = (angulo * Math.PI) / 180;
  return [claridad, viveza * Math.cos(giro), viveza * Math.sin(giro)];
};

const NEGRO = enOklab(0, 0, 0);

/** Los ocho del agua, del más oscuro al más claro, y después nieve, roca, orilla, ventana, cielo, estrella, luna y árboles. */
const TONOS: readonly Oklab[] = [
  ...Array.from({ length: 8 }, (_, tono) => enOklab(0.36 + tono * 0.08, 0.13 - tono * 0.012, 245)),
  enOklab(0.96, 0.01, 240),
  enOklab(0.5, 0.03, 60),
  enOklab(0.72, 0.09, 95),
  enOklab(0.86, 0.16, 85),
  enOklab(0.27, 0.07, 280),
  enOklab(0.93, 0.05, 100),
  enOklab(0.9, 0.06, 95),
  enOklab(0.4, 0.08, 150),
];

const ROJO = enOklab(0.55, 0.21, 27);
/** La parte de rojo que lleva cada nivel. */
const POR_NIVEL = 0.24;
/** Por encima de esta claridad contrasta más el negro que el blanco. */
const CLARO = 0.57;

export interface Pintura {
  readonly fondo: string;
  readonly letra: 'black' | 'white';
}

const cifra = (valor: number): string => String(Number(valor.toFixed(4)));

export function pinturaDe({ tono, rojo }: Color): Pintura {
  const suyo = TONOS[tono] ?? NEGRO;
  const parte = rojo * POR_NIVEL;
  const mezcla = (cual: 0 | 1 | 2): number => suyo[cual] * (1 - parte) + ROJO[cual] * parte;
  const claridad = mezcla(0);
  return {
    fondo: `oklab(${cifra(claridad)} ${cifra(mezcla(1))} ${cifra(mezcla(2))})`,
    letra: claridad >= CLARO ? 'black' : 'white',
  };
}

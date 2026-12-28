/**
 * Una imagen hecha con cuentas: cada píxel es una bolita del material que más se parece a su color. Con los materiales
 * del libro no hay azules ni morados de verdad, así que el parecido es el que se puede.
 */
import type { Material, Solido, V3 } from '#dominio/montaje/montaje.ts';
import { leer, leerTres } from './fotograma.ts';
import type { Textura } from './fotograma.ts';

export interface Cuenta {
  readonly material: Material;
  readonly tono: number;
  /** De qué color se ve, de 0 a 1. */
  readonly color: V3;
}
const CUENTAS: readonly Cuenta[] = [
  { material: 'papel', tono: 0, color: [0.95, 0.93, 0.9] },
  { material: 'oxido', tono: 0, color: [0.78, 0.8, 0.84] },
  { material: 'oxido', tono: -0.6, color: [0.6, 0.63, 0.68] },
  { material: 'ceramica', tono: 0, color: [0.8, 0.75, 0.68] },
  { material: 'ceramica', tono: -0.6, color: [0.56, 0.52, 0.46] },
  { material: 'cobre', tono: 0.1, color: [0.87, 0.5, 0.4] },
  { material: 'cobre', tono: -0.5, color: [0.55, 0.22, 0.17] },
  { material: 'oro', tono: 0.1, color: [0.9, 0.82, 0.4] },
  { material: 'oro', tono: -0.5, color: [0.6, 0.55, 0.2] },
  { material: 'laca', tono: 1, color: [0.3, 0.75, 0.45] },
  { material: 'laca', tono: 0.1, color: [0.12, 0.4, 0.25] },
  { material: 'silicio', tono: 0.6, color: [0.45, 0.62, 0.92] },
  { material: 'silicio', tono: 0, color: [0.22, 0.36, 0.7] },
  { material: 'tungsteno', tono: 0.1, color: [0.62, 0.48, 0.72] },
  { material: 'plastico', tono: 0, color: [0.1, 0.1, 0.1] },
];
/** De blanco a negro. */
const GRISES: readonly Cuenta[] = [
  { material: 'papel', tono: 0, color: [0.94, 0.94, 0.94] },
  { material: 'oxido', tono: 0, color: [0.77, 0.77, 0.77] },
  { material: 'oxido', tono: -0.6, color: [0.6, 0.6, 0.6] },
  { material: 'tungsteno', tono: -0.2, color: [0.4, 0.4, 0.4] },
  { material: 'tungsteno', tono: -0.7, color: [0.24, 0.24, 0.24] },
  { material: 'plastico', tono: 0, color: [0.08, 0.08, 0.08] },
];
/** Lo que pasa del blanco da luz propia. */
const DESLUMBRA: Cuenta = { material: 'dato', tono: 0, color: [1, 1, 1] };

const cuadrado = (n: number): number => n * n;
function laMasParecida(cuentas: readonly Cuenta[], [r, g, b]: V3): Cuenta {
  const lejos = ({ color }: Cuenta): number =>
    cuadrado(r - color[0]) + cuadrado(g - color[1]) + cuadrado(b - color[2]);
  return cuentas.reduce((mejor, una) => (lejos(una) < lejos(mejor) ? una : mejor));
}

/** Qué cuenta le toca a cada píxel. */
export type Colorea = (textura: Textura, x: number, y: number) => Cuenta;

export const gris = (v: number): Cuenta => laMasParecida(GRISES, [v, v, v]);
export const deColor = (color: V3): Cuenta => laMasParecida(CUENTAS, color);
/** Un número por píxel, de lo que se pinta en negro a lo que se pinta en blanco. */
export const enGrises =
  (negro: number, blanco: number): Colorea =>
  (textura, x, y) =>
    gris((leer(textura, x, y) - negro) / (blanco - negro));

/** Los colores tal cual. Los de la foto son muy pálidos, y se avivan para que cada bola siga siendo la suya. */
export const enColores =
  (aviva = 1): Colorea =>
  (textura, x, y) =>
    laMasParecida(CUENTAS, avivado(leerTres(textura, x, y), aviva));

function avivado([r, g, b]: V3, cuanto: number): V3 {
  const medio = (r + g + b) / 3;
  return [medio + (r - medio) * cuanto, medio + (g - medio) * cuanto, medio + (b - medio) * cuanto];
}

/** La luz no tiene un máximo. Lo que pasa de `tope` deslumbra. */
export const enLuz =
  (tope: number): Colorea =>
  (textura, x, y) => {
    const [r, g, b] = leerTres(textura, x, y);
    if (Math.max(r, g, b) > tope) return DESLUMBRA;
    const pasa = (v: number): number => ((v * 1.6) / (1 + v * 1.6)) ** (1 / 2.2);
    return laMasParecida(CUENTAS, avivado([pasa(r), pasa(g), pasa(b)], 2));
  };

/** Dónde va la imagen: su centro, lo que mide a lo ancho y cómo está girada. */
export interface Sitio {
  readonly en: V3;
  readonly ancho: number;
  readonly giro: V3;
}

/** Una nube por cada clase de cuenta. Los puntos se calculan una vez y sirven para todos los estados. */
export function mosaico(
  id: string,
  pieza: string,
  textura: Textura,
  colorea: Colorea,
  { en, ancho, giro }: Sitio,
  encima: number,
): readonly Solido[] {
  const lado = ancho / textura.ancho;
  const porCuenta = new Map<Cuenta, number[]>();
  for (let y = 0; y < textura.alto; y += 1)
    for (let x = 0; x < textura.ancho; x += 1) {
      const cuenta = colorea(textura, x, y);
      const suyos = porCuenta.get(cuenta) ?? [];
      suyos.push((x + 0.5 - textura.ancho / 2) * lado, encima, (y + 0.5 - textura.alto / 2) * lado, 1);
      porCuenta.set(cuenta, suyos);
    }
  return [...porCuenta].map(([{ material, tono }, puntos]): Solido => ({
    id: `${id}/${material}${String(tono)}`,
    pieza,
    forma: 'nube',
    en,
    giro,
    material,
    tono,
    // Un poco más grandes que su hueco: así se tocan y no se ve el fondo.
    diametro: lado * 1.5,
    puntos: new Float32Array(puntos),
  }));
}

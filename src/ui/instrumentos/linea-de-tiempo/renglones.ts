/** Los renglones de una línea de tiempo: dónde se toca cada trozo y qué números lleva el eje en papel. */
import { zonasDe } from './tiempo.ts';
import type { Trecho } from './tiempo.ts';

/** Reparte la línea entera entre unos trechos que dejan huecos: la mitad de cada hueco, para cada vecino. */
export const repartirHuecos = (trechos: readonly Trecho[], hasta: number): readonly Trecho[] =>
  trechos.map((trecho, lugar) => {
    const antes = trechos[lugar - 1];
    const despues = trechos[lugar + 1];
    return {
      desde: antes === undefined ? 0 : (antes.hasta + trecho.desde) / 2,
      hasta: despues === undefined ? Math.max(hasta, trecho.hasta) : (trecho.hasta + despues.desde) / 2,
    };
  });

/** Dónde responde al dedo cada trecho de un renglón. */
export const zonasDelRenglon = (trechos: readonly Trecho[], hasta: number, dedo: number): readonly Trecho[] =>
  zonasDe(repartirHuecos(trechos, hasta), dedo);

/** Hasta dónde llega el dedo a cada lado de algo estrecho. */
export const alcance = (
  { desde, hasta }: Trecho,
  zona: Trecho,
): Readonly<Record<'--antes-de' | '--despues-de', number>> => ({
  '--antes-de': desde - zona.desde,
  '--despues-de': zona.hasta - hasta,
});

/** El ancho de la línea de tiempo en el papel más estrecho y lo que ocupa un número del eje, en píxeles. */
const PAPEL = 150;
const NUMERO = 28;

/** Cada cuánto hay un número en el eje impreso, donde el tiempo se encoge hasta que cabe entero. */
export const saltoEnPapel = (ventana: number): number =>
  [5, 10, 20, 50, 100, 200].find((salto) => (salto * PAPEL) / ventana >= NUMERO) ?? 500;

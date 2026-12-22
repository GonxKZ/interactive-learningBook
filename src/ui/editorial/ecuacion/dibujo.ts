/** Lo que se escribe al construir y se vuelve a escribir en el navegador cuando un símbolo se mueve. */
import { enCifras } from '#dominio/explicaciones/formula/cifras.ts';
import { alturaDe } from '#dominio/explicaciones/formula/perfil.ts';
import type { Escala, Perfil } from '#dominio/explicaciones/formula/perfil.ts';

/** Un valor con su unidad, si es que hay valor. */
export const conUnidad = (numero: number, unidad: string | null): string =>
  unidad === null || Number.isNaN(numero) ? enCifras(numero) : `${enCifras(numero)}\u00a0${unidad}`;

/**
 * Al lado de una tira hay poco sitio: si no caben los dos, la unidad baja de renglón, y un número largo se parte entre dos
 * grupos de cifras.
 */
export const partible = (escrito: string): string =>
  escrito.replace('\u00a0', ' ').replace(/\u202F/gu, '\u202F\u200B');
export const junto = (numero: number, unidad: string | null): string => partible(conUnidad(numero, unidad));

/** Un valor dentro de la fórmula: los negativos y las potencias de diez van entre paréntesis. */
export function enFormula(numero: number): string {
  const cifras = enCifras(numero);
  return /^−|×/u.test(cifras) ? `(${cifras})` : cifras;
}

export interface Curva {
  readonly linea: string;
  /** La línea, cerrada por abajo. */
  readonly relleno: string;
}

/** La respuesta del resultado a un símbolo, en un cuadro de 100 × 100. Donde no hay resultado, se corta. */
export function curvaDe({ recorrido, resultados, seDibuja }: Perfil, escala: Escala): Curva {
  if (!seDibuja) return { linea: '', relleno: '' };
  const tramos: string[][] = [[]];
  resultados.forEach((resultado, lugar) => {
    const altura = alturaDe(escala, resultado);
    if (altura === null) tramos.push([]);
    else {
      const x = (100 * lugar) / Math.max(1, recorrido.length - 1);
      tramos.at(-1)?.push(`${x.toFixed(2)} ${(100 - 100 * altura).toFixed(2)}`);
    }
  });
  const enteros = tramos.filter((tramo) => tramo.length > 1);
  const linea = enteros.map((tramo) => `M${tramo.join('L')}`).join('');
  const relleno = enteros
    .map((tramo) => {
      const [desde = '0'] = (tramo[0] ?? '').split(' ');
      const [hasta = '0'] = (tramo.at(-1) ?? '').split(' ');
      return `M${desde} 100L${tramo.join('L')}L${hasta} 100Z`;
    })
    .join('');
  return { linea, relleno };
}

/** Lo que se escribe al construir y se vuelve a escribir en el navegador cuando un símbolo se mueve. */
import type { Ecuacion, Simbolo, Unidad } from '#dominio/explicaciones/ecuacion.ts';
import { enCifras, enSuperindice, enSusCifras } from '#dominio/explicaciones/formula/cifras.ts';
import { alcanceDe, alturaDe } from '#dominio/explicaciones/formula/perfil.ts';
import type { Escala, Perfil, RayasDeAltura } from '#dominio/explicaciones/formula/perfil.ts';
import { decimalesDe } from '#dominio/explicaciones/formula/recorrido.ts';

/** La unidad que le toca a un número: «1 página» y «2 páginas». */
const laUnidad = (numero: number, unidad: Exclude<Unidad, null>): string =>
  typeof unidad === 'string' ? unidad : unidad[Math.abs(numero) === 1 ? 0 : 1];

const con = (cifras: string, numero: number, unidad: Unidad): string =>
  unidad === null || Number.isNaN(numero) ? cifras : `${cifras}\u00a0${laUnidad(numero, unidad)}`;

/** Un resultado con su unidad, si es que hay resultado. */
export const conUnidad = (numero: number, unidad: Unidad): string => con(enCifras(numero), numero, unidad);

type Escribible = Pick<Simbolo, 'paso' | 'unidad'>;
/** El valor de un símbolo, con todas sus cifras. */
export const valorConUnidad = (numero: number, { paso, unidad }: Escribible): string =>
  con(enSusCifras(numero, decimalesDe(paso)), numero, unidad);

/**
 * Al lado de una tira hay poco sitio: si no caben los dos, la unidad baja de renglón, y un número largo se parte entre dos
 * grupos de cifras.
 */
export const partible = (escrito: string): string =>
  escrito.replace('\u00a0', ' ').replace(/\u202F/gu, '\u202F\u200B');
export const junto = (numero: number, unidad: Unidad): string => partible(conUnidad(numero, unidad));

/**
 * El valor de un símbolo dentro de la fórmula. Los negativos y las potencias de diez van entre paréntesis, y también lo que
 * lleva un exponente si va con su unidad: «(1 V)²».
 */
export function enFormula(
  numero: number,
  simbolo: Pick<Simbolo, 'tex' | 'paso' | 'unidad'>,
  formula: Pick<Ecuacion, 'tex' | 'unidadesDentro'>,
): string {
  const conSuUnidad = formula.unidadesDentro === true && simbolo.unidad !== null;
  const escrito = conSuUnidad
    ? valorConUnidad(numero, simbolo)
    : enSusCifras(numero, decimalesDe(simbolo.paso));
  const elevado = conSuUnidad && formula.tex.includes(`${simbolo.tex}^`);
  return elevado || /^−|×/u.test(escrito) ? `(${escrito})` : escrito;
}

/** Lo que le pasa al resultado al llevar un símbolo de una punta a la otra: «P: de 11,2 a 112 000 W». */
export function deUnaPuntaAOtra(perfil: Perfil, unidad: Unidad): string {
  const { de, a, sinVolver } = alcanceDe(perfil);
  const [uno, otro] = [enCifras(de), conUnidad(a, unidad)];
  if (de === a) return `siempre ${otro}`;
  return sinVolver ? `de ${uno} a ${otro}` : `entre ${uno} y ${otro}`;
}

/** Lo que significa una raya de las curvas, si van de diez en diez. */
export const loQueDiceUnaRaya = ({ ordenes }: RayasDeAltura): string =>
  ordenes === 1
    ? 'diez veces más'
    : ordenes === 2
      ? 'cien veces más'
      : `10${enSuperindice(ordenes)} veces más`;

/** Las rayas de diez en diez, de lado a lado de la tira. */
export const rayasEnElDibujo = (rayas: RayasDeAltura | null): string =>
  (rayas?.alturas ?? []).map((altura) => `M0 ${(100 - 100 * altura).toFixed(2)}H100`).join('');

export interface Curva {
  readonly linea: string;
  /** La línea, cerrada por abajo. */
  readonly relleno: string;
}

/** Con tan pocos valores no hay camino entre uno y otro: cada uno es un escalón. */
const ESCALONES = 3;

/** La respuesta del resultado a un símbolo, en un cuadro de 100 × 100. Donde no hay resultado, se corta. */
export function curvaDe({ sitios, resultados, seDibuja }: Perfil, escala: Escala): Curva {
  if (!seDibuja) return { linea: '', relleno: '' };
  const tramos: string[][] = [[]];
  resultados.forEach((resultado, lugar) => {
    const altura = alturaDe(escala, resultado);
    if (altura === null) {
      tramos.push([]);
      return;
    }
    const sitio = sitios[lugar] ?? 0;
    const suyos =
      resultados.length > ESCALONES
        ? [sitio]
        : [((sitios[lugar - 1] ?? sitio) + sitio) / 2, (sitio + (sitios[lugar + 1] ?? sitio)) / 2];
    for (const x of suyos) tramos.at(-1)?.push(`${(100 * x).toFixed(2)} ${(100 - 100 * altura).toFixed(2)}`);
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

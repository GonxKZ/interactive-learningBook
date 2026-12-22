/**
 * Encuentra los enlaces que llaman a un capítulo por un título que no es el suyo.
 *
 * Pasa cuando el capítulo cambia de título después de que otro lo cite. El enlace sigue llevando al sitio, pero
 * el lector llega a una página que se llama de otra manera. Un enlace que cuenta con sus palabras de qué va el
 * capítulo está bien, y se distingue porque va en minúscula en mitad de la frase.
 */
import type { IdCapitulo } from '../compartido/identificadores.ts';

/** Un `<C>` tal como se lee. */
export interface EnlaceACapitulo {
  readonly capitulo: IdCapitulo;
  readonly texto: string;
  /** Falso si es lo primero de una frase, donde la mayúscula no dice nada. */
  readonly enMitadDeLaFrase: boolean;
  readonly linea: number;
}

/** Cómo se llama un capítulo, y cómo se llaman sus apartados. */
export interface Titulos {
  readonly titulo: string;
  readonly apartados: readonly string[];
}

const PRIMERA_PALABRA = /^[«"“¿¡(]*(\p{Lu}[\p{L}\p{N}]*)/u;

/** Sin punto final y con los espacios juntos: es lo que ve el lector. */
const limpio = (texto: string): string => texto.replace(/\s+/gu, ' ').trim().replace(/\.$/u, '');

/** Las palabras que la prosa del libro escribe en minúscula. Un nombre propio no está entre ellas. */
export function palabrasCorrientes(textos: Iterable<string>): ReadonlySet<string> {
  const palabras = new Set<string>();
  for (const texto of textos) {
    for (const [palabra] of texto.matchAll(/(?<![\p{L}\p{N}])\p{Ll}[\p{L}\p{N}]*/gu)) palabras.add(palabra);
  }
  return palabras;
}

/**
 * Los enlaces que parecen un título y no son el del capítulo. No cuentan el título hasta sus dos puntos, el de un
 * apartado, las siglas («DMA») ni los nombres propios («Meltdown»).
 */
export function titulosAjenos(
  enlaces: readonly EnlaceACapitulo[],
  titulosDe: (capitulo: IdCapitulo) => Titulos | null,
  esCorriente: (palabra: string) => boolean,
): readonly (EnlaceACapitulo & { readonly titulo: string })[] {
  return enlaces.flatMap((enlace) => {
    const primera = PRIMERA_PALABRA.exec(enlace.texto)?.[1];
    const suyos = titulosDe(enlace.capitulo);
    if (!enlace.enMitadDeLaFrase || primera === undefined || suyos === null) return [];
    const { titulo, apartados } = suyos;
    const valen = [titulo, titulo.split(':')[0] ?? titulo, ...apartados].map(limpio);
    if (valen.includes(limpio(enlace.texto)) || !esCorriente(primera.toLowerCase())) return [];
    return [{ ...enlace, titulo }];
  });
}

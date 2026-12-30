/**
 * Cómo se escriben los números en el libro: coma en los decimales, hasta cuatro cifras juntas y, desde
 * cinco, de tres en tres con un espacio fino que no se parte al final de la línea.
 */

/** Cuántas cifras se guardan. Sin nada, todas las que tenga el número, hasta veinte decimales. */
export type Redondeo = Pick<
  Intl.NumberFormatOptions,
  'maximumFractionDigits' | 'maximumSignificantDigits' | 'minimumFractionDigits'
>;

/** Lo que el español de `Intl` escribe de otra manera: puntos en los millares y un guion por signo menos. */
const COMO_EN_EL_LIBRO: Partial<Record<Intl.NumberFormatPartTypes, string>> = {
  group: '\u202F',
  minusSign: '−',
};

/** Prepara una manera de escribir números. Conviene prepararla una vez, fuera de lo que se repite. */
export function escritor(redondeo: Redondeo): (numero: number | bigint) => string {
  const formato = new Intl.NumberFormat('es-ES', { signDisplay: 'negative', ...redondeo });
  return (numero) => {
    if (typeof numero === 'number' && !Number.isFinite(numero)) {
      throw new RangeError(`No se puede escribir ${String(numero)} como un número`);
    }
    return formato
      .formatToParts(numero)
      .map(({ type, value }) => COMO_EN_EL_LIBRO[type] ?? value)
      .join('');
  };
}

export const numeroEscrito = escritor({ maximumFractionDigits: 20 });

/**
 * Lo contrario, para un entero que escribe una persona: con espacios entre los millares o sin ellos, y con el signo menos o
 * con un guion. `null` si no es un entero.
 */
export function enteroLeido(texto: string): bigint | null {
  const llano = texto.replaceAll(/\s/gu, '').replaceAll('−', '-');
  return /^[+-]?\d+$/u.test(llano) ? BigInt(llano) : null;
}

/** Un número dentro de una frase, tal como lo deja `numeroEscrito`. */
const NUMERO = /−?\d+(?:\u202F\d{3})*(?:,\d+)?/gu;

/**
 * Lo que hay escrito alrededor de los primeros números de una frase: lo que va delante de cada uno y lo que queda detrás
 * del último. «De 1071 y 462 a 21», con dos, da «De », « y » y « a 21».
 */
export function alrededorDeLosNumeros(frase: string, cuantos: number): readonly string[] {
  const numeros = [...frase.matchAll(NUMERO)].slice(0, cuantos);
  if (numeros.length < cuantos) throw new RangeError(`En «${frase}» no hay ${String(cuantos)} números`);
  const finales = [0, ...numeros.map(({ index, 0: numero }) => index + numero.length)];
  return finales.map((desde, i) => frase.slice(desde, numeros[i]?.index));
}

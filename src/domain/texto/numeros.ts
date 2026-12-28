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

/** La raya que va pegada a la letra de una señal negada: S̄, R̄, Q̄. */
const RAYA = '\u0304';

/**
 * El nombre de una señal, y si lleva raya encima. Esa raya la pone el estilo, con `data-negada`: la que trae la letra es
 * corta, y a tamaño pequeño Q y Q̄ parecían la misma.
 */
export const sinRaya = (nombre: string): { readonly letra: string; readonly negada: '' | undefined } =>
  nombre.endsWith(RAYA)
    ? { letra: nombre.slice(0, -RAYA.length), negada: '' }
    : { letra: nombre, negada: undefined };

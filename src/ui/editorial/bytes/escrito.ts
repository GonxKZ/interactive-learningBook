/**
 * El valor que recibe `<Bytes>`, como texto. Un número del MDX ya ha pasado por JavaScript: si es un entero que no cabe en los 53
 * bits de un `number`, ya no es el que se escribió, y se devuelve `null`.
 */
export function escritoDe(valor: string | number): string | null {
  if (typeof valor === 'string') return valor;
  if (Object.is(valor, -0)) return '−0';
  if (Number.isInteger(valor) && !Number.isSafeInteger(valor)) return null;
  return String(valor).replace('.', ',').replace('-', '−').replace('Infinity', 'infinito');
}

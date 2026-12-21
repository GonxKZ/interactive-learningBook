/** Cifras y fragmentos de texto como se escriben en el informe. */

/** Con coma decimal y un decimal como mucho: «12,5», «4». Los medios se redondean hacia fuera del cero. */
export function cifra(valor: number, decimales = 1): string {
  const escala = 10 ** decimales;
  const redondeado = (Math.sign(valor) * Math.round(Math.abs(valor) * escala)) / escala;
  return String(Object.is(redondeado, -0) ? 0 : redondeado).replace('.', ',');
}

/** Texto en una sola línea y, si es largo, cortado con «…». */
export function fragmento(texto: string, maximo = 40): string {
  const limpio = texto.replace(/\s+/gu, ' ').trim();
  return limpio.length <= maximo ? limpio : `${limpio.slice(0, maximo - 1)}…`;
}

/** Un color como se escribe en CSS: «#77a0ff». */
export function hexadecimal({
  r,
  g,
  b,
}: {
  readonly r: number;
  readonly g: number;
  readonly b: number;
}): string {
  return `#${[r, g, b].map((canal) => Math.round(canal).toString(16).padStart(2, '0')).join('')}`;
}

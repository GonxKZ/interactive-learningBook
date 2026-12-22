/**
 * Una serie medida: cuánto tarda algo según cuántos bytes mueve. Las mesas del laboratorio 12 no
 * inventan fórmulas para lo que se ha medido en esta máquina: unen cada par de medidas vecinas con una
 * recta, de modo que en los tamaños medidos dan exactamente lo medido.
 */
export interface Serie {
  /** Tamaños medidos, de menor a mayor. */
  readonly bytes: readonly number[];
  /** Nanosegundos medidos para cada tamaño. */
  readonly ns: readonly number[];
}

/**
 * Nanosegundos para `cantidad` bytes. Por debajo de la primera medida se queda en ella, porque mover
 * menos no cuesta menos que lo fijo; por encima de la última sigue la recta de las dos últimas.
 */
export function interpolar({ bytes, ns }: Serie, cantidad: number): number {
  const ultimo = bytes.length - 1;
  if (ultimo < 0) return 0;
  if (cantidad <= (bytes[0] ?? 0)) return ns[0] ?? 0;
  let derecha = bytes.findIndex((medido) => medido >= cantidad);
  if (derecha === -1) derecha = ultimo;
  const izquierda = Math.max(0, derecha - 1);
  const [x0, x1] = [bytes[izquierda] ?? 0, bytes[derecha] ?? 0];
  const [y0, y1] = [ns[izquierda] ?? 0, ns[derecha] ?? 0];
  if (x1 === x0) return y1;
  return y0 + ((y1 - y0) * (cantidad - x0)) / (x1 - x0);
}

/** Los cuadros del filtro y los puntos de las preguntas, juntos en un trazo por clase: son cientos, y no se tocan sueltos. */

/** Un cuadrado de lado `mide` centrado en la casilla que le toca, de izquierda a derecha y de arriba abajo. */
export const cuadros = (cuales: Iterable<number>, columnas: number, mide: number): string =>
  Array.from(cuales, (cual) => {
    const borde = (1 - mide) / 2;
    const [x, y] = [(cual % columnas) + borde, Math.floor(cual / columnas) + borde];
    return `M${String(x)} ${String(y)}h${String(mide)}v${String(mide)}h${String(-mide)}z`;
  }).join('');

export const hasta = (cuantos: number, desde = 0): readonly number[] =>
  Array.from({ length: Math.max(0, cuantos - desde) }, (_, i) => desde + i);

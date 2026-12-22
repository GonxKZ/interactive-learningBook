/**
 * El mínimo de viajes de un producto de matrices, en el orden que sea.
 *
 * La idea es de Hong y Kung (1981): mirar el trabajo por ratos. En un rato en el que se traen 2S números, los que
 * han llegado a estar en la mesa son 3S como mucho: los S que cupieran al empezar y los 2S traídos. Con `a` números
 * de A, `b` de B y `c` de C no se pueden hacer más de √(a·b·c) cuentas distintas (es la desigualdad de Loomis y
 * Whitney), y con a + b + c ≤ 3S eso da como mucho S·√S. Las n³ cuentas necesitan entonces al menos n³ / (S·√S)
 * ratos, y todos menos el último traen 2S números.
 */
export function minimoDeTraidos(lado: number, sitio: number): number {
  const porRatos = (2 * lado ** 3) / Math.sqrt(sitio) - 2 * sitio;
  // Y cada número de las tres matrices tiene que llegar una vez.
  return Math.max(porRatos, 3 * lado ** 2);
}

/** Los n² resultados hay que devolverlos todos. */
export const minimoDeDevueltos = (lado: number): number => lado ** 2;

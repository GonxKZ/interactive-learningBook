/**
 * Las filas de una tabla de tres entradas, como las esquinas de un cubo. Ir de una esquina a la de al lado cambia una
 * sola entrada, así que dos filas que se pueden juntar son los dos extremos de una arista.
 */
export type Punto = readonly [x: number, y: number];

/** Dónde cae cada esquina, en centésimas del sitio que tiene el cubo. La primera entrada va hacia el fondo. */
export function sitioDe(bits: string): Punto {
  const [fondo = 0, alto = 0, ancho = 0] = Array.from(bits, Number);
  return [66 * ancho + 34 * fondo, 100 - 70 * alto - 30 * fondo];
}

export const ESQUINAS = Array.from({ length: 8 }, (_, fila) => fila.toString(2).padStart(3, '0'));

const cambia = (bits: string, lugar: number): string =>
  `${bits.slice(0, lugar)}${bits[lugar] === '1' ? '0' : '1'}${bits.slice(lugar + 1)}`;

/** Las doce aristas, cada una con sus dos extremos. */
export const ARISTAS: readonly (readonly [string, string])[] = ESQUINAS.flatMap((esquina) =>
  [0, 1, 2].flatMap((lugar) => (esquina[lugar] === '0' ? [[esquina, cambia(esquina, lugar)] as const] : [])),
);

/** El contorno del cubo entero, dándole la vuelta. */
const CONTORNO = ['000', '001', '101', '111', '110', '010'];

/**
 * Las esquinas que cubre un producto de tres entradas, en el orden en el que se le da la vuelta. Sin entradas de más es
 * una esquina; con una, los extremos de una arista; con dos, una cara, y con tres, el cubo.
 */
export function esquinasDe(producto: string): readonly string[] {
  const libres = Array.from(producto).flatMap((pide, lugar) => (pide === '-' ? [lugar] : []));
  const primera = producto.replaceAll('-', '0');
  const [uno, otro, tercero] = libres;
  if (uno === undefined) return [primera];
  if (otro === undefined) return [primera, cambia(primera, uno)];
  if (tercero !== undefined) return CONTORNO;
  const enfrente = cambia(cambia(primera, uno), otro);
  return [primera, cambia(primera, uno), enfrente, cambia(primera, otro)];
}

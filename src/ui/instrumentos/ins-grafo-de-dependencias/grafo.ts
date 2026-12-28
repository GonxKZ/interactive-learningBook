/** Dónde va cada transacción en el grafo y por dónde pasan las flechas, en un cuadro de 100 × 100. */

type Punto = readonly [number, number];

/** Lo que mide el círculo de una transacción. En un teléfono son unos 24 píxeles de lado a lado. */
export const RADIO = 14;
/** Lo que se aparta una flecha de la recta. Así la de ida y la de vuelta no se pisan. */
const CURVA = 14;

/** Repartidas en un círculo, con la primera arriba. Si son dos, una al lado de otra. */
export function sitioDe(cuantas: number, tx: number): Punto {
  if (cuantas === 1) return [50, 50];
  if (cuantas === 2) return [tx === 1 ? 17 : 83, 50];
  const angulo = (2 * Math.PI * (tx - 1)) / cuantas - Math.PI / 2;
  return [50 + 35 * Math.cos(angulo), 50 + 35 * Math.sin(angulo)];
}

const escribir = ([x, y]: Punto): string => `${x.toFixed(1)} ${y.toFixed(1)}`;

/** Un punto a cierta distancia de otro, yendo hacia un tercero. */
function hacia([x, y]: Punto, [otroX, otroY]: Punto, cuanto: number): Punto {
  const largo = Math.hypot(otroX - x, otroY - y);
  return [x + ((otroX - x) * cuanto) / largo, y + ((otroY - y) * cuanto) / largo];
}

function trazado(cuantas: number, de: number, a: number): readonly [Punto, Punto, Punto] {
  const [sale, llega] = [sitioDe(cuantas, de), sitioDe(cuantas, a)];
  const medio: Punto = [(sale[0] + llega[0]) / 2, (sale[1] + llega[1]) / 2];
  const largo = Math.hypot(llega[0] - sale[0], llega[1] - sale[1]);
  const curva: Punto = [
    medio[0] + (2 * CURVA * (llega[1] - sale[1])) / largo,
    medio[1] - (2 * CURVA * (llega[0] - sale[0])) / largo,
  ];
  return [hacia(sale, curva, RADIO + 1.5), curva, hacia(llega, curva, RADIO + 2)];
}

export function flecha(cuantas: number, de: number, a: number): string {
  const [sale, curva, llega] = trazado(cuantas, de, a);
  return `M${escribir(sale)}Q${escribir(curva)} ${escribir(llega)}`;
}

/** Las dos rayas de la punta, a cada lado de por donde llega. */
export function punta(cuantas: number, de: number, a: number): string {
  const [, curva, llega] = trazado(cuantas, de, a);
  const [x, y] = hacia(llega, curva, 7);
  const [dx, dy] = [(y - llega[1]) * 0.5, (llega[0] - x) * 0.5];
  return `M${escribir([x + dx, y + dy])}L${escribir(llega)}L${escribir([x - dx, y - dy])}`;
}

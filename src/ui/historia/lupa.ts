/** Las cuentas de la lupa que recorre el testigo: dónde está, qué momentos coge y dónde va el nombre de cada uno. */

export interface Punto {
  readonly x: number;
  readonly y: number;
}

/** Un nombre de los que pasan junto al testigo: de qué momento es, a qué altura va su centro y cuánto se ve. */
export interface Colocado {
  readonly lugar: number;
  readonly y: number;
  /** De 0 a 1. Al salir por un extremo se apaga antes de pisar lo que hay encima o debajo. */
  readonly seVe: number;
}

const entre = (valor: number, minimo: number, maximo: number): number =>
  Math.min(maximo, Math.max(minimo, valor));

/** En cuántos píxeles se apaga un nombre que sale. */
const ASOMA = 10;

/** Los centros de unos renglones de altos distintos puestos uno detrás de otro, con aire entre ellos. */
export function centrosDe(altos: readonly number[], aire: number): readonly number[] {
  let borde = 0;
  return altos.map((alto) => {
    const centro = borde + alto / 2;
    borde += alto + aire;
    return centro;
  });
}

/**
 * Los nombres que caben en `alto` con la lupa en `donde`, que puede caer entre dos momentos. Hacia arriba, lo más
 * reciente. En las puntas de la historia la lista se para antes que la lupa: así no queda media página en blanco.
 */
export function colocar(
  altos: readonly number[],
  centros: readonly number[],
  donde: number,
  alto: number,
): readonly Colocado[] {
  const total = (centros.at(-1) ?? 0) + (altos.at(-1) ?? 0) / 2;
  const medio = total <= alto ? total / 2 : entre(alturaEn(centros, donde), alto / 2, total - alto / 2);
  return centros.flatMap((centro, lugar) => {
    const y = alto / 2 - (centro - medio);
    const suyo = altos[lugar] ?? 0;
    const margen = Math.min(y - suyo / 2, alto - y - suyo / 2);
    const seVe = entre(1 + margen / ASOMA, 0, 1);
    return seVe === 0 ? [] : [{ lugar, y, seVe }];
  });
}

/**
 * El momento que está más cerca de una altura. Si ese año pasaron varios, el de en medio: a sus lados quedan los
 * demás. `alturas` va del más antiguo, abajo, al más reciente.
 */
export function masCercano(alturas: readonly number[], y: number): number {
  let menor = Infinity;
  let iguales: number[] = [];
  for (const [lugar, altura] of alturas.entries()) {
    const lejos = Math.abs(altura - y);
    if (lejos < menor) {
      menor = lejos;
      iguales = [lugar];
    } else if (lejos === menor && altura === alturas[iguales[0] ?? 0]) iguales.push(lugar);
  }
  return iguales[Math.floor(iguales.length / 2)] ?? 0;
}

/** La altura de un lugar que puede caer entre dos momentos. */
export function alturaEn(alturas: readonly number[], donde: number): number {
  const antes = alturas[Math.floor(donde)] ?? 0;
  const despues = alturas[Math.ceil(donde)] ?? antes;
  return antes + (despues - antes) * (donde - Math.floor(donde));
}

const corto = (valor: number): string => String(Math.round(valor * 100) / 100);

/** Un hilo entre dos puntos. Si están casi en la misma vertical, se abre hacia un lado para no taparlos. */
export function hilo(desde: Punto, hacia: Punto, panza: number): string {
  const aLado = Math.abs(desde.x - hacia.x) < panza / 2 ? panza : 0;
  const tercio = (hacia.y - desde.y) / 3;
  return [
    `M${corto(desde.x)} ${corto(desde.y)}`,
    `C${corto(desde.x + aLado)} ${corto(desde.y + tercio)}`,
    `${corto(hacia.x + aLado)} ${corto(hacia.y - tercio)}`,
    `${corto(hacia.x)} ${corto(hacia.y)}`,
  ].join(' ');
}

/**
 * Las alturas a las que se escriben unos años para que no se pisen, lo más cerca posible de la suya. Llegan y salen
 * de arriba abajo.
 */
export function sinPisarse(alturas: readonly number[], alto: number, hasta: number): readonly number[] {
  const sitios: number[] = [];
  for (const altura of alturas) sitios.push(Math.max(altura, (sitios.at(-1) ?? -Infinity) + alto));
  for (let k = sitios.length - 1, techo = hasta; k >= 0; k -= 1) {
    sitios[k] = Math.min(sitios[k] ?? 0, techo);
    techo = (sitios[k] ?? 0) - alto;
  }
  return sitios;
}

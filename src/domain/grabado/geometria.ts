/** Geometría para grabar: de sólidos del montaje a caras vistas desde la cámara de la estampa. */
import {
  alReves,
  cruz,
  cuaternion,
  girar as girarCon,
  largo,
  punto,
  resta,
  unidad,
} from '../montaje/algebra.ts';
import { camaraDe, enElMontaje, proyectar as enElMarco } from '../montaje/camara.ts';
import type { Camara as CamaraDelMontaje } from '../montaje/camara.ts';
import type { Pose, V3 } from '../montaje/montaje.ts';

export type Punto = readonly [x: number, y: number];

export const mas = (a: V3, b: V3, k = 1): V3 => [a[0] + b[0] * k, a[1] + b[1] * k, a[2] + b[2] * k];
export { cruz, largo, punto, unidad };

/** Gira alrededor de x, de y y de z, en ese orden. En grados. */
export const girar = (p: V3, giro: V3 | undefined): V3 =>
  giro === undefined ? p : girarCon(p, cuaternion(giro));

/** Lo contrario de `girar`. */
export const sinGirar = (p: V3, giro: V3 | undefined): V3 =>
  giro === undefined ? p : girarCon(p, alReves(cuaternion(giro)));

/** La cámara del montaje, en puntos de la estampa. */
export interface Camara {
  readonly delMontaje: CamaraDelMontaje;
  readonly ojo: V3;
  /** Hacia quien mira. */
  readonly fuera: V3;
  readonly ancho: number;
  readonly alto: number;
}

export function camaraDeEstampa(pose: Pose, ancho: number, alto: number): Camara {
  const delMontaje = camaraDe(pose, { ancho, alto });
  return {
    delMontaje,
    ojo: delMontaje.ojo,
    fuera: mas([0, 0, 0], delMontaje.ejes.adelante, -1),
    ancho,
    alto,
  };
}

export function proyectar(c: Camara, p: V3): Punto {
  const { x, y } = enElMarco(c.delMontaje, p);
  return [x * c.ancho, y * c.alto];
}

/** Hacia dónde va, desde el ojo, el rayo que pasa por un punto de la estampa. */
export function rayo({ delMontaje: { ejes, semi }, ancho, alto }: Camara, [x, y]: Punto): V3 {
  const aUnLado = mas(ejes.adelante, ejes.derecha, (x / ancho - 0.5) * 2 * semi[0]);
  return mas(aUnLado, ejes.arriba, (0.5 - y / alto) * 2 * semi[1]);
}

/** Si está delante de quien mira. Lo que queda detrás del ojo se proyecta del revés. */
export const estaDelante = ({ ojo, fuera }: Camara, p: V3): boolean => punto(resta(p, ojo), fuera) < 0;

/** La misma dirección, vista por quien mira: derecha, arriba y hacia fuera. */
export const desdeElOjo = ({ delMontaje: { ejes }, fuera }: Camara, v: V3): V3 => [
  punto(v, ejes.derecha),
  punto(v, ejes.arriba),
  punto(v, fuera),
];
export const haciaElMundo = ({ delMontaje }: Camara, v: V3): V3 => enElMontaje(delMontaje.ejes, v);

/** Contorno convexo de un puñado de puntos. */
export function envolvente(puntos: readonly Punto[]): readonly Punto[] {
  const orden = [...puntos].sort((a, b) => a[0] - b[0] || a[1] - b[1]);
  const media = (lista: readonly Punto[]): Punto[] => {
    const pila: Punto[] = [];
    for (const p of lista) {
      for (;;) {
        const b = pila.at(-1);
        const a = pila.at(-2);
        if (a === undefined || b === undefined) break;
        if ((b[0] - a[0]) * (p[1] - a[1]) - (b[1] - a[1]) * (p[0] - a[0]) > 0) break;
        pila.pop();
      }
      pila.push(p);
    }
    pila.pop();
    return pila;
  };
  return [...media(orden), ...media(orden.reverse())];
}

/** Trozos de la recta a + t·(b − a), con t de 0 a 1, que quedan dentro de un polígono cualquiera. */
export function dentroDe(
  poligono: readonly Punto[],
  a: Punto,
  b: Punto,
): readonly (readonly [number, number])[] {
  const [dx, dy] = [b[0] - a[0], b[1] - a[1]];
  const cortes: number[] = [];
  poligono.forEach((p, i) => {
    const q = poligono[(i + 1) % poligono.length] ?? p;
    const lado = (r: Punto): number => dx * (r[1] - a[1]) - dy * (r[0] - a[0]);
    const [lp, lq] = [lado(p), lado(q)];
    if (lp > 0 === lq > 0) return;
    const k = lp / (lp - lq);
    const corte: Punto = [p[0] + (q[0] - p[0]) * k, p[1] + (q[1] - p[1]) * k];
    cortes.push(Math.abs(dx) > Math.abs(dy) ? (corte[0] - a[0]) / dx : (corte[1] - a[1]) / dy);
  });
  cortes.sort((x, y) => x - y);
  const tramos: [number, number][] = [];
  for (let i = 0; i + 1 < cortes.length; i += 2) {
    const [entra, sale] = [Math.max(0, cortes[i] ?? 0), Math.min(1, cortes[i + 1] ?? 0)];
    if (sale - entra > 1e-6) tramos.push([entra, sale]);
  }
  return tramos;
}

/** Si un punto cae dentro de un polígono cualquiera. */
export function estaDentro(poligono: readonly Punto[], [x, y]: Punto): boolean {
  let dentro = false;
  poligono.forEach((p, i) => {
    const q = poligono[(i + 1) % poligono.length] ?? p;
    if (p[1] > y !== q[1] > y && x < p[0] + ((q[0] - p[0]) * (y - p[1])) / (q[1] - p[1])) dentro = !dentro;
  });
  return dentro;
}

export function area(poligono: readonly Punto[]): number {
  let total = 0;
  poligono.forEach((p, i) => {
    const q = poligono[(i + 1) % poligono.length] ?? p;
    total += p[0] * q[1] - q[0] * p[1];
  });
  return total / 2;
}

/**
 * Lo que queda de un polígono convexo dentro de otro. Al partir una hoja con huecos salen triángulos que son una raya, y
 * dentro de una raya no cabe nada.
 */
export function recortar(sujeto: readonly Punto[], ventana: readonly Punto[]): readonly Punto[] {
  const giro = Math.sign(area(ventana));
  if (giro === 0) return [];
  let salida = [...sujeto];
  ventana.forEach((p, i) => {
    const q = ventana[(i + 1) % ventana.length] ?? p;
    const lado = (r: Punto): number => ((q[0] - p[0]) * (r[1] - p[1]) - (q[1] - p[1]) * (r[0] - p[0])) * giro;
    const entrada = salida;
    salida = [];
    entrada.forEach((a, k) => {
      const b = entrada[(k + 1) % entrada.length] ?? a;
      const [la, lb] = [lado(a), lado(b)];
      if (la >= 0) salida.push(a);
      if (la >= 0 === lb >= 0) return;
      const t = la / (la - lb);
      salida.push([a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t]);
    });
  });
  return salida;
}

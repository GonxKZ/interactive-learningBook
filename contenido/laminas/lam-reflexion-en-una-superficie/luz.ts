/** Las cuentas del brillo, las mismas que hace el programa del capítulo (`ejemplos/luz-y-materiales/material/luz.hpp`). */
import { punto, repartida, suma, unidad } from '#dominio/montaje/algebra.ts';
import type { V3 } from '#dominio/montaje/montaje.ts';

/** Cuántos espejitos miran hacia h. Con `a` = rugosidad². */
const espejos = (nh: number, a: number): number => a ** 2 / (Math.PI * (nh ** 2 * (a ** 2 - 1) + 1) ** 2);
/** Qué parte de ellos se ve desde una dirección, sin que otro la tape. */
const vistos = (nx: number, a: number): number =>
  (2 * nx) / (nx + Math.sqrt(a ** 2 + (1 - a ** 2) * nx ** 2));
/** Qué parte de la luz refleja cada uno. `f0` es la que refleja de frente. */
export const fresnel = (vh: number, f0: number): number => f0 + (1 - f0) * (1 - vh) ** 5;

/** `n` es la normal, `l` va hacia la luz y `v` hacia los ojos. */
export function brillo(n: V3, l: V3, v: V3, rugosidad: number, f0: number): number {
  const [nl, nv] = [punto(n, l), punto(n, v)];
  if (nl <= 0 || nv <= 0) return 0;
  const h = unidad(suma(l, v));
  const a = rugosidad ** 2;
  return (espejos(punto(n, h), a) * vistos(nl, a) * vistos(nv, a) * fresnel(punto(v, h), f0)) / (4 * nl * nv);
}

/** Direcciones repartidas por igual en la media esfera de encima. */
export const enLaMediaEsfera = (cuantas: number): readonly V3[] =>
  Array.from({ length: cuantas }, (_, i): V3 => {
    const y = 1 - (i + 0.5) / cuantas;
    const vuelta = i * Math.PI * (3 - Math.sqrt(5));
    const radio = Math.sqrt(1 - y ** 2);
    return [radio * Math.cos(vuelta), y, radio * Math.sin(vuelta)];
  });

/** Hacia dónde mira el espejito número `i` de una superficie con esa rugosidad. */
export function espejito(i: number, rugosidad: number): V3 {
  const [u, w] = repartida(i);
  // La inclinación sale de repartir los espejitos como dice `espejos`.
  const tuerce = Math.atan(rugosidad ** 2 * Math.sqrt(u / (1 - u)));
  return [
    Math.sin(tuerce) * Math.cos(2 * Math.PI * w),
    Math.cos(tuerce),
    Math.sin(tuerce) * Math.sin(2 * Math.PI * w),
  ];
}

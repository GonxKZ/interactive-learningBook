/** Lo justo de álgebra para una cámara y una luz. Matrices por columnas, como las pide WebGL. */
import type { V3 } from './montaje.ts';

export const suma = (a: V3, b: V3): V3 => [a[0] + b[0], a[1] + b[1], a[2] + b[2]];
export const resta = (a: V3, b: V3): V3 => [a[0] - b[0], a[1] - b[1], a[2] - b[2]];
export const por = (a: V3, k: number): V3 => [a[0] * k, a[1] * k, a[2] * k];
export const punto = (a: V3, b: V3): number => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
export const cruz = (a: V3, b: V3): V3 => [
  a[1] * b[2] - a[2] * b[1],
  a[2] * b[0] - a[0] * b[2],
  a[0] * b[1] - a[1] * b[0],
];
export const largo = (a: V3): number => Math.hypot(a[0], a[1], a[2]);
export const unidad = (a: V3): V3 => por(a, 1 / (largo(a) || 1));
export const mezcla = (a: number, b: number, t: number): number => a + (b - a) * t;
export const mezclaV = (a: V3, b: V3, t: number): V3 => [
  mezcla(a[0], b[0], t),
  mezcla(a[1], b[1], t),
  mezcla(a[2], b[2], t),
];
export const limitar = (x: number, minimo = 0, maximo = 1): number => Math.min(maximo, Math.max(minimo, x));
export const suave = (a: number, b: number, x: number): number => {
  const t = limitar((x - a) / (b - a));
  return t * t * (3 - 2 * t);
};

/** Ejes de una cámara que mira hacia `adelante`. */
export interface Ejes {
  readonly derecha: V3;
  readonly arriba: V3;
  readonly adelante: V3;
}

export function ejesHacia(adelante: V3): Ejes {
  const f = unidad(adelante);
  const referencia: V3 = Math.abs(f[1]) > 0.999 ? [0, 0, -1] : [0, 1, 0];
  const derecha = unidad(cruz(f, referencia));
  return { derecha, arriba: cruz(derecha, f), adelante: f };
}

/** Giro de mundo a cámara. Sin traslación: el ojo está siempre en el origen. */
export function vista({ derecha, arriba, adelante }: Ejes): Float32Array<ArrayBuffer> {
  return new Float32Array([
    derecha[0],
    arriba[0],
    -adelante[0],
    0,
    derecha[1],
    arriba[1],
    -adelante[1],
    0,
    derecha[2],
    arriba[2],
    -adelante[2],
    0,
    0,
    0,
    0,
    1,
  ]);
}

/** `semi`, tangentes de medio campo; `desvio`, cuánto se aparta el centro, en medias pantallas. */
export function perspectiva(
  [semiX, semiY]: readonly [number, number],
  cerca: number,
  lejos: number,
  [desvioX, desvioY]: readonly [number, number] = [0, 0],
): Float32Array<ArrayBuffer> {
  return new Float32Array([
    1 / semiX,
    0,
    0,
    0,
    0,
    1 / semiY,
    0,
    0,
    -desvioX,
    -desvioY,
    (lejos + cerca) / (cerca - lejos),
    -1,
    0,
    0,
    (2 * lejos * cerca) / (cerca - lejos),
    0,
  ]);
}

/** Proyección ortográfica de una luz que mira a `centro` desde `direccion`, con el radio que abarca. */
export function luz(direccion: V3, centro: V3, radio: number, fondo: number): Float32Array<ArrayBuffer> {
  const { derecha: d, arriba: a, adelante: f } = ejesHacia(por(direccion, -1));
  const s = 1 / radio;
  const p = -1 / fondo;
  return new Float32Array([
    d[0] * s,
    a[0] * s,
    -f[0] * p,
    0,
    d[1] * s,
    a[1] * s,
    -f[1] * p,
    0,
    d[2] * s,
    a[2] * s,
    -f[2] * p,
    0,
    -punto(d, centro) * s,
    -punto(a, centro) * s,
    punto(f, centro) * p,
    1,
  ]);
}

export function producto(a: Float32Array, b: Float32Array): Float32Array<ArrayBuffer> {
  const salida = new Float32Array(16);
  for (let columna = 0; columna < 4; columna += 1) {
    for (let fila = 0; fila < 4; fila += 1) {
      let total = 0;
      for (let k = 0; k < 4; k += 1) total += (a[k * 4 + fila] ?? 0) * (b[columna * 4 + k] ?? 0);
      salida[columna * 4 + fila] = total;
    }
  }
  return salida;
}

/** Cuaternión de tres giros en grados: primero x, luego y, luego z. */
export function cuaternion([x, y, z]: V3): readonly [number, number, number, number] {
  const mitad = Math.PI / 360;
  const [cx, sx] = [Math.cos(x * mitad), Math.sin(x * mitad)];
  const [cy, sy] = [Math.cos(y * mitad), Math.sin(y * mitad)];
  const [cz, sz] = [Math.cos(z * mitad), Math.sin(z * mitad)];
  return [
    sx * cy * cz - cx * sy * sz,
    cx * sy * cz + sx * cy * sz,
    cx * cy * sz - sx * sy * cz,
    cx * cy * cz + sx * sy * sz,
  ];
}

export type Cuaternion = readonly [number, number, number, number];

/** Primero `b` y después `a`. */
export const encadenar = ([ax, ay, az, aw]: Cuaternion, [bx, by, bz, bw]: Cuaternion): Cuaternion => [
  aw * bx + ax * bw + ay * bz - az * by,
  aw * by - ax * bz + ay * bw + az * bx,
  aw * bz + ax * by - ay * bx + az * bw,
  aw * bw - ax * bx - ay * by - az * bz,
];
export const alReves = ([x, y, z, w]: Cuaternion): Cuaternion => [-x, -y, -z, w];

export function girar(v: V3, [x, y, z, w]: readonly [number, number, number, number]): V3 {
  const q: V3 = [x, y, z];
  return suma(v, por(cruz(q, suma(cruz(q, v), por(v, w))), 2));
}

/** Sucesión de Kronecker de dos dimensiones: reparte los puntos sin repetir ni amontonar. */
export const repartida = (n: number): readonly [number, number] => [
  (0.5 + n * 0.7548776662466927) % 1,
  (0.5 + n * 0.5698402909980532) % 1,
];

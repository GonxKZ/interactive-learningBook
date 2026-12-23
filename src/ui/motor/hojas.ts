/** La malla de una hoja de papel recortada y doblada. La geometría está en `src/domain/papel/doblar.ts`. */
import type { Hoja, V3 } from '#dominio/montaje/montaje.ts';
import { doblar } from '#dominio/papel/doblar.ts';
import type { Pano } from '#dominio/papel/doblar.ts';
import type { Malla } from './mallas.ts';

/** Con índices de 16 bits caben 65.536 vértices: un recorte de papel se queda en unos miles. */
export function mallaDeHoja(hoja: Hoja, grosor: number): Malla {
  const { haz, enves, canto, letreros } = doblar(hoja, grosor);
  const vertices: number[] = [];
  const indices: number[] = [];
  const poner = ({ esquinas, normal }: Pano): void => {
    const primero = vertices.length / 7;
    for (const p of esquinas) vertices.push(...p, 0, ...normal);
    const [a, b, c] = esquinas;
    if (a === undefined || b === undefined || c === undefined) return;
    const deFrente = haciaFuera(a, b, c, normal);
    for (let i = 1; i < esquinas.length - 1; i += 1) {
      if (deFrente) indices.push(primero, primero + i, primero + i + 1);
      else indices.push(primero, primero + i + 1, primero + i);
    }
  };
  haz.forEach(poner);
  enves.forEach(poner);
  canto.forEach(poner);
  return { vertices: new Float32Array(vertices), indices: new Uint16Array(indices), letreros };
}

function haciaFuera(a: V3, b: V3, c: V3, n: V3): boolean {
  const [ux, uy, uz] = [b[0] - a[0], b[1] - a[1], b[2] - a[2]];
  const [vx, vy, vz] = [c[0] - a[0], c[1] - a[1], c[2] - a[2]];
  return (uy * vz - uz * vy) * n[0] + (uz * vx - ux * vz) * n[1] + (ux * vy - uy * vx) * n[2] > 0;
}

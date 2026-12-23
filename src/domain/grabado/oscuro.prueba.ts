/** En oscuro la línea es la luz: las caras más claras son las que más líneas llevan, las mismas que les pone el motor. */
import { describe, expect, it } from 'vitest';
import type { Pose, Solido, V3 } from '../montaje/montaje.ts';
import { MATERIALES } from '../montaje/montaje.ts';
import { area, camaraDeEstampa, desdeElOjo, proyectar } from './geometria.ts';
import { grabar } from './grabar.ts';
import { TINTAS, tonoDeLuz, tonoFinal } from './rayado.ts';

const [ANCHO, ALTO] = [560, 420];
/** Lo que mide de ancho cada línea en oscuro, como en la hoja de estilos y en el motor. */
const enOscuro = (tono: number, separacion: number): number =>
  Math.min(0.42, Math.max(0.015, 0.4 - tono * 0.62)) * separacion;

const poses = [
  [-25, 35],
  [30, 20],
  [-60, 60],
].map(([grados = 0, altura = 0]): Pose => ({ mira: [0, 0, 0], distancia: 26, grados, altura }));

describe.each(MATERIALES)('la cara de arriba de una losa de %s', (material) => {
  it.each(poses)(
    'en oscuro lleva la tinta que le toca, vista a $grados grados y $altura de altura',
    (pose) => {
      // Sin apenas canto: lo que se raya es su cara de arriba.
      const losa: Solido = { id: 'losa', forma: 'caja', en: [0, 0, 0], mide: [12, 0.01, 12], material };
      const { svg } = grabar(
        { metros: 1, pose, solidos: [losa] },
        { ancho: ANCHO, alto: ALTO, titulo: 'losa' },
      );
      const c = camaraDeEstampa(pose, ANCHO, ALTO);
      const tono = tonoFinal(tonoDeLuz(desdeElOjo(c, [0, 1, 0])), TINTAS[material]);
      let tinta = 0;
      for (const [, t, s, d = ''] of svg.matchAll(
        /<path class="r" style="--t:([\d.]+);--s:([\d.]+)" d="([^"]+)"/gu,
      ))
        for (const [, x, y] of d.matchAll(/l(-?\d+) ?(-?\d+)/gu))
          tinta += Math.hypot(Number(x) / 10, Number(y) / 10) * enOscuro(Number(t), Number(s));
      const esquinas: readonly V3[] = [
        [-6, 0.01, -6],
        [6, 0.01, -6],
        [6, 0.01, 6],
        [-6, 0.01, 6],
      ];
      const cubre = tinta / Math.abs(area(esquinas.map((p) => proyectar(c, p))));
      // El papel de cara a la luz va limpio en los dos temas.
      const pide = tono < 0.01 ? 0 : 0.4 - tono * 0.62;
      expect(cubre, `tono ${tono.toFixed(3)}`).toBeGreaterThan(pide * 0.75);
      expect(cubre, `tono ${tono.toFixed(3)}`).toBeLessThan(pide * 1.15 + 0.02);
    },
  );
});

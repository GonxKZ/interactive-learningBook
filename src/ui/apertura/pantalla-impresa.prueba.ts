import { describe, expect, it } from 'vitest';

import { cristal, LAMINAS } from './lamina.ts';
import { esquinasDelCristal, loQueSeVe } from './pantalla-impresa.ts';
import { cuadro, DE_FRENTE, LAMINA, LAMINA_DE_PIE, NIVEL, rodar, T } from './pelicula.ts';

const instantes = (desde: number, hasta: number): readonly number[] =>
  Array.from({ length: Math.round((hasta - desde) * 40) + 1 }, (_, i) => desde + i / 40);

describe('la pantalla impresa', () => {
  it('en reposo cae donde el cristal del grabado', () => {
    for (const cual of ['ancha', 'de-pie'] as const) {
      const { mirada, ancho, alto } = LAMINAS[cual];
      const esquinas = esquinasDelCristal(mirada, { ancho, alto });
      expect(esquinas).not.toBeNull();
      for (const [i, [x, y]] of cristal(LAMINAS[cual]).entries()) {
        expect(esquinas?.[i]?.[0]).toBeCloseTo(x, 6);
        expect(esquinas?.[i]?.[1]).toBeCloseTo(y, 6);
      }
    }
  });

  it('mientras se ve, nada tapa la pantalla y no está del revés', () => {
    for (const [lamina, ancho, alto] of [
      [LAMINA, 1300, 605],
      [LAMINA_DE_PIE, 420, 672],
    ] as const) {
      const enSuMarco = rodar({ lamina, aspecto: ancho / alto });
      for (const t of [...instantes(0, 1.2), ...instantes(T.sube, T.fin)]) {
        const { camara, materia } = enSuMarco(t);
        if (loQueSeVe(materia) === 0) continue;
        const esquinas = esquinasDelCristal(camara, { ancho, alto });
        expect(esquinas, `en el segundo ${t}`).not.toBeNull();
        if (esquinas === null) return;
        const [a, b, , d] = esquinas;
        expect((b[0] - a[0]) * (d[1] - a[1]) - (b[1] - a[1]) * (d[0] - a[0])).toBeGreaterThan(0);
      }
    }
  });

  it('desde dentro de la caja, o desde detrás, no se pone', () => {
    const marco = { ancho: 1300, alto: 605 };
    expect(esquinasDelCristal(DE_FRENTE, marco)).toBeNull();
    const mirada = { nivel: NIVEL.ordenador, distancia: 60, altura: 20 };
    expect(esquinasDelCristal({ ...mirada, mira: [0, 30, 0], grados: 0 }, marco)).not.toBeNull();
    // Dándole la espalda, y mirando su trasera.
    expect(esquinasDelCristal({ ...mirada, mira: [0, 30, -90], grados: 0 }, marco)).toBeNull();
    expect(esquinasDelCristal({ ...mirada, mira: [0, 30, 0], grados: 170 }, marco)).toBeNull();
  });

  it('se ha ido antes de que la cámara se acerque', () => {
    expect(loQueSeVe(cuadro(0).materia)).toBe(1);
    expect(loQueSeVe(cuadro(0.7).materia)).toBe(0);
    expect(loQueSeVe(cuadro(T.sube).materia)).toBe(0);
    expect(loQueSeVe(cuadro(T.fin).materia)).toBe(1);
  });
});

import { describe, expect, it } from 'vitest';
import { guion } from '#contenido/laminas/lam-organizacion-de-la-dram/guion.ts';
import lamina from '#contenido/laminas/lam-organizacion-de-la-dram/lamina.ts';
import { RELATOS } from '#contenido/laminas/lam-organizacion-de-la-dram/relatos.ts';
import { niveles } from '#dominio/montaje/montaje.ts';

const alto = niveles(guion.montajeEn(0));

describe('el guion de la lámina de la DRAM', () => {
  it('todo lo que se puede tocar en el dibujo tiene su parada, y toda parada está en el dibujo', () => {
    const dibujadas = new Set(
      niveles(guion.montajeEn(guion.paradas.length - 1)).flatMap(({ solidos }) =>
        solidos.map(({ pieza }) => pieza),
      ),
    );
    expect(new Set(guion.paradas.map(({ pieza }) => pieza))).toEqual(dibujadas);
  });

  it('se baja sin volver a subir, y cada parada mira algo que está en su nivel', () => {
    guion.paradas.forEach(({ nivel, pieza, ancla }, i) => {
      expect(nivel).toBeGreaterThanOrEqual(guion.paradas[i - 1]?.nivel ?? 0);
      expect([pieza, ancla === undefined]).toEqual([pieza, false]);
      const solidos = niveles(guion.montajeEn(i))[nivel]?.solidos ?? [];
      expect([pieza, solidos.some((solido) => solido.pieza === pieza)]).toEqual([pieza, true]);
    });
  });

  it('las piezas que no se dibujan se cuentan mirando una que sí', () => {
    const conParada = new Set(guion.paradas.map(({ pieza }) => pieza));
    for (const { id } of lamina.piezas) {
      expect([id, conParada.has(RELATOS[id]?.seVeEn ?? id)]).toEqual([id, true]);
      if (conParada.has(id)) expect(RELATOS[id]?.seVeEn).toBeUndefined();
    }
  });

  it('cada caso pasa por las piezas de su recorrido, y en cada paso devuelve los mismos sólidos', () => {
    for (const { id, pasos } of lamina.recorridos) {
      if (id === 'bajar') continue;
      const caso = guion.casos[id];
      expect(caso?.paradas.map(({ pieza }) => pieza)).toEqual(pasos.map(({ pieza }) => pieza));
      expect(caso?.montajeEn(1)).toBe(caso?.montajeEn(1));
      expect(niveles(caso?.montajeEn(0.5) ?? guion.montajeEn(0))).toHaveLength(alto.length);
    }
  });
});

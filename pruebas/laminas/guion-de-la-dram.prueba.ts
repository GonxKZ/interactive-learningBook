import { describe, expect, it } from 'vitest';
import { guion } from '#contenido/laminas/lam-organizacion-de-la-dram/guion.ts';
import lamina from '#contenido/laminas/lam-organizacion-de-la-dram/lamina.ts';
import { RELATOS } from '#contenido/laminas/lam-organizacion-de-la-dram/relatos.ts';
import { largo, mezclaV, por, resta, suma } from '#dominio/montaje/algebra.ts';
import { cuerposDe } from '#dominio/grabado/cuerpos.ts';
import { apartado, turnosDe } from '#dominio/montaje/despiece.ts';
import { niveles } from '#dominio/montaje/montaje.ts';
import type { Solido, V3 } from '#dominio/montaje/montaje.ts';

/** Lo que le falta a un punto para tocar un sólido, contando todas sus copias. */
function hasta(solido: Solido, p: V3): number {
  const { cuantas, paso }: { cuantas: V3; paso: V3 } = solido.copias ?? {
    cuantas: [1, 1, 1],
    paso: [1, 1, 1],
  };
  // De una fila de cosas iguales, la más cercana.
  const copia = (eje: 0 | 1 | 2): number => {
    const cual = Math.round((p[eje] - solido.en[eje]) / paso[eje]);
    return Math.min(cuantas[eje] - 1, Math.max(0, cual)) * paso[eje];
  };
  const q = resta(p, suma(solido.en, [copia(0), copia(1), copia(2)]));
  if (solido.forma === 'hilo') {
    const { hasta: fin, radio, arco = 0 } = solido;
    const enElHilo = Array.from({ length: 41 }, (_, i) =>
      suma(mezclaV([0, 0, 0], resta(fin, solido.en), i / 40), [0, arco * 4 * (i / 40) * (1 - i / 40), 0]),
    );
    return Math.min(...enElHilo.map((r) => largo(resta(q, r)))) - radio;
  }
  if ('mide' in solido) {
    const { mide } = solido;
    return fueraDe([-mide[0] / 2, 0, -mide[2] / 2], [mide[0] / 2, mide[1], mide[2] / 2], q);
  }
  const esquinas = cuerposDe(solido).flatMap(({ vertices }) => vertices);
  const extremo = (cual: (...n: number[]) => number): V3 => [
    cual(...esquinas.map(([x]) => x)),
    cual(...esquinas.map(([, y]) => y)),
    cual(...esquinas.map(([, , z]) => z)),
  ];
  return fueraDe(extremo(Math.min), extremo(Math.max), p);
}

/** Lo que le falta a un punto para entrar en una caja. */
const fueraDe = (desde: V3, hasta: V3, p: V3): number =>
  Math.hypot(
    Math.max(0, desde[0] - p[0], p[0] - hasta[0]),
    Math.max(0, desde[1] - p[1], p[1] - hasta[1]),
    Math.max(0, desde[2] - p[2], p[2] - hasta[2]),
  );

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

  it('la línea de cada nombre acaba en su pieza', () => {
    let despiece = 0;
    const lejos = guion.paradas.flatMap((parada, i) => {
      despiece = parada.despiece ?? (parada.nivel === (guion.paradas[i - 1]?.nivel ?? 0) ? despiece : 0);
      const montaje = niveles(guion.montajeEn(i))[parada.nivel];
      const { ancla } = parada;
      if (montaje === undefined || ancla === undefined)
        throw new Error(`Falta el ancla de «${parada.pieza}»`);
      const turnos = turnosDe(montaje.solidos);
      const falta = Math.min(
        ...montaje.solidos.flatMap((solido) => {
          if (solido.pieza !== parada.pieza) return [];
          const cuanto = apartado(despiece, turnos.indexOf(solido.turno ?? 0), turnos.length);
          return hasta(solido, resta(ancla, por(solido.aparte ?? [0, 0, 0], cuanto)));
        }),
      );
      // Visto desde su cámara, menos de cinco píxeles.
      const { distancia } = parada.pose ?? montaje.pose;
      return falta / distancia < 0.006 ? [] : [`${parada.pieza}, a ${falta.toFixed(2)}`];
    });
    expect(lejos).toEqual([]);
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

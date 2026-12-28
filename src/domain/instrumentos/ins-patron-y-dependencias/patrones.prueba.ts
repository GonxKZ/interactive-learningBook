/** Los grafos tienen que poder hacerse, y repartirlos no puede saltarse ninguna flecha ni dejar un hilo quieto sin motivo. */
import { describe, expect, it } from 'vitest';
import {
  acabaEn,
  GRAFOS,
  HILOS_COMO_MUCHO,
  laCadena,
  PATRONES,
  repartir,
  todoElTrabajo,
  unoSolo,
} from './patrones.ts';

const HILOS = Array.from({ length: HILOS_COMO_MUCHO }, (_, i) => i + 1);

describe.each(PATRONES)('%s', (patron) => {
  const grafo = GRAFOS[patron];

  it('cada trabajo necesita solo a otros de antes, y en el dibujo van en una fila de más arriba o a la izquierda', () => {
    expect(new Set(grafo.map(({ id }) => id)).size).toBe(grafo.length);
    grafo.forEach(({ necesita, fila, x }, i) => {
      for (const antes of necesita) {
        const otro = grafo[antes];
        expect(antes).toBeLessThan(i);
        expect((otro?.fila ?? NaN) < fila || (otro?.x ?? NaN) < x).toBe(true);
      }
    });
  });

  it('ningún dibujo tiene dos trabajos en el mismo sitio, y ninguno se sale', () => {
    expect(new Set(grafo.map(({ fila, x }) => `${fila} ${x}`)).size).toBe(grafo.length);
    for (const { x } of grafo) expect(x > 0 && x < 1).toBe(true);
  });

  it.each(HILOS)(
    'con %i: se hace todo, sin saltarse ninguna flecha y sin hilos quietos por gusto',
    (hilos) => {
      const reparto = repartir(grafo, hilos);
      expect(reparto.map(({ trabajo }) => trabajo).sort((a, b) => a - b)).toEqual(grafo.map((_, i) => i));
      const hasta = (trabajo: number): number => reparto.find((uno) => uno.trabajo === trabajo)?.hasta ?? NaN;
      for (const { trabajo, desde } of reparto) {
        const listo = Math.max(0, ...(grafo[trabajo]?.necesita ?? []).map(hasta));
        expect(desde).toBeGreaterThanOrEqual(listo);
        // Si ha esperado estando listo, es que todos los hilos tenían algo.
        for (let momento = listo; momento < desde; momento += 1)
          expect(reparto.filter((uno) => uno.desde <= momento && uno.hasta > momento)).toHaveLength(hilos);
      }
      const tarda = acabaEn(patron, hilos);
      expect(tarda).toBeGreaterThanOrEqual(Math.max(laCadena(grafo).dura, todoElTrabajo(grafo) / hilos));
      expect(tarda).toBeLessThanOrEqual(laCadena(grafo).dura + todoElTrabajo(grafo) / hilos);
    },
  );

  it('un hilo tarda todo el trabajo que hay', () => {
    expect(acabaEn(patron, 1)).toBe(todoElTrabajo(grafo));
  });
});

it('la cadena más larga es de trabajos que se esperan uno a otro', () => {
  for (const patron of PATRONES) {
    const { trabajos, dura } = laCadena(GRAFOS[patron]);
    expect(trabajos.reduce((suma, uno) => suma + (GRAFOS[patron][uno]?.dura ?? NaN), 0)).toBe(dura);
    trabajos.slice(1).forEach((uno, i) => {
      expect(GRAFOS[patron][uno]?.necesita).toContain(trabajos[i]);
    });
  }
});

it('saltando se hacen más sumas que contando de una en una', () => {
  expect([unoSolo('saltos'), todoElTrabajo(GRAFOS.saltos)]).toEqual([7, 24]);
  expect(HILOS.map((hilos) => acabaEn('saltos', hilos) < unoSolo('saltos')).indexOf(true) + 1).toBe(4);
});

/** El camino dibujado es el que imprime `uno.cpp`, choca donde dice y no atraviesa nada. */
import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { describe, expect, it } from 'vitest';
import { z } from 'zod';
import lamina from '#contenido/laminas/lam-un-camino-de-luz/lamina.ts';
import {
  CANICAS,
  CUARTO,
  estadoDelPaso,
  LAMPARA,
  LLEGA,
  montaje,
  OJO,
  porLaVentana,
  QUEDA,
  REPOSO,
  SITIOS,
  VENTANA,
} from '#contenido/laminas/lam-un-camino-de-luz/montaje.ts';
import type { Estado } from '#contenido/laminas/lam-un-camino-de-luz/montaje.ts';
import type { Solido, V3 } from '#dominio/montaje/montaje.ts';

const lejos = (a: V3, b: V3): number => Math.hypot(a[0] - b[0], a[1] - b[1], a[2] - b[2]);
/** Los puntos por los que pasa, con el ojo delante, de dos en dos. */
const PUNTOS: readonly V3[] = [OJO, ...SITIOS.map(({ en }) => en)];
const TRAMOS = SITIOS.map(({ de, en }, i) => ({ de, desde: PUNTOS[i] ?? OJO, hasta: en }));

/** Lo que imprimió `uno.cpp`: de cada choque, a cuántos metros está y lo que queda, y al final lo que llega. */
const impreso = (() => {
  const { pasos } = z
    .object({ pasos: z.array(z.object({ id: z.string(), salida: z.string() })) })
    .parse(
      JSON.parse(
        readFileSync(
          resolve(import.meta.dirname, '../../ejemplos/trazado-de-caminos/cuarto/resultados.json'),
          'utf8',
        ),
      ),
    );
  const salida = pasos.find(({ id }) => id === 'uno')?.salida ?? '';
  const choques = [...salida.matchAll(/ ([\d.]+) m +([\d.]+) +([\d.]+) +([\d.]+)/gu)].map(
    ([, metros, ...queda]) => ({ metros: Number(metros), queda: queda.map(Number) }),
  );
  const llega = /al ojo le llega +([\d.]+) +([\d.]+) +([\d.]+)/u.exec(salida)?.slice(1).map(Number);
  return { choques, llega };
})();

describe('los cinco rayos', () => {
  it('miden lo que dice el programa, y juntos unos veinte metros y medio', () => {
    const metros = TRAMOS.map(({ desde, hasta }) => lejos(desde, hasta));
    expect(metros.map((uno) => Number(uno.toFixed(1)))).toEqual(impreso.choques.map((uno) => uno.metros));
    // Sumando los redondeados salen 20,5, así que en la lámina pone «unos veinte metros y medio».
    expect(metros.reduce((suma, uno) => suma + uno, 0)).toBeCloseTo(20.58, 2);
  });

  it('acaban en el suelo, la pared roja, el techo, la canica mate y la lámpara', () => {
    const [suelo, pared, techo, canica, lampara] = SITIOS;
    expect(suelo.en[1]).toBe(0);
    expect(pared.en[0]).toBe(CUARTO.izquierda);
    expect(techo.en[1]).toBe(CUARTO.techo);
    expect(lejos(canica.en, [CANICAS[0].x, 1, 0])).toBeCloseTo(1, 3);
    expect(Math.abs(lampara.en[0] - LAMPARA.x)).toBeLessThan(LAMPARA.lado / 2);
    expect(Math.abs(lampara.en[2] - LAMPARA.z)).toBeLessThan(LAMPARA.lado / 2);
  });

  it('no atraviesan ninguna canica', () => {
    for (const { de, desde, hasta } of TRAMOS)
      for (const { cual, x } of CANICAS)
        for (let parte = 0.01; parte < 1; parte += 0.01) {
          const aqui: V3 = [
            desde[0] + (hasta[0] - desde[0]) * parte,
            desde[1] + (hasta[1] - desde[1]) * parte,
            desde[2] + (hasta[2] - desde[2]) * parte,
          ];
          if (lejos(aqui, [x, 1, 0]) < 0.99) throw new Error(`${de} atraviesa la de ${cual}`);
        }
  });

  it('el primero pasa por la letra que pinta el programa', () => {
    // Los números al azar de esa semilla dan la columna 25,40 y la fila 19,14.
    const [x, y] = porLaVentana(VENTANA.lejos);
    expect((x / VENTANA.ancho + 0.5) * VENTANA.columnas).toBeCloseTo(25.4, 1);
    expect((0.5 - (y - OJO[1]) / VENTANA.alto) * VENTANA.filas).toBeCloseTo(19.14, 1);
  });
});

describe('las cuentas', () => {
  it('son las que imprime el programa', () => {
    expect(QUEDA).toEqual(impreso.choques.map(({ queda }) => queda));
    expect(LLEGA).toEqual(impreso.llega);
  });

  it('en la pared se pierden el verde y el azul, y ya no vuelven', () => {
    const [, antes, despues] = QUEDA;
    expect(despues[0]).toBeGreaterThan(antes[0]);
    for (const color of [1, 2] as const) expect(despues[color]).toBeLessThan(antes[color] / 3);
    for (const [rojo, verde, azul] of QUEDA.slice(2))
      expect(Math.min(rojo / verde, rojo / azul)).toBeGreaterThan(5);
  });
});

describe('al revés', () => {
  const estados = (recorrido: string): readonly Estado[] =>
    (lamina.recorridos.find(({ id }) => id === recorrido)?.pasos ?? []).map((_, i) =>
      estadoDelPaso(recorrido, i),
    );
  const rayo = (estado: Estado, cual: number): Solido | undefined =>
    montaje(estado).solidos.find(({ id }) => id === `rayo-${cual}`);
  const tendidos = (estado: Estado): readonly number[] =>
    [1, 2, 3, 4, 5].filter((cual) => {
      const uno = rayo(estado, cual);
      return uno?.forma === 'hilo' && uno.radio > 0.01;
    });

  it('se tienden desde la lámpara, y acaban en el ojo', () => {
    expect(estados('como-va-la-luz').map(tendidos)).toEqual([
      [],
      [5],
      [4, 5],
      [3, 4, 5],
      [2, 3, 4, 5],
      [1, 2, 3, 4, 5],
    ]);
    expect(estados('del-ojo-a-la-lampara').slice(1, 6).map(tendidos)).toEqual([
      [1],
      [1, 2],
      [1, 2, 3],
      [1, 2, 3, 4],
      [1, 2, 3, 4, 5],
    ]);
  });

  it('la luz es blanca hasta la pared roja, y roja desde ella', () => {
    expect([1, 2, 3, 4, 5].map((cual) => rayo(REPOSO, cual)?.material)).toEqual([
      'cobre',
      'cobre',
      'estaño',
      'estaño',
      'estaño',
    ]);
  });
});

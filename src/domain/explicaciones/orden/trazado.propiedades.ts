import { fc, test } from '@fast-check/vitest';
import { describe, expect } from 'vitest';
import type { Secuencia } from '../secuencia.ts';
import { bandasDe, columnasDe, DONDE_SE_PIERDE, pasosDe, tramosDe } from './trazado.ts';

const NOMBRES = ['a', 'b', 'c'];
const quien = fc.constantFrom(...NOMBRES);
const cuando = fc.integer({ min: 0, max: 12 });
const dura = fc.integer({ min: 0, max: 6 });
const comun = { texto: fc.constant('texto'), explicacion: fc.constant('explicación') };
const secuencias: fc.Arbitrary<Secuencia> = fc
  .record({
    intercambios: fc.array(
      fc.record({ ...comun, de: quien, a: quien, sale: cuando, dura: fc.option(dura) }),
      { maxLength: 8 },
    ),
    actividades: fc.array(fc.record({ ...comun, de: quien, desde: cuando, dura, espera: fc.boolean() }), {
      maxLength: 5,
    }),
  })
  .map(({ intercambios, actividades }) => ({
    id: 'sec-prueba',
    titulo: 'De prueba',
    unidadDeTiempo: null,
    participantes: [
      { id: 'a', nombre: 'a', queEs: 'a' },
      { id: 'b', nombre: 'b', queEs: 'b' },
      { id: 'c', nombre: 'c', queEs: 'c' },
    ],
    intercambios: intercambios.map(({ dura: tarda, ...resto }, lugar) => ({
      ...resto,
      id: `i${lugar}`,
      llega: tarda === null ? null : resto.sale + tarda,
    })),
    actividades: actividades.map(({ dura: tarda, ...resto }, lugar) => ({
      ...resto,
      id: `a${lugar}`,
      hasta: resto.desde + tarda,
    })),
    citas: [],
  }));
const MEDIDAS = { fila: 1.5, hueco: 1.25, pagina: 20 };

describe('el dibujo de una secuencia', () => {
  test.prop([secuencias])('escribe cada paso una vez, por orden, en la banda de su momento', (secuencia) => {
    const bandas = bandasDe(secuencia, MEDIDAS);
    expect(bandas.flatMap(({ pasos }) => pasos)).toEqual(pasosDe(secuencia));
    for (const [lugar, { tiempo, pasos }] of bandas.entries()) {
      expect(tiempo).toBeGreaterThan(bandas[lugar - 1]?.tiempo ?? -1);
      for (const paso of pasos)
        expect(paso.clase === 'actividad' ? paso.dato.desde : paso.dato.sale).toBe(tiempo);
    }
  });

  test.prop([secuencias])(
    'los trozos de una flecha encajan y van de quien habla a quien escucha',
    (secuencia) => {
      const bandas = bandasDe(secuencia, MEDIDAS);
      const columnas = columnasDe(secuencia);
      for (const { id, de, a, llega } of secuencia.intercambios) {
        const trozos = bandas
          .flatMap(({ escrito, hueco }) => [escrito, hueco])
          .flatMap((parte) => parte.filter(({ paso }) => paso === id));
        const [primero, ultimo] = [trozos.at(0), trozos.at(-1)];
        const [sale, entra] = [columnas.get(de) ?? NaN, columnas.get(a) ?? NaN];
        expect(primero?.x1).toBeCloseTo(sale);
        expect(ultimo?.x2).toBeCloseTo(llega === null ? sale + (entra - sale) * DONDE_SE_PIERDE : entra);
        expect([primero?.desde, ultimo?.hasta]).toEqual([0, 1]);
        trozos.forEach((trozo, uno) => {
          for (const y of [trozo.y1, trozo.y2]) {
            expect(y).toBeGreaterThanOrEqual(-1e-6);
            expect(y).toBeLessThanOrEqual(100 + 1e-6);
          }
          const siguiente = trozos[uno + 1];
          if (siguiente === undefined) return;
          expect(siguiente.x1).toBeCloseTo(trozo.x2);
          expect(siguiente.desde).toBeCloseTo(trozo.hasta);
          expect([trozo.y2, siguiente.y1].map((y) => Math.round(y))).toEqual([100, 0]);
        });
      }
    },
  );

  test.prop([secuencias])('los tramos juntan las mismas bandas y caben en la página', (secuencia) => {
    const bandas = bandasDe(secuencia, MEDIDAS);
    const tramos = tramosDe(bandas, MEDIDAS.pagina);
    expect(tramos.flat()).toEqual(bandas);
    for (const tramo of tramos) {
      const alto = tramo.reduce((suma, banda) => suma + banda.alto, 0);
      expect(tramo.length === 1 || alto <= MEDIDAS.pagina).toBe(true);
    }
  });
});

import { fc, test } from '@fast-check/vitest';
import { describe, expect } from 'vitest';
import type { Secuencia } from '../secuencia.ts';
import {
  alLadoDe,
  bandasDe,
  columnasDe,
  dondeSePierde,
  pasosDe,
  sitioDelRotulo,
  tramosDe,
} from './trazado.ts';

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
  test.prop([secuencias])(
    'escribe cada paso una vez, por orden, en su momento o junto a su barra',
    (secuencia) => {
      const bandas = bandasDe(secuencia, MEDIDAS);
      expect(bandas.flatMap(({ pasos }) => pasos)).toEqual(pasosDe(secuencia));
      for (const [lugar, { tiempo, pasos }] of bandas.entries()) {
        expect(tiempo).toBeGreaterThan(bandas[lugar - 1]?.tiempo ?? -1);
        for (const paso of pasos) {
          if (paso.clase === 'intercambio') expect(paso.dato.sale).toBe(tiempo);
          else if (paso.dato.desde !== tiempo) {
            expect(paso.dato.desde).toBe(bandas[lugar - 1]?.tiempo);
            expect(paso.dato.hasta).toBeGreaterThan(tiempo);
          }
        }
      }
    },
  );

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
        const lineas = Math.round((Math.abs(entra - sale) * columnas.size) / 100);
        expect(ultimo?.x2).toBeCloseTo(
          llega === null ? sale + (entra - sale) * dondeSePierde(lineas) : entra,
        );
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

  test.prop([secuencias])('un rótulo cabe entre dos barras sin tapar ninguna', (secuencia) => {
    const columnas = columnasDe(secuencia);
    for (const banda of bandasDe(secuencia, MEDIDAS))
      banda.pasos.forEach((paso, renglon) => {
        const x = columnas.get(paso.dato.de) ?? NaN;
        const medio = (100 * (renglon + 0.5)) / banda.pasos.length;
        const barras = banda.escrito.filter(({ x1, x2, y1, y2 }) => x1 === x2 && y1 < medio && y2 > medio);
        for (const derecha of [true, false]) {
          const { desde, hasta } = sitioDelRotulo(banda, renglon, x, derecha);
          expect(desde).toBeLessThanOrEqual(x);
          expect(hasta).toBeGreaterThanOrEqual(x);
          expect(hasta - desde).toBeGreaterThan(0);
          for (const { x1 } of barras) expect(x1 > desde && x1 < hasta).toBe(false);
        }
      });
  });

  test.prop([secuencias])('si uno va justo antes de otro, el otro va justo después', (secuencia) => {
    const pasos = pasosDe(secuencia);
    const lados = new Map(pasos.map((paso) => [paso.dato.id, alLadoDe(pasos, paso)]));
    for (const paso of pasos) {
      const { antes, despues, hastaQueLlega } = lados.get(paso.dato.id) ?? alLadoDe(pasos, paso);
      for (const otro of antes) {
        expect(otro.numero).toBeLessThan(paso.numero);
        expect(lados.get(otro.dato.id)?.despues).toContain(paso);
      }
      for (const otro of despues) expect(lados.get(otro.dato.id)?.antes).toContain(paso);
      if (hastaQueLlega === null) continue;
      expect(hastaQueLlega.clase === 'intercambio' && hastaQueLlega.dato.a).toBe(paso.dato.de);
      expect(paso.clase === 'actividad' && paso.dato.espera).toBe(true);
    }
  });

  test.prop([secuencias])(
    'quien pide al instante no espera antes, y dos flechas llanas no se pisan',
    (secuencia) => {
      const numeros = new Map(pasosDe(secuencia).map(({ numero, dato }) => [dato.id, numero]));
      for (const { id, de, desde } of secuencia.actividades) {
        for (const pedido of secuencia.intercambios) {
          if (pedido.de !== de || pedido.sale !== desde || pedido.llega !== desde) continue;
          expect(numeros.get(id)).toBeGreaterThan(numeros.get(pedido.id) ?? Number.POSITIVE_INFINITY);
        }
      }
      for (const { escrito, hueco } of bandasDe(secuencia, MEDIDAS)) {
        for (const parte of [escrito, hueco]) {
          const llanas = parte.filter(({ x1, x2, y1, y2, desde, hasta }) => {
            const entera = desde === 0 && hasta === 1;
            return entera && y1 === y2 && x1 !== x2;
          });
          expect(new Set(llanas.map(({ y1 }) => y1)).size).toBe(llanas.length);
        }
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

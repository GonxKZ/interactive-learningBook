import { fc, test } from '@fast-check/vitest';
import { describe, expect } from 'vitest';
import { CARPETAS } from '#dominio/compartido/identificadores.ts';
import type { IdCarpeta, NumeroDeVolumen } from '#dominio/compartido/identificadores.ts';
import type { PlanDeVolumen } from '#dominio/curriculo/capitulo.ts';
import { historias } from '#dominio/hipergrafo/_pruebas/generadores.ts';
import type { Hipergrafo } from '#dominio/hipergrafo/hipergrafo.ts';
import { ordenDeRotulos, prepararCorte, rotularCorte } from './corte.ts';
import type { MedidasDeRotulos } from './corte.ts';

const CON_VOLUMEN = CARPETAS.filter((carpeta) => carpeta !== '00_fuentes_origen');

/** Cada carpeta en un volumen del 1 al 8; cada hito, en una carpeta con volumen. */
const escenarios = fc
  .record({
    grafo: historias({ hitos: 14, aristas: 16, anios: [1950, 1990] }),
    volumenDe: fc.array(fc.integer({ min: 1, max: 8 }), {
      minLength: CON_VOLUMEN.length,
      maxLength: CON_VOLUMEN.length,
    }),
    carpetaDe: fc.array(fc.nat(CON_VOLUMEN.length - 1), { minLength: 14, maxLength: 14 }),
    separacion: fc.integer({ min: 1, max: 4 }),
  })
  .map(({ grafo, volumenDe, carpetaDe, separacion }) => {
    const plan: PlanDeVolumen[] = ([1, 2, 3, 4, 5, 6, 7, 8] as const).map((numero: NumeroDeVolumen) => ({
      numero,
      nombre: `V${numero}`,
      titulo: `Volumen ${numero}`,
      resumen: '',
      carpetas: CON_VOLUMEN.filter((_, indice) => volumenDe[indice] === numero),
      capitulos: [],
    }));
    const hipergrafo: Hipergrafo = {
      ...grafo,
      hitos: grafo.hitos.map((hito, indice) => {
        const carpeta: IdCarpeta = CON_VOLUMEN[carpetaDe[indice] ?? 0] ?? '01_fundamentos_calculo_y_maquina';
        return { ...hito, carpetas: [carpeta], era: '1950-1990: Única' };
      }),
    };
    return { vista: prepararCorte({ hipergrafo, plan }, { separacion }), separacion };
  });

/** Con marcas como obstáculo, el rótulo arranca pasada su propia marca y su holgura. */
const medidas = fc
  .record({
    hueco: fc.double({ min: 0, max: 2, noNaN: true }),
    holgura: fc.double({ min: 0, max: 1, noNaN: true }),
    margenIzquierdo: fc.double({ min: 0, max: 5, noNaN: true }),
    margenDerecho: fc.double({ min: 0, max: 20, noNaN: true }),
    radioDeMarca: fc.option(fc.double({ min: 0, max: 0.2, noNaN: true })),
  })
  .map(({ hueco, ...resto }): MedidasDeRotulos => ({
    ...resto,
    separacion: (resto.radioDeMarca ?? 0) + resto.holgura + hueco,
  }));

describe('leyes de los rótulos del corte', () => {
  test.prop([
    escenarios,
    medidas,
    fc.array(fc.double({ min: 0, max: 40, noNaN: true }), { minLength: 1, maxLength: 6 }),
  ])(
    'a cualquier acercamiento, dos rótulos visibles de la misma fila no se pisan ni pisan marcas',
    ({ vista }, geometria: MedidasDeRotulos, acercamientos) => {
      const anchos = new Map(vista.hitos.map(({ id, anio }) => [id, 1 + (anio % 7)] as const));
      const rotulos = rotularCorte(vista, anchos, ordenDeRotulos(vista, new Set()), geometria);
      for (const k of acercamientos) {
        const cajas = vista.hitos.flatMap((hito) => {
          const rotulo = rotulos.get(hito.id);
          const ancho = anchos.get(hito.id) ?? 0;
          if (rotulo === undefined || rotulo.desde > k) return [];
          const marca = k * hito.anio;
          const desde =
            rotulo.lado === 'derecha' ? marca + geometria.separacion : marca - geometria.separacion - ancho;
          return [{ hito, desde, hasta: desde + ancho }];
        });
        const margen = 1e-9 * (1 + k * 2000);
        for (const a of cajas) {
          for (const b of cajas) {
            if (a === b || a.hito.estrato !== b.hito.estrato || a.hito.fila !== b.hito.fila) continue;
            expect(Math.max(b.desde - a.hasta, a.desde - b.hasta)).toBeGreaterThanOrEqual(
              geometria.holgura - margen,
            );
          }
          if (geometria.radioDeMarca === null) continue;
          for (const otro of vista.hitos) {
            if (otro.estrato !== a.hito.estrato || otro.fila !== a.hito.fila) continue;
            const [izquierda, derecha] = [
              k * otro.anio - geometria.radioDeMarca,
              k * otro.anio + geometria.radioDeMarca,
            ];
            expect(Math.max(izquierda - a.hasta, a.desde - derecha)).toBeGreaterThanOrEqual(
              geometria.holgura - margen,
            );
          }
        }
      }
    },
  );

  test.prop([escenarios, fc.nat(4)])(
    'el orden de los rótulos nombra cada hito una vez, con los destacados delante',
    ({ vista }, cuantos) => {
      const destacados = new Set(vista.hitos.slice(0, cuantos).map(({ id }) => id));
      const orden = ordenDeRotulos(vista, destacados);
      expect([...orden].sort()).toEqual(vista.hitos.map(({ id }) => id).sort());
      expect(new Set(orden.slice(0, destacados.size))).toEqual(destacados);
    },
  );

  test.prop([escenarios])('cada hito queda en el estrato del volumen de su carpeta', ({ vista }) => {
    for (const hito of vista.hitos) {
      const estrato = vista.estratos.find(({ volumen }) => volumen === hito.estrato);
      expect(estrato?.nombre).toBe(`V${hito.estrato}`);
      expect(hito.fila).toBeLessThan(estrato?.filas ?? 0);
    }
  });
});

import { fc, test } from '@fast-check/vitest';
import { describe, expect } from 'vitest';
import { CARPETAS } from '#dominio/compartido/identificadores.ts';
import type { IdCarpeta, IdHito, NumeroDeVolumen } from '#dominio/compartido/identificadores.ts';
import { historias } from '#dominio/hipergrafo/_pruebas/generadores.ts';
import type { Hipergrafo } from '#dominio/hipergrafo/hipergrafo.ts';
import { modeloDelCorte } from './portada.ts';
import type { MedidasDelCorte, ModeloDelCorte } from './portada.ts';
import type { Volumen } from './volumenes.ts';

const CON_VOLUMEN = CARPETAS.filter((carpeta) => carpeta !== '00_fuentes_origen');
const HITOS = 16;

const medidasAlAzar = fc
  .record({
    separaciones: fc.uniqueArray(fc.integer({ min: 1, max: 5 }), { minLength: 1, maxLength: 3 }),
    nombres: fc.array(fc.double({ min: 0, max: 8, noNaN: true }), { minLength: 3, maxLength: 3 }),
    margen: fc.double({ min: 0, max: 2, noNaN: true }),
    radio: fc.double({ min: 0.05, max: 0.5, noNaN: true }),
    hueco: fc.double({ min: 0, max: 0.5, noNaN: true }),
    letra: fc.double({ min: 0.5, max: 1.5, noNaN: true }),
    relleno: fc.double({ min: 0, max: 0.5, noNaN: true }),
    separacion: fc.double({ min: -0.5, max: 0.5, noNaN: true }),
    holgura: fc.double({ min: 0, max: 1, noNaN: true }),
    paso: fc.constantFrom(0.125, 0.25, 0.5),
  })
  .map(({ separaciones, nombres, ...resto }): MedidasDelCorte => {
    const columnas = [...nombres].sort((a, b) => b - a);
    return {
      ...resto,
      disposiciones: [...separaciones]
        .sort((a, b) => a - b)
        .map((separacion, indice) => ({ separacion, nombres: columnas[indice] ?? 0 })),
    };
  });

/** Una historia al azar, con las carpetas repartidas al azar entre los volúmenes y textos de cualquier largo. */
const escenarios = fc
  .record({
    grafo: historias({ hitos: HITOS, aristas: 20, anios: [1950, 2000] }),
    volumenDe: fc.array(fc.integer({ min: 1, max: 8 }), {
      minLength: CON_VOLUMEN.length,
      maxLength: CON_VOLUMEN.length,
    }),
    carpetaDe: fc.array(fc.nat(CON_VOLUMEN.length - 1), { minLength: HITOS, maxLength: HITOS }),
    largos: fc.array(fc.double({ min: 0.3, max: 12, noNaN: true }), { minLength: HITOS, maxLength: HITOS }),
    anio: fc.double({ min: 1, max: 3, noNaN: true }),
    medidas: medidasAlAzar,
  })
  .map(({ grafo, volumenDe, carpetaDe, largos, anio, medidas }) => {
    const volumenes: Volumen[] = ([1, 2, 3, 4, 5, 6, 7, 8] as const).map((numero: NumeroDeVolumen) => ({
      numero,
      nombre: `V${numero}`,
      carpetas: CON_VOLUMEN.filter((_, indice) => volumenDe[indice] === numero),
    }));
    const hipergrafo: Hipergrafo = {
      ...grafo,
      hitos: grafo.hitos.map((hito, indice) => {
        const carpeta: IdCarpeta = CON_VOLUMEN[carpetaDe[indice] ?? 0] ?? '01_fundamentos_calculo_y_maquina';
        return { ...hito, carpetas: [carpeta], era: '1950-2000: Única' };
      }),
    };
    const textos = new Map<IdHito, string>(hipergrafo.hitos.map(({ id }, indice) => [id, `t${indice}`]));
    const largoDe = new Map([...textos.values()].map((texto, indice) => [texto, largos[indice] ?? 1]));
    const medir = (texto: string): number => largoDe.get(texto) ?? anio * texto.length;
    try {
      return { modelo: modeloDelCorte({ hipergrafo, volumenes, plan: [] }, textos, medir, medidas), medidas };
    } catch (error) {
      // Con muy pocos años de historia, dos disposiciones pueden pedir el mismo marco al redondear.
      if (error instanceof RangeError && error.message.startsWith('La disposición')) return null;
      throw error;
    }
  });

interface Caja {
  readonly izquierda: number;
  readonly derecha: number;
}

/** Lo que pinta el navegador en un marco de `ancho` rem: las mismas cuentas que hace el CSS del corte. */
function pintar(modelo: ModeloDelCorte, medidas: MedidasDelCorte, ancho: number) {
  const encontrada = modelo.tramos.findIndex(
    ({ desde, hasta }) => ancho >= desde && (hasta === null || ancho < hasta),
  );
  const activa = encontrada === -1 ? modelo.tramos.length - 1 : encontrada;
  const nombres = medidas.disposiciones[activa]?.nombres ?? 0;
  const plano = Math.max(ancho - nombres, modelo.planoMinimo);
  const centro = (x: number): number => medidas.margen + x * (plano - 2 * medidas.margen);
  const seVe = (desde: number | null): boolean => desde !== null && ancho >= desde;

  const rotulos = new Map<string, Caja[]>();
  const marcas = new Map<string, number[]>();
  for (const { x, estrato, filas, rotulo } of modelo.hitos) {
    const carril = `${estrato}·${filas[activa] ?? 0}`;
    marcas.set(carril, [...(marcas.get(carril) ?? []), centro(x)]);
    if (seVe(rotulo.desde[activa] ?? null)) {
      const izquierda = centro(x) + (rotulo.desplazamientos[activa] ?? 0);
      rotulos.set(carril, [...(rotulos.get(carril) ?? []), { izquierda, derecha: izquierda + rotulo.ancho }]);
    }
  }
  const eje = modelo.eje
    .filter(({ desde }) => seVe(desde[activa] ?? null))
    .map(({ x, ancho: medida }) => ({ izquierda: centro(x) - medida / 2, derecha: centro(x) + medida / 2 }));
  return { plano, rotulos: [...rotulos.values(), eje], marcas: [...marcas.values()] };
}

/** Los anchos del marco que más pueden fallar: cada umbral, justo por debajo, y algunos al azar. */
function anchosQueProbar(modelo: ModeloDelCorte, azar: readonly number[]): readonly number[] {
  const umbrales = [
    ...modelo.tramos.flatMap(({ desde, hasta }) => [desde, hasta ?? desde * 2]),
    ...modelo.hitos.flatMap(({ rotulo }) => rotulo.desde),
    ...modelo.eje.flatMap(({ desde }) => desde),
  ].filter((umbral): umbral is number => umbral !== null);
  const mayor = Math.max(...umbrales, 1);
  return [
    ...umbrales,
    ...umbrales.map((umbral) => umbral - 1e-6),
    ...azar.map((parte) => parte * mayor * 1.5),
  ].filter((ancho) => ancho >= 0);
}

describe('el modelo de la portada', () => {
  test.prop([escenarios, fc.array(fc.double({ min: 0, max: 1, noNaN: true }), { maxLength: 20 })])(
    'a cualquier ancho del marco, ningún rótulo pisa a otro ni se sale del plano, y las marcas no se tocan',
    (escenario, azar) => {
      fc.pre(escenario !== null);
      const { modelo, medidas } = escenario;
      for (const ancho of anchosQueProbar(modelo, azar)) {
        const { plano, rotulos, marcas } = pintar(modelo, medidas, ancho);
        const tolerancia = 1e-9 * (1 + plano);
        for (const carril of rotulos) {
          const ordenadas = [...carril].sort((a, b) => a.izquierda - b.izquierda);
          ordenadas.forEach((caja, indice) => {
            expect(caja.izquierda).toBeGreaterThanOrEqual(-tolerancia);
            expect(caja.derecha).toBeLessThanOrEqual(plano + tolerancia);
            const siguiente = ordenadas[indice + 1];
            if (siguiente !== undefined) {
              expect(siguiente.izquierda - caja.derecha).toBeGreaterThanOrEqual(medidas.holgura - tolerancia);
            }
          });
        }
        for (const fila of marcas) {
          const ordenadas = [...fila].sort((a, b) => a - b);
          for (let i = 1; i < ordenadas.length; i += 1) {
            const distancia = (ordenadas[i] ?? 0) - (ordenadas[i - 1] ?? 0);
            expect(distancia).toBeGreaterThanOrEqual(2 * medidas.radio + medidas.hueco - tolerancia);
          }
        }
      }
    },
  );

  test.prop([escenarios])(
    'cada umbral cae dentro de su disposición, en múltiplos del paso, y el 0 solo en la última',
    (escenario) => {
      fc.pre(escenario !== null);
      const { modelo, medidas } = escenario;
      const ultima = modelo.tramos.length - 1;
      const umbrales = [
        ...modelo.hitos.map(({ rotulo }) => rotulo.desde),
        ...modelo.eje.map(({ desde }) => desde),
      ];
      for (const porDisposicion of umbrales) {
        porDisposicion.forEach((desde, indice) => {
          const tramo = modelo.tramos[indice];
          if (desde === null || tramo === undefined) return;
          if (desde === 0) {
            expect(indice).toBe(ultima);
            return;
          }
          expect(desde).toBeGreaterThanOrEqual(tramo.desde);
          if (tramo.hasta !== null) expect(desde).toBeLessThan(tramo.hasta);
          expect(Number.isInteger(desde / medidas.paso)).toBe(true);
        });
      }
    },
  );

  test.prop([escenarios])('cada hito tiene en cada disposición una fila de su estrato', (escenario) => {
    fc.pre(escenario !== null);
    const { modelo } = escenario;
    for (const { estrato, filas } of modelo.hitos) {
      const suyo = modelo.estratos.find(({ volumen }) => volumen === estrato);
      filas.forEach((fila, indice) => expect(fila).toBeLessThan(suyo?.filas[indice] ?? 0));
    }
  });
});

import { fc, test } from '@fast-check/vitest';
import { describe, expect } from 'vitest';
import { VOLUMENES } from '../compartido/identificadores.ts';
import type { NumeroDeVolumen } from '../compartido/identificadores.ts';
import { historias } from './_pruebas/generadores.ts';
import { indexarHistoria } from './consultas.ts';
import { cortar } from './corte.ts';
import type { Corte, Ubicacion } from './corte.ts';
import { TIPOS_DE_ARISTA } from './hipergrafo.ts';
import type { Hipergrafo, Hito, TipoDeArista } from './hipergrafo.ts';

/** Historias de hasta catorce hitos en treinta años, repartidas en tres volúmenes. */
const escenarios = fc.record({
  grafo: historias({ hitos: 14, aristas: 16, anios: [1950, 1980] }),
  separacion: fc.integer({ min: 1, max: 6 }),
  tipos: fc.subarray([...TIPOS_DE_ARISTA.slice(0, 3)], { minLength: 1 }),
});

/** El volumen de cada hito sale de su nombre, para que no dependa del año. */
const estratoDe = ({ id }: Hito): NumeroDeVolumen => {
  let suma = 0;
  for (let i = 0; i < id.length; i += 1) suma += id.charCodeAt(i);
  return VOLUMENES[suma % 3] ?? 1;
};

const corteDe = (grafo: Hipergrafo, separacion: number, tipos: readonly TipoDeArista[]): Corte =>
  cortar(indexarHistoria(grafo), estratoDe, { separacion, tiposDeHilo: tipos });

/** Las filas de cada estrato, cada una con sus hitos en orden. */
function filas(corte: Corte): ReadonlyMap<string, readonly Ubicacion[]> {
  const mapa = new Map<string, Ubicacion[]>();
  for (const ubicacion of corte.ubicaciones) {
    const clave = `${ubicacion.estrato}·${ubicacion.fila}`;
    mapa.set(clave, [...(mapa.get(clave) ?? []), ubicacion]);
  }
  return mapa;
}

describe('leyes del corte', () => {
  test.prop([escenarios])('cada hito aparece una vez, en su estrato', ({ grafo, separacion, tipos }) => {
    const corte = corteDe(grafo, separacion, tipos);
    expect(corte.ubicaciones.map(({ hito }) => hito.id).sort()).toEqual(
      grafo.hitos.map(({ id }) => id).sort(),
    );
    for (const { hito, estrato } of corte.ubicaciones) expect(estrato).toBe(estratoDe(hito));
  });

  test.prop([escenarios])(
    'dos hitos seguidos de una fila están separados al menos lo pedido',
    (escenario) => {
      const corte = corteDe(escenario.grafo, escenario.separacion, escenario.tipos);
      for (const fila of filas(corte).values()) {
        for (let i = 1; i < fila.length; i += 1) {
          expect((fila[i]?.hito.anio ?? 0) - (fila[i - 1]?.hito.anio ?? 0)).toBeGreaterThanOrEqual(
            escenario.separacion,
          );
        }
      }
    },
  );

  test.prop([escenarios])('usa las filas justas: las que piden los hitos más apiñados', (escenario) => {
    const corte = corteDe(escenario.grafo, escenario.separacion, escenario.tipos);
    for (const { volumen, filas: cuantas } of corte.estratos) {
      const anios = escenario.grafo.hitos
        .filter((hito) => estratoDe(hito) === volumen)
        .map(({ anio }) => anio);
      // Hitos que caen en una misma ventana de `separacion` años: ninguno puede compartir fila.
      const apinados = Math.max(
        1,
        ...anios.map((y) => anios.filter((otro) => otro <= y && y - otro < escenario.separacion).length),
      );
      expect(cuantas).toBe(apinados);
      expect(
        corte.ubicaciones.filter(({ estrato }) => estrato === volumen).every(({ fila }) => fila < cuantas),
      ).toBe(true);
    }
  });

  test.prop([escenarios])(
    'hay hilo entre dos hitos seguidos de una fila si y solo si el primero lleva al segundo',
    ({ grafo, separacion, tipos }) => {
      const corte = corteDe(grafo, separacion, tipos);
      const tendidos = new Set(corte.hilos.map(({ vinculo: { desde, hacia } }) => `${desde.id}>${hacia.id}`));
      expect(tendidos.size).toBe(corte.hilos.length);
      let consecutivos = 0;
      for (const fila of filas(corte).values()) {
        for (let i = 1; i < fila.length; i += 1) {
          const [antes, despues] = [fila[i - 1]?.hito, fila[i]?.hito];
          const lleva = grafo.aristas.some(
            ({ desde, hacia, tipo }) => desde === antes?.id && hacia === despues?.id && tipos.includes(tipo),
          );
          expect(tendidos.has(`${antes?.id}>${despues?.id}`)).toBe(lleva);
          if (lleva) consecutivos += 1;
        }
      }
      expect(consecutivos).toBe(corte.hilos.length);
      for (const { vinculo, estrato, fila } of corte.hilos) {
        expect(corte.ubicacion(vinculo.hacia.id)).toMatchObject({ estrato, fila });
        expect(tipos).toContain(vinculo.arista.tipo);
      }
    },
  );

  test.prop([escenarios])('los estratos van del I al VIII y ninguno se queda sin fila', (escenario) => {
    const corte = corteDe(escenario.grafo, escenario.separacion, escenario.tipos);
    expect(corte.estratos.map(({ volumen }) => volumen)).toEqual([...VOLUMENES]);
    for (const { filas: cuantas } of corte.estratos) expect(cuantas).toBeGreaterThanOrEqual(1);
  });
});

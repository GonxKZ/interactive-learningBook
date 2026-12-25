import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import {
  empezar,
  haAcabado,
  hastaElFinal,
  MAQUINAS,
  MARGENES,
  MAYORIA,
  MEDIDAS,
  PLAZO,
  quienManda,
  sinLider,
  TOPE,
  unMandato,
  VIAJE,
} from './elecciones.ts';
import type { Eleccion, Margen } from './elecciones.ts';

const VECES = 400;
const muchas = (margen: Margen, veces = VECES): readonly Eleccion[] =>
  Array.from({ length: veces }, (_, semilla) => hastaElFinal(empezar(margen, semilla)));
const laMitadTarda = (pruebas: readonly Eleccion[]): number =>
  pruebas.map(sinLider).toSorted((uno, otro) => uno - otro)[Math.floor(pruebas.length / 2)] ?? 0;
const ganaLaPrimera = (pruebas: readonly Eleccion[]): number =>
  (100 *
    pruebas.filter(({ mandatos }) => mandatos.length === 1 && mandatos[0]?.candidatas.length === 1).length) /
  pruebas.length;

describe('sale lo mismo que en el programa del capítulo', () => {
  // Con otro azar los números no son idénticos, pero la mitad de las pruebas tarda lo mismo.
  it.each([
    [25, 10],
    [50, 10],
    [150, 10],
  ] as const)('con %s milisegundos de margen', (margen, holgura) => {
    const pruebas = muchas(margen);
    const { mitad, primera } = MEDIDAS[margen];
    expect(Math.abs(laMitadTarda(pruebas) - (mitad ?? 0))).toBeLessThan(holgura);
    expect(Math.abs(ganaLaPrimera(pruebas) - primera)).toBeLessThan(7);
  });

  it('con 5 se tarda diez veces más, y sin margen no se acaba', () => {
    expect(laMitadTarda(muchas(5))).toBeGreaterThan(1200);
    expect(laMitadTarda(muchas(5))).toBeLessThan(2200);
    expect(muchas(0, 40).every((prueba) => quienManda(prueba) === null && sinLider(prueba) >= TOPE)).toBe(
      true,
    );
  });

  it('la tabla es la que imprimió', () => {
    const { pasos }: { pasos: readonly { id: string; salida: string }[] } = JSON.parse(
      readFileSync('ejemplos/raft/servidor/resultados.json', 'utf8'),
    );
    const salida = pasos.find(({ id }) => id === 'plazos')?.salida ?? '';
    for (const margen of MARGENES) {
      const renglon = salida.split('\n').find((uno) => uno.startsWith(`150 a ${PLAZO + margen} `)) ?? '';
      const [, mitad] = /^150 a \d+\s+(?:(\d+) ms|más de 10 s)/u.exec(renglon) ?? [];
      const [, primera] = /(\d+) %$/u.exec(renglon.trim()) ?? [];
      expect({ mitad: mitad === undefined ? null : Number(mitad), primera: Number(primera) }).toEqual(
        MEDIDAS[margen],
      );
    }
  });
});

describe('las reglas de una elección', () => {
  const pruebas = MARGENES.flatMap((margen) => muchas(margen, 30));

  it('no hay dos ganadoras en un mandato, y quien gana tiene tres votos', () => {
    for (const { mandatos } of pruebas)
      for (const { candidatas, gana } of mandatos) {
        const conMayoria = candidatas.filter(({ votos }) => votos >= MAYORIA);
        expect(conMayoria.map(({ quien }) => quien)).toEqual(gana === null ? [] : [gana.quien]);
      }
  });

  it('cada máquina vota una sola vez en cada mandato', () => {
    for (const { mandatos } of pruebas)
      for (const { candidatas, peticiones } of mandatos)
        for (const maquina of MAQUINAS) {
          const votos =
            peticiones.filter(({ a, vota }) => a === maquina && vota).length +
            candidatas.filter(({ quien }) => quien === maquina).length;
          expect(votos).toBeLessThan(2);
        }
  });

  it('los mensajes tardan lo que tienen que tardar, y nadie se presenta antes de su plazo', () => {
    for (const { mandatos } of pruebas)
      for (const { peticiones, candidatas, plazos } of mandatos) {
        for (const { sale, llega, vuelve } of peticiones)
          for (const viaje of [llega - sale, vuelve - llega]) {
            expect(viaje).toBeGreaterThanOrEqual(VIAJE.desde);
            expect(viaje).toBeLessThanOrEqual(VIAJE.hasta);
          }
        const [primera] = candidatas;
        expect(primera === undefined ? 0 : plazos[primera.quien].vence).toBe(primera?.cuando ?? 0);
      }
  });

  it('avanza mandato a mandato, y se para cuando alguien gana', () => {
    let eleccion = empezar(5, 3);
    for (let cuantos = 1; !haAcabado(eleccion); cuantos++) {
      eleccion = unMandato(eleccion);
      expect(eleccion.mandatos.length).toBeGreaterThanOrEqual(cuantos);
      expect(eleccion.mandatos.map(({ numero }) => numero)).toEqual(eleccion.mandatos.map((_, i) => i + 2));
    }
    expect(unMandato(eleccion)).toEqual(eleccion);
  });
});

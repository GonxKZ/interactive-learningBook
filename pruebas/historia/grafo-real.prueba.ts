import { describe, expect, it } from 'vitest';
import { ordenDeRotulos, prepararCorte, rotularCorte } from '#aplicacion/historia/corte.ts';
import type { VistaDelCorte } from '#aplicacion/historia/corte.ts';
import {
  caminoMasCorto,
  ciclos,
  componentesConCiclo,
  hitosSinVinculos,
  indexarHistoria,
  islas,
  vinculosHaciaAtras,
} from '#dominio/hipergrafo/consultas.ts';
import type { HistoriaIndexada } from '#dominio/hipergrafo/consultas.ts';
import type { Hipergrafo } from '#dominio/hipergrafo/hipergrafo.ts';
import { grafoReal, planPorCarpetas } from './grafo-real.ts';

function elGrafo(): Hipergrafo {
  if (grafoReal === null) throw new Error('En esta máquina no está la biblioteca');
  return grafoReal;
}

let indexada: HistoriaIndexada | undefined;
const historia = (): HistoriaIndexada => (indexada ??= indexarHistoria(elGrafo()));

const ids = (lista: readonly { readonly id: string }[]): readonly string[] => lista.map(({ id }) => id);

describe.runIf(grafoReal !== null)('las consultas con el grafo de verdad', () => {
  it('ordenan 187 hitos de 1936 a 2026, unidos por 224 vínculos', () => {
    expect(historia().hitos).toHaveLength(187);
    expect(historia().hitos[0]?.id).toBe('ms-1936-turing-computability');
    expect(historia().hitos.at(-1)?.anio).toBe(2026);
    expect(historia().vinculos).toHaveLength(224);
  });

  it('encuentran un solo ciclo: en 2023, CPython y ZGC se señalan el uno al otro', () => {
    expect(ciclos(historia()).map((ciclo) => ciclo.map(({ arista }) => arista.id))).toEqual([
      ['e-250', 'e-100'],
    ]);
    expect(componentesConCiclo(historia()).map(ids)).toEqual([
      ['ms-2023-cpython-refcount-qsbr-nogil', 'ms-2023-zgc-valhalla-modern-jvm'],
    ]);
  });

  it('separan la historia en cuatro islas y dejan un hito sin vínculos', () => {
    expect(islas(historia()).map((isla) => isla.length)).toEqual([167, 13, 6, 1]);
    expect(ids(hitosSinVinculos(historia()))).toEqual(['ms-2026-atlas-origin-synthesis']);
  });

  it('señalan los tres vínculos que van hacia atrás en el tiempo', () => {
    expect(vinculosHaciaAtras(historia()).map(({ arista }) => arista.id)).toEqual([
      'e-098',
      'e-103',
      'e-106',
    ]);
  });

  it('dan, para cada paso de un camino, la razón escrita del vínculo', () => {
    const camino = caminoMasCorto(
      historia(),
      'ms-1936-turing-computability',
      'ms-2023-zgc-valhalla-modern-jvm',
      {
        sentido: 'cualquiera',
      },
    );
    expect(camino).not.toBeNull();
    for (const { vinculo } of camino?.pasos ?? []) expect(vinculo.arista.porQue.length).toBeGreaterThan(0);
  });
});

let vista: VistaDelCorte | undefined;
const elCorte = (): VistaDelCorte =>
  (vista ??= prepararCorte({ hipergrafo: elGrafo(), plan: planPorCarpetas }, { separacion: 1 }));

describe.runIf(grafoReal !== null)('el corte con el grafo de verdad', () => {
  it('pone cada hito en su estrato con el mínimo de filas: tantas como hitos del mismo año', () => {
    expect(elCorte().hitos).toHaveLength(187);
    expect(elCorte().estratos.map(({ filas }) => filas)).toEqual([2, 3, 3, 3, 3, 3, 3, 2]);
  });

  it('avisa del hito de 2014 que su era coloca en 2015', () => {
    expect(elCorte().avisos).toEqual([
      'El hito ms-2014-paxos-pbft-raft-consensus es de 2014 y su era va de 2015 a 2026',
    ]);
    expect(elCorte().eras.map(({ desde, hasta }) => `${desde}-${hasta}`)).toEqual([
      '1936-1956',
      '1957-1979',
      '1980-1999',
      '2000-2014',
      '2015-2026',
    ]);
  });

  it('a ningún acercamiento se pisan dos rótulos visibles de la misma fila', () => {
    // Medio cuerpo de letra por carácter: el ancho real lo medirá la portada; aquí importa la geometría.
    const anchos = new Map(elCorte().hitos.map(({ id, titulo }) => [id, titulo.length * 0.5] as const));
    const medidas = {
      separacion: 0.6,
      holgura: 0.5,
      margenIzquierdo: 4,
      margenDerecho: 2,
      radioDeMarca: null,
    };
    const rotulos = rotularCorte(elCorte(), anchos, ordenDeRotulos(elCorte(), new Set()), medidas);
    for (let k = 0.05; k < 40; k *= 1.07) {
      const visibles = elCorte().hitos.flatMap((hito) => {
        const rotulo = rotulos.get(hito.id);
        if (rotulo === undefined || rotulo.desde > k) return [];
        const ancho = anchos.get(hito.id) ?? 0;
        const inicio =
          rotulo.lado === 'derecha'
            ? k * hito.anio + medidas.separacion
            : k * hito.anio - medidas.separacion - ancho;
        return [{ carril: `${hito.estrato}·${hito.fila}`, inicio, fin: inicio + ancho }];
      });
      for (const a of visibles) {
        for (const b of visibles) {
          if (a !== b && a.carril === b.carril) {
            expect(Math.max(b.inicio - a.fin, a.inicio - b.fin)).toBeGreaterThanOrEqual(
              medidas.holgura - 1e-6,
            );
          }
        }
      }
    }
    expect([...rotulos.values()].every(({ desde }) => Number.isFinite(desde))).toBe(true);
  });
});

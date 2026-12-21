import { fc, test } from '@fast-check/vitest';
import { describe, expect } from 'vitest';
import type { Nivel, Recurso } from '#dominio/catalogo/recurso.ts';
import { obra } from './_pruebas/obras.ts';
import { NIVELES_EN_ORDEN, ordenDeLectura } from './lectura.ts';

const nivel = fc.constantFrom<Nivel>('introductorio', 'intermedio', 'avanzado', 'consulta');
const titulo = fc.constantFrom('Árboles', 'arboles', 'Ch. 9', 'Ch. 10', 'Zeta', 'alfa', 'B-Trees');

/** Obras con identificadores distintos y requisitos entre ellas, que pueden formar círculos. */
const grupo = fc
  .array(
    fc.record({
      nivel,
      titulo,
      anio: fc.integer({ min: 1960, max: 2026 }),
      antes: fc.integer({ min: 0, max: 30 }),
      requisitos: fc.array(fc.nat(19), { maxLength: 3 }),
    }),
    { maxLength: 20 },
  )
  .map((datos): readonly Recurso[] =>
    datos.map((uno, indice) =>
      obra({
        id: `o${indice}`,
        nivel: uno.nivel,
        titulo: uno.titulo,
        anio: uno.anio,
        anioOriginal: uno.anio - uno.antes,
        prerrequisitos: uno.requisitos
          .filter((otro) => otro < datos.length)
          .map((otro) => ({ clase: 'obra' as const, id: `o${otro}` })),
      }),
    ),
  );

const sinRequisitos = (obras: readonly Recurso[]) => obras.map((una) => ({ ...una, prerrequisitos: [] }));

/** Ida y vuelta por los requisitos: `desde` llega a `hasta` si hay un camino de «pide leer». */
function llega(obras: readonly Recurso[], desde: string, hasta: string): boolean {
  const pide = new Map(
    obras.map((una) => [una.id, una.prerrequisitos.flatMap((p) => (p.clase === 'obra' ? [p.id] : []))]),
  );
  const vistos = new Set<string>();
  const pendientes = [desde];
  for (let actual = pendientes.pop(); actual !== undefined; actual = pendientes.pop()) {
    if (actual === hasta) return true;
    if (vistos.has(actual)) continue;
    vistos.add(actual);
    pendientes.push(...(pide.get(actual) ?? []));
  }
  return false;
}

const colacion = new Intl.Collator('es', { sensitivity: 'base', numeric: true });

describe('leyes del orden de lectura', () => {
  test.prop([grupo])('es una permutación de las obras', (obras) => {
    expect([...ordenDeLectura(obras)].sort()).toEqual(obras.map((una) => una.id).sort());
  });

  const barajado = grupo.chain((obras) =>
    fc.tuple(
      fc.constant(obras),
      fc.shuffledSubarray([...obras], { minLength: obras.length, maxLength: obras.length }),
    ),
  );

  test.prop([barajado])('no depende del orden en que llegan las obras', ([obras, barajadas]) => {
    expect(ordenDeLectura(barajadas)).toEqual(ordenDeLectura(obras));
  });

  test.prop([grupo])('sin requisitos, es ordenar por nivel, año, edición y título', (conRequisitos) => {
    const obras = sinRequisitos(conRequisitos);
    const esperado = [...obras]
      .sort(
        (a, b) =>
          NIVELES_EN_ORDEN.indexOf(a.nivel) - NIVELES_EN_ORDEN.indexOf(b.nivel) ||
          a.anioOriginal - b.anioOriginal ||
          a.anio - b.anio ||
          colacion.compare(a.titulo, b.titulo) ||
          (a.id < b.id ? -1 : 1),
      )
      .map((una) => una.id);
    expect(ordenDeLectura(obras)).toEqual(esperado);
  });

  test.prop([grupo])('cada obra va después de lo que pide, salvo que se pidan en círculo', (obras) => {
    const lugar = new Map(ordenDeLectura(obras).map((id, indice) => [id, indice]));
    for (const una of obras) {
      for (const requisito of una.prerrequisitos) {
        if (requisito.clase !== 'obra' || requisito.id === una.id) continue;
        if (llega(obras, requisito.id, una.id)) continue;
        expect(lugar.get(requisito.id)).toBeLessThan(lugar.get(una.id) ?? -1);
      }
    }
  });
});

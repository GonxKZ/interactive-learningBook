/**
 * El capítulo dice que en la disección del programa se puede señalar cualquier palabra y cualquier signo.
 * Aquí se comprueba que es verdad, y que el programa desmontado es el mismo que se compila.
 */
import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import type { Tramo } from '#dominio/evidencia/evidencia.ts';
import { defectosDeAnatomia } from '#dominio/anatomia/defectos.ts';
import diseccion from '../../contenido/disecciones/dis-primer-programa.ts';

const programa = new URL('../../ejemplos/leer-un-programa/particulas/particulas.c', import.meta.url);
const lineas = diseccion.texto.split('\n');

const contiene = (fuera: Tramo, dentro: Tramo): boolean =>
  (fuera.linea < dentro.linea || (fuera.linea === dentro.linea && fuera.columna <= dentro.columna)) &&
  (fuera.lineaFinal > dentro.lineaFinal ||
    (fuera.lineaFinal === dentro.lineaFinal && fuera.columnaFinal >= dentro.columnaFinal));

/** Lo que cubren las piezas que abarcan trozos grandes, que no cuentan como explicación de un signo. */
const GRANDES = new Set(['programa', 'main', 'paso', 'dibujar', 'buscar']);

describe('la disección del primer programa', () => {
  it('desmonta el mismo archivo que se compila', () => {
    expect(diseccion.texto).toBe(readFileSync(programa, 'utf8'));
  });

  it('no tiene defectos en su anatomía', () => {
    expect(defectosDeAnatomia(diseccion)).toEqual([]);
  });

  it('coloca cada parte dentro de la pieza que la contiene', () => {
    const fuera = diseccion.piezas.filter(
      ({ id, padre }) =>
        padre !== null &&
        !(diseccion.tramos[id] ?? []).every((tramo) =>
          diseccion.tramos[padre]?.some((suyo) => contiene(suyo, tramo)),
        ),
    );
    expect(fuera.map(({ id }) => id)).toEqual([]);
  });

  it('explica cada palabra y cada signo', () => {
    const cubiertos = Object.entries(diseccion.tramos).flatMap(([id, tramos]) =>
      GRANDES.has(id) ? [] : [...tramos],
    );
    const mudos = lineas.flatMap((linea, lugar) =>
      [...linea.matchAll(/\w+|[^\s\w]/gu)].flatMap(({ 0: signo, index }) => {
        const tramo = {
          linea: lugar + 1,
          columna: index + 1,
          lineaFinal: lugar + 1,
          columnaFinal: index + 1 + signo.length,
        };
        return cubiertos.some((uno) => contiene(uno, tramo)) ? [] : [`${String(lugar + 1)}: ${signo}`];
      }),
    );
    expect(mudos).toEqual([]);
  });

  it('enseña los tres oficios del asterisco donde los tiene', () => {
    const lineasDe = (id: string): readonly number[] =>
      (diseccion.tramos[id] ?? []).map(({ linea }) => linea);
    expect(lineasDe('asterisco-del-tipo')).toEqual([12, 14, 43, 50, 57, 80]);
    expect(lineasDe('asterisco-que-sigue')).toEqual([51]);
    expect(lineasDe('asterisco-que-multiplica')).toEqual([35]);
  });
});

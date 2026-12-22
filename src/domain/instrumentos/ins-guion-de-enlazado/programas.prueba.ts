import { describe, expect, it } from 'vitest';
import { COMPILADOS } from './_pruebas/compilados.ts';
import { PROGRAMAS } from './programas.ts';
import type { IdDePrograma } from './programas.ts';

/** Los archivos de cada programa, en el orden en que se le dan al enlazador. */
const ARCHIVOS: readonly (readonly [IdDePrograma, readonly string[]])[] = [
  ['caja', ['caja.o', 'main.o', 'arranque.o']],
  ['con-paredes', ['caja-con-paredes.o', 'main.o', 'arranque.o']],
  ['recorrido', ['caja.o', 'main-largo.o', 'arranque.o']],
];

describe('los archivos compilados son los que da `llvm-readelf`', () => {
  it.each(ARCHIVOS)('%s', (id, archivos) => {
    const { entradas, pide } = PROGRAMAS[id];
    expect(
      entradas.map(({ archivo, nombre, tamano, alineacion, conBytes }) => [
        archivo,
        nombre,
        conBytes,
        tamano,
        alineacion,
      ]),
    ).toEqual(
      archivos.flatMap((archivo) =>
        (COMPILADOS[archivo]?.secciones ?? []).map(([nombre, tipo, tamano, alineacion]) => [
          archivo,
          nombre,
          tipo !== 'NOBITS',
          tamano,
          alineacion,
        ]),
      ),
    );
    const definidos = new Set(entradas.flatMap(({ simbolos }) => simbolos.map(({ nombre }) => nombre)));
    const pedidos = new Set(archivos.flatMap((archivo) => COMPILADOS[archivo]?.pide ?? []));
    expect(pide.toSorted()).toEqual([...pedidos].filter((nombre) => !definidos.has(nombre)).toSorted());
  });

  it('cada partícula empieza en su casilla y con su sentido', () => {
    const cajas = Object.values(PROGRAMAS).map(({ caja }) => caja);
    expect(cajas).toEqual(cajas.map(() => [0, 1, 3, -1, 7, 1, 9, -1]));
    expect(Object.values(PROGRAMAS).map(({ pasos }) => pasos)).toEqual([10, 10, 2100]);
  });
});

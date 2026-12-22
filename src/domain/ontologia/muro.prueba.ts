import { describe, expect, it } from 'vitest';
import { levantarMuro, seCaen } from './muro.ts';
import { crearRed } from './red.ts';

/** `a: 'b c'` quiere decir que para entender «a» hacen falta «b» y «c». */
const red = (apoyos: Readonly<Record<string, string>>) =>
  crearRed(
    Object.entries(apoyos).map(([id, necesita]) => ({
      id,
      nombre: id,
      vecinos: necesita
        .split(' ')
        .filter((otro) => otro !== '')
        .map((termino) => ({ termino, vinculo: 'presupone' as const, explicacion: 'Porque sí.' })),
    })),
  );
const obra = { ancho: () => 10, total: 40, filas: 4, cimientos: 2 };
const dibujo = (muro: ReturnType<typeof levantarMuro>): readonly string[] =>
  muro.map(({ id, fila, desde, hasta }) => `${id} ${fila} ${desde}-${hasta}`);

describe('un muro de palabras', () => {
  it('pone abajo las que más sostienen y encima las que descansan en ellas', () => {
    const memoria = red({
      memoria: '',
      direccion: 'memoria',
      puntero: 'direccion',
      tipo: '',
      array: 'tipo',
      suelta: '',
    });
    expect(dibujo(levantarMuro(memoria, obra))).toEqual([
      'memoria 0 0-20',
      'direccion 1 2-18',
      'puntero 2 2-18',
      'tipo 0 20-40',
      'array 1 22-38',
    ]);
  });

  it('no pone una palabra que necesita dos piedras de columnas distintas', () => {
    const cruzada = red({ memoria: '', byte: 'memoria', tipo: '', array: 'tipo', objeto: 'memoria tipo' });
    const muro = levantarMuro(cruzada, obra);
    expect(muro.map(({ id }) => id)).not.toContain('objeto');
    expect(seCaen(muro, 'memoria')).toEqual(['byte']);
  });

  it('no repite cimientos que sostienen lo mismo', () => {
    const gemelas = red({
      localidad: '',
      latencia: '',
      cache: 'localidad latencia',
      tlb: 'cache',
      tipo: '',
      array: 'tipo',
    });
    expect(
      levantarMuro(gemelas, obra)
        .filter(({ fila }) => fila === 0)
        .map(({ id }) => id),
    ).toEqual(['latencia', 'tipo']);
  });

  it('se queda en las filas y en el ancho que hay', () => {
    const torre = red({ a: '', b: 'a', c: 'b', d: 'c', e: 'a' });
    expect(levantarMuro(torre, { ...obra, filas: 2 }).map(({ id }) => id)).toEqual(['a', 'b', 'e']);
    expect(levantarMuro(torre, { ...obra, total: 15 }).map(({ id }) => id)).toEqual(['a', 'b', 'c', 'd']);
    expect(levantarMuro(red({}), obra)).toEqual([]);
  });
});

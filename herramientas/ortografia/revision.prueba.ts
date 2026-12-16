import { describe, expect, it } from 'vitest';
import { grafoMinimo } from './_pruebas/grafo-minimo.ts';
import { leerCorrecciones } from './correcciones.ts';
import { leerGrafo } from './grafo.ts';
import { revisar } from './revision.ts';
import { sellar } from './sello.ts';

const grafo = leerGrafo(grafoMinimo());
const original = { grafo, sha256: 'a'.repeat(64) };
const correcciones = leerCorrecciones({
  'ms-1960-a': { title: 'Lisp y recolección de basura' },
  'track-01': { description: 'Recorrido desde la lógica booleana hasta la recolección de basura.' },
});
const sello = sellar(grafo, correcciones, original.sha256);

describe('revisar con el grafo original en disco', () => {
  it('da por buenas unas correcciones selladas que respetan el original y propone el mismo sello', () => {
    const revision = revisar({ correcciones, sello, original });
    expect(revision.defectos).toEqual([]);
    expect(revision.defectosDelSello).toEqual([]);
    expect(revision.selloNuevo).toEqual(sello);
  });

  it('señala la corrección que cambia una letra y no propone sello', () => {
    const malas = leerCorrecciones({ 'ms-1960-a': { title: 'Lisp y la recolección de basura' } });
    const revision = revisar({ correcciones: malas, sello, original });
    expect(revision.defectos).toHaveLength(1);
    expect(revision.defectos[0]).toMatch(/ms-1960-a · title/u);
    expect(revision.selloNuevo).toBeNull();
  });

  it('señala también los defectos de forma', () => {
    const desordenadas = leerCorrecciones({
      'track-01': { description: 'Recorrido desde la lógica booleana hasta la recolección de basura.' },
      'ms-1960-a': { title: 'Lisp y recolección de basura' },
    });
    const revision = revisar({ correcciones: desordenadas, sello, original });
    expect(revision.defectos).toHaveLength(1);
    expect(revision.defectos[0]).toMatch(/orden/u);
  });

  it('avisa de que el grafo original cambió desde que se selló, y propone el sello nuevo', () => {
    const otroGrafo = { grafo, sha256: 'b'.repeat(64) };
    const revision = revisar({ correcciones, sello, original: otroGrafo });
    expect(revision.defectos).toEqual([]);
    expect(revision.defectosDelSello).toHaveLength(1);
    expect(revision.defectosDelSello[0]).toMatch(/grafo original ha cambiado/u);
    expect(revision.selloNuevo).toEqual({ ...sello, sha256DelGrafo: 'b'.repeat(64) });
  });

  it('busca lo que parece mal también en los textos que nadie ha corregido', () => {
    const { avisos } = revisar({ correcciones, sello, original });
    const hayAvisoEn = (donde: string): boolean => avisos.some((aviso) => aviso.startsWith(donde));
    expect(hayAvisoEn('ms-1960-a · mechanism_or_pattern: «Recoleccion»')).toBe(true);
    expect(hayAvisoEn('ms-1960-a · title')).toBe(false);
  });
});

describe('revisar sin la biblioteca', () => {
  it('comprueba las correcciones contra el sello', () => {
    const revision = revisar({ correcciones, sello, original: null });
    expect(revision.defectos).toEqual([]);
    expect(revision.defectosDelSello).toEqual([]);
    expect(revision.selloNuevo).toBeNull();
  });

  it('señala unas correcciones que cambiaron después de sellar', () => {
    const cambiadas = leerCorrecciones({ 'ms-1960-a': { title: 'Lisp y recolección de basuras' } });
    const revision = revisar({ correcciones: cambiadas, sello, original: null });
    expect(revision.defectosDelSello).toHaveLength(1);
  });

  it('pide el sello si no existe', () => {
    const revision = revisar({ correcciones, sello: null, original: null });
    expect(revision.defectosDelSello).toHaveLength(1);
    expect(revision.defectosDelSello[0]).toMatch(/sello\.json.*--sellar/u);
  });

  it('busca lo que parece mal en las propias correcciones', () => {
    const conErrata = leerCorrecciones({ 'ms-1960-a': { title: 'Lisp y recoleccion de basura en 1960' } });
    const revision = revisar({ correcciones: conErrata, sello: null, original: null });
    expect(revision.avisos).toHaveLength(1);
    expect(revision.avisos[0]).toMatch(/ms-1960-a · title.*«recoleccion»/u);
  });
});

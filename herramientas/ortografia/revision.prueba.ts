import { describe, expect, it } from 'vitest';
import { grafoMinimo } from './_pruebas/grafo-minimo.ts';
import { leerCorrecciones } from './correcciones.ts';
import { leerGrafo } from './grafo.ts';
import { revisar } from './revision.ts';

const grafo = leerGrafo(grafoMinimo());
const correcciones = leerCorrecciones({
  'ms-1960-a': { title: 'Lisp y recolección de basura' },
  'track-01': { description: 'Recorrido desde la lógica booleana hasta la recolección de basura.' },
});

describe('revisar las correcciones', () => {
  it('da por buenas las que respetan el original', () => {
    expect(revisar({ correcciones, grafo }).defectos).toEqual([]);
  });

  it('señala la que cambia una letra', () => {
    const malas = leerCorrecciones({ 'ms-1960-a': { title: 'Lisp y la recolección de basura' } });
    const { defectos } = revisar({ correcciones: malas, grafo });
    expect(defectos).toHaveLength(1);
    expect(defectos[0]).toMatch(/ms-1960-a · title/u);
  });

  it('señala también los defectos de forma', () => {
    const desordenadas = leerCorrecciones({
      'track-01': { description: 'Recorrido desde la lógica booleana hasta la recolección de basura.' },
      'ms-1960-a': { title: 'Lisp y recolección de basura' },
    });
    const { defectos } = revisar({ correcciones: desordenadas, grafo });
    expect(defectos).toHaveLength(1);
    expect(defectos[0]).toMatch(/orden/u);
  });

  it('busca lo que parece mal también en los textos que nadie ha corregido', () => {
    const { avisos } = revisar({ correcciones, grafo });
    const hayAvisoEn = (donde: string): boolean => avisos.some((aviso) => aviso.startsWith(donde));
    expect(hayAvisoEn('ms-1960-a · mechanism_or_pattern: «Recoleccion»')).toBe(true);
    expect(hayAvisoEn('ms-1960-a · title')).toBe(false);
  });
});

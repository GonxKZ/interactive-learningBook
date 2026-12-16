/**
 * Comprueba los datos de verdad: datos/ortografia/grafo.es.json y su sello. Sin la biblioteca en disco
 * (como en la integración continua) comprueba la forma y el sello; con ella, también cada corrección
 * contra su texto original.
 */
import { describe, expect, it } from 'vitest';
import { cargar } from './archivos.ts';
import { revisar } from './revision.ts';

const { entrada, biblioteca } = cargar(process.env['BIBLIOTECA_RAIZ']);
const revision = revisar(entrada);

describe('datos/ortografia/grafo.es.json', () => {
  it('no tiene defectos (con la biblioteca, tampoco frente al grafo original)', () => {
    expect(revision.defectos).toEqual([]);
  });

  it('corresponde al sello', () => {
    expect(revision.defectosDelSello).toEqual([]);
  });

  it('no añade signos de apertura: ningún texto del grafo es una pregunta ni una exclamación', () => {
    const textos = [...entrada.correcciones.values()].flatMap((campos) => [...campos.values()]);
    expect(textos.filter((texto) => /[¿¡]/u.test(texto))).toEqual([]);
  });

  it.skipIf(biblioteca === null)('lleva el sello que sale del grafo original que hay en disco', () => {
    expect(revision.selloNuevo).toEqual(entrada.sello);
  });
});

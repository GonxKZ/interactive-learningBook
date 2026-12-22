/**
 * Los datos de verdad: cada texto de datos/ortografia/grafo.es.json, comparado con su original. Los
 * originales están en la instantánea, así que esto se comprueba igual en la integración continua.
 */
import { describe, expect, it } from 'vitest';
import { cargar } from './archivos.ts';
import { revisar } from './revision.ts';

describe('datos/ortografia/grafo.es.json', () => {
  it('no tiene defectos frente a los textos originales', async () => {
    expect(revisar(await cargar(process.cwd())).defectos).toEqual([]);
  });

  it('se compara con todos los textos del grafo', async () => {
    const { grafo } = await cargar(process.cwd());
    const textos = [...grafo.textos.values()].reduce((suma, campos) => suma + campos.size, 0);
    expect(textos).toBe(1715);
    expect(grafo.compuestas).toHaveLength(158);
  });
});

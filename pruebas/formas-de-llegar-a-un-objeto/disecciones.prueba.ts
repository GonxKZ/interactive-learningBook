/** La disección desmonta la línea que se ha compilado en `crece.c`, y no una versión parecida. */
import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import diseccion from '#contenido/disecciones/dis-puntero-a-un-elemento.ts';
import { defectosDeAnatomia } from '#dominio/anatomia/defectos.ts';

describe('dis-puntero-a-un-elemento', () => {
  it('su texto está tal cual en el programa', () => {
    const programa = readFileSync('ejemplos/formas-de-llegar-a-un-objeto/crece/crece.c', 'utf8');
    expect(programa).toContain(diseccion.texto.trim());
  });

  it('explica cada pieza y la une a otras', () => {
    expect(defectosDeAnatomia(diseccion)).toEqual([]);
  });

  it('cada pieza señala un trozo del texto', () => {
    const trozos = Object.fromEntries(
      Object.entries(diseccion.tramos).map(([id, [tramo]]) => [
        id,
        tramo && diseccion.texto.slice(tramo.columna - 1, tramo.columnaFinal - 1),
      ]),
    );
    expect(Object.keys(trozos).sort()).toEqual(diseccion.piezas.map(({ id }) => id).sort());
    expect(trozos).toEqual({
      tipo: 'struct particula',
      asterisco: '*',
      nombre: 'vigilada',
      igual: '=',
      direccion: '&caja.datos[2]',
      'direccion/et': '&',
      'direccion/caja': 'caja',
      'direccion/datos': '.datos',
      'direccion/casilla': '[2]',
      'punto-y-coma': ';',
    });
  });
});

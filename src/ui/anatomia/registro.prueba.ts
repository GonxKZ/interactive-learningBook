import { describe, expect, it } from 'vitest';
import { indexarAnatomia } from '#dominio/anatomia/anatomia.ts';
import { defectosDeRelato, relatoDe } from '#dominio/anatomia/relato.ts';
import { componerPorId, datosDeLamina, idsDeLaminas } from './registro.ts';

describe('las láminas del libro', () => {
  it('hay al menos una', () => {
    expect(idsDeLaminas().length).toBeGreaterThan(0);
  });

  it.each(idsDeLaminas())('«%s» se compone sin un solo problema', (id) => {
    expect(componerPorId(id).problemas).toEqual([]);
  });

  it.each(idsDeLaminas())('de cada pieza de «%s» se puede componer lo que se lee al llegar a ella', (id) => {
    const lamina = datosDeLamina(id);
    const indice = indexarAnatomia(lamina);
    const defectos = lamina.piezas.flatMap((pieza) =>
      defectosDeRelato(relatoDe(pieza, indice, lamina.matices), lamina),
    );
    expect(defectos).toEqual([]);
  });
});

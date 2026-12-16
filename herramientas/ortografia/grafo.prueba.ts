import { describe, expect, it } from 'vitest';
import { grafoMinimo } from './_pruebas/grafo-minimo.ts';
import { leerGrafo } from './grafo.ts';

describe('leerGrafo', () => {
  it('reúne los textos de cada elemento por su identificador y con el nombre original del campo', () => {
    const { textos } = leerGrafo(grafoMinimo());
    expect(textos.get('01_fundamentos')?.get('title')).toBe('Fundamentos de calculo');
    expect(textos.get('ms-1960-a')?.get('what_it_solved')).toBe('Inauguro la gestion automatica de memoria.');
    expect(textos.get('ms-1960-a')?.get('era')).toBe('Fundamentos (1936-1969)');
    expect(textos.get('e-3')?.get('rationale')).toBe('La recoleccion de Lisp inspira el marcado incremental');
    expect(textos.get('he-memoria')?.get('theme')).toBe('Desde paginas MMU hasta recolectores');
    expect(textos.get('track-01')?.get('level')).toBe('intro -> avanzado');
  });

  it('cuenta los textos de las cinco clases de elementos', () => {
    const { textos } = leerGrafo(grafoMinimo());
    const cuantos = [...textos.values()].reduce((suma, campos) => suma + campos.size, 0);
    // 2 de la carpeta, 7 por cada hito, 1 por arista, 2 de la hiperarista y 3 de la ruta.
    expect(cuantos).toBe(2 + 7 * 2 + 3 + 2 + 3);
  });

  it('deja fuera los campos que no son texto para el lector', () => {
    const { textos } = leerGrafo(grafoMinimo());
    expect(textos.get('01_fundamentos')?.has('pillar')).toBe(false);
    expect(textos.get('ms-1960-a')?.has('category')).toBe(false);
    expect(textos.get('track-01')?.has('direction')).toBe(false);
  });

  it('reconoce las aristas compuestas con textos de sus hitos y deja fuera las escritas a mano', () => {
    const { compuestas } = leerGrafo(grafoMinimo());
    expect(compuestas).toEqual([
      {
        id: 'e-1',
        rationale:
          '[Memoria y recoleccion] Pausas largas de recoleccion. -> Barreras de escritura y marcado incremental.',
        origen: { id: 'ms-1960-a', arco: 'Memoria y recoleccion', limite: 'Pausas largas de recoleccion.' },
        destino: { id: 'ms-1975-b', mecanismo: 'Barreras de escritura y marcado incremental.' },
      },
      {
        id: 'e-2',
        rationale: '[Memoria y recoleccion] Coste por cada escritura. -> Recoleccion automatica mark-sweep.',
        origen: { id: 'ms-1975-b', arco: 'Memoria y recoleccion', limite: 'Coste por cada escritura.' },
        destino: { id: 'ms-1960-a', mecanismo: 'Recoleccion automatica mark-sweep.' },
      },
    ]);
  });

  it('rechaza un grafo con un identificador repetido', () => {
    const grafo = grafoMinimo();
    grafo.hyperedges.push({ id: 'ms-1960-a', title: 'Otra', theme: 'Repetida', members: [] });
    expect(() => leerGrafo(grafo)).toThrow(/ms-1960-a/u);
  });

  it('rechaza un grafo al que le falta un texto y dice dónde', () => {
    const { milestones, ...resto } = grafoMinimo();
    const sinEra = milestones.map(({ era: _era, ...hito }) => hito);
    expect(() => leerGrafo({ ...resto, milestones: sinEra })).toThrow(
      'El grafo no tiene la forma esperada en «milestones.0.era», «milestones.1.era».',
    );
  });
});

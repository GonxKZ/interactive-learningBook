import { describe, expect, it } from 'vitest';
import { grafoMinimo } from './_pruebas/grafo-minimo.ts';
import { aplicar, defectosContraElGrafo, defectosDeForma, leerCorrecciones } from './correcciones.ts';
import { leerGrafo } from './grafo.ts';

const grafo = leerGrafo(grafoMinimo());

describe('leerCorrecciones', () => {
  it('conserva el orden del archivo, que es lo que se comprueba después', () => {
    const correcciones = leerCorrecciones({ 'ms-b': { title: 'Título' }, 'ms-a': { era: 'Era' } });
    expect([...correcciones.keys()]).toEqual(['ms-b', 'ms-a']);
    expect(correcciones.get('ms-a')?.get('era')).toBe('Era');
  });

  it('rechaza un valor que no es texto y dice dónde está', () => {
    expect(() => leerCorrecciones({ 'ms-1': { title: 3 } })).toThrow(
      'El archivo de correcciones no tiene la forma esperada en «ms-1.title».',
    );
  });

  it('rechaza una lista donde debería haber un objeto', () => {
    expect(() => leerCorrecciones([{ title: 'x' }])).toThrow(/forma/u);
  });
});

describe('defectosDeForma', () => {
  it('acepta identificadores y campos en orden, con texto en NFC', () => {
    const correcciones = leerCorrecciones({
      'e-1': { rationale: 'Atención' },
      'ms-1': { era: 'Ă', title: 'Ó' },
    });
    expect(defectosDeForma(correcciones)).toEqual([]);
  });

  it('señala identificadores fuera de orden', () => {
    const correcciones = { 'ms-a': { title: 'a' }, 'ms-c': { title: 'c' }, 'ms-b': { title: 'b' } };
    expect(defectosDeForma(leerCorrecciones(correcciones))).toEqual([
      'Los identificadores deben ir en orden alfabético; el primero fuera de sitio es «ms-c».',
    ]);
  });

  it('señala campos fuera de orden dentro de un elemento', () => {
    const defectos = defectosDeForma(leerCorrecciones({ 'ms-a': { title: 'a', era: 'b' } }));
    expect(defectos).toEqual([
      'ms-a: los campos deben ir en orden alfabético; el primero fuera de sitio es «title».',
    ]);
  });

  it('señala un elemento que no corrige ningún campo', () => {
    const defectos = defectosDeForma(leerCorrecciones({ 'ms-a': {} }));
    expect(defectos).toHaveLength(1);
    expect(defectos[0]).toMatch(/ms-a/u);
  });

  it('señala un texto con las tildes como marcas aparte (sin normalizar a NFC)', () => {
    const defectos = defectosDeForma(leerCorrecciones({ 'ms-a': { title: 'Compilación'.normalize('NFD') } }));
    expect(defectos).toHaveLength(1);
    expect(defectos[0]).toMatch(/ms-a · title.*NFC/u);
  });
});

describe('defectosContraElGrafo', () => {
  const buenas = {
    '01_fundamentos': { description: 'Computabilidad y lógica booleana.', title: 'Fundamentos de cálculo' },
    'track-01': { title: 'Ruta 1: de la lógica al recolector' },
  };

  it('acepta correcciones que solo ponen tildes', () => {
    expect(defectosContraElGrafo(grafo, leerCorrecciones(buenas))).toEqual([]);
  });

  it('señala un identificador que no está en el grafo', () => {
    const defectos = defectosContraElGrafo(
      grafo,
      leerCorrecciones({ 'ms-1999-inventado': { title: 'Título' } }),
    );
    expect(defectos).toHaveLength(1);
    expect(defectos[0]).toMatch(/ms-1999-inventado/u);
  });

  it.each(['pillar', 'tittle'])('señala el campo «%s», que no es un texto del elemento', (campo) => {
    const defectos = defectosContraElGrafo(
      grafo,
      leerCorrecciones({ '01_fundamentos': { [campo]: 'arch-hw' } }),
    );
    expect(defectos).toHaveLength(1);
    expect(defectos[0]).toMatch(new RegExp(`01_fundamentos · ${campo}`, 'u'));
  });

  it('señala una corrección que cambia letras, dice qué hace y muestra dónde', () => {
    const corregido = { '01_fundamentos': { title: 'Fundamentos del cálculo' } };
    expect(defectosContraElGrafo(grafo, leerCorrecciones(corregido))).toEqual([
      '01_fundamentos · title: cambia, quita o añade un carácter ' +
        '(«amentos de calculo» en el original, «amentos del cálculo» en la corrección).',
    ]);
  });

  it('señala una corrección que pone una marca que la regla no admite', () => {
    const negado = { '01_fundamentos': { description: 'Computabilidad y lógica booleana\u0338.' } };
    expect(defectosContraElGrafo(grafo, leerCorrecciones(negado))).toEqual([
      '01_fundamentos · description: pone una marca que la regla no admite ' +
        '(«ca booleana.» en el original, «ca booleana\u0338.» en la corrección).',
    ]);
  });

  it('señala una corrección idéntica al original, que sobra', () => {
    const defectos = defectosContraElGrafo(
      grafo,
      leerCorrecciones({ 'he-memoria': { title: 'Memoria y propiedad' } }),
    );
    expect(defectos).toHaveLength(1);
    expect(defectos[0]).toMatch(/he-memoria · title/u);
  });

  describe('aristas compuestas con textos de sus hitos', () => {
    const limite = { 'ms-1960-a': { new_limit_or_cost: 'Pausas largas de recolección.' } };

    it('exige que repitan la corrección del hito del que salen', () => {
      const defectos = defectosContraElGrafo(grafo, leerCorrecciones(limite));
      expect(defectos).toEqual([
        'e-1 · rationale: se escribió juntando textos de ms-1960-a y ms-1975-b, ' +
          'así que debe llevar sus mismas correcciones.',
      ]);
    });

    it('aceptan la corrección del mecanismo del hito de destino cuando la repiten', () => {
      const correcciones = leerCorrecciones({
        'e-2': {
          rationale:
            '[Memoria y recoleccion] Coste por cada escritura. -> Recolección automática mark-sweep.',
        },
        'ms-1960-a': { mechanism_or_pattern: 'Recolección automática mark-sweep.' },
      });
      expect(defectosContraElGrafo(grafo, correcciones)).toEqual([]);
    });

    it('aceptan la corrección cuando coincide con la del hito', () => {
      const correcciones = leerCorrecciones({
        'e-1': {
          rationale:
            '[Memoria y recoleccion] Pausas largas de recolección. -> Barreras de escritura y marcado incremental.',
        },
        ...limite,
      });
      expect(defectosContraElGrafo(grafo, correcciones)).toEqual([]);
    });

    it('no admiten una corrección propia que el hito no tiene', () => {
      const correcciones = leerCorrecciones({
        'e-2': {
          rationale:
            '[Memoria y recoleccion] Coste por cada escritura. -> Recolección automática mark-sweep.',
        },
      });
      const defectos = defectosContraElGrafo(grafo, correcciones);
      expect(defectos).toHaveLength(1);
      expect(defectos[0]).toMatch(/e-2 · rationale/u);
    });

    it('arrastran también la corrección del arco del hito de origen', () => {
      const correcciones = leerCorrecciones({
        'e-1': {
          rationale:
            '[Memoria y recolección] Pausas largas de recoleccion. -> Barreras de escritura y marcado incremental.',
        },
        'e-2': {
          rationale:
            '[Memoria y recolección] Coste por cada escritura. -> Recoleccion automatica mark-sweep.',
        },
        'ms-1960-a': { evolutionary_arc: 'Memoria y recolección' },
        'ms-1975-b': { evolutionary_arc: 'Memoria y recolección' },
      });
      expect(defectosContraElGrafo(grafo, correcciones)).toEqual([]);
    });
  });
});

describe('aplicar', () => {
  it('cambia solo los campos corregidos y deja el resto como en el original', () => {
    const textos = aplicar(
      grafo.textos,
      leerCorrecciones({ 'ms-1960-a': { title: 'Lisp y recolección de basura' } }),
    );
    expect(textos.get('ms-1960-a')?.get('title')).toBe('Lisp y recolección de basura');
    expect(textos.get('ms-1960-a')?.get('era')).toBe('Fundamentos (1936-1969)');
    expect(textos.get('ms-1975-b')?.get('title')).toBe('GC incremental');
    expect(grafo.textos.get('ms-1960-a')?.get('title')).toBe('Lisp y recoleccion de basura');
  });
});

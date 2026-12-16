import { describe, expect, it } from 'vitest';
import { alEmpezar, expresion, flexiones, formas } from './expresiones.ts';

const encontradas = (patron: RegExp, texto: string): string[] => [...texto.matchAll(patron)].map((m) => m[0]);

describe('expresiones hechas con frases', () => {
  it('encuentra la frase sin distinguir mayúsculas y con cualquier blanco entre palabras', () => {
    const patron = expresion(['cabe (destacar|señalar)']);
    expect(encontradas(patron, 'Cabe destacar que sí. Y cabe\n  señalar otra.')).toEqual([
      'Cabe destacar',
      'cabe\n  señalar',
    ]);
  });

  it('solo encuentra palabras enteras, también con tildes y eñes', () => {
    const patron = expresion(['año', 'útil']);
    expect(encontradas(patron, 'Un año útil, no un añojo inútil ni un daño. ÚTIL.')).toEqual([
      'año',
      'útil',
      'ÚTIL',
    ]);
  });

  it('una frase que empieza por un signo puede ir pegada a la palabra anterior', () => {
    expect(
      encontradas(expresion([', destacando', '¿listo\\?']), 'Lo diseñó, destacando poco. ¿Listo?'),
    ).toEqual([', destacando', '¿Listo?']);
    expect(encontradas(expresion([', destacando']), 'Lo diseñó, destacandose.')).toEqual([]);
  });

  it('admite varias frases y partes opcionales', () => {
    const patron = expresion(['es (muy )?importante', 'vale la pena']);
    expect(encontradas(patron, 'Es importante, es muy importante y vale la pena.')).toEqual([
      'Es importante',
      'es muy importante',
      'vale la pena',
    ]);
  });
});

describe('frases al empezar', () => {
  it('solo encuentra la frase al principio del texto, aunque vaya tras signos de apertura', () => {
    const patron = alEmpezar(['en (resumen|suma)']);
    expect(patron.exec('En suma, nada.')?.[0]).toBe('En suma');
    const trasSignos = patron.exec('¿«En resumen»?');
    expect([trasSignos?.[0], trasSignos?.index]).toEqual(['En resumen', 2]);
    expect(patron.exec('Vale en suma, nada.')).toBeNull();
    expect(patron.exec('En sumatorio.')).toBeNull();
  });
});

describe('formas de un verbo', () => {
  const todas = (verbo: string, ...irregulares: string[]): RegExp =>
    expresion([formas(verbo, ...irregulares)]);

  it('da las formas de un verbo en -ar que aparecen en las frases hechas', () => {
    const formasDeAr = [
      'desempeña',
      'desempeñan',
      'desempeñó',
      'desempeñaron',
      'desempeñaba',
      'desempeñaban',
      'desempeñará',
      'desempeñarán',
      'desempeñaría',
      'desempeñarían',
      'desempeñe',
      'desempeñen',
      'desempeñando',
      'desempeñado',
      'desempeñada',
      'desempeñados',
      'desempeñadas',
      'desempeñar',
      'desempeñara',
      'desempeñaran',
    ];
    const patron = todas('desempeñar');
    for (const forma of formasDeAr) expect(encontradas(patron, `Lo ${forma} bien.`)).toEqual([forma]);
    expect(encontradas(patron, 'desempeño desempeñamos desempeñ')).toEqual([]);
  });

  it('da las formas de un verbo en -er', () => {
    const formasDeEr = [
      'pone',
      'ponen',
      'ponió',
      'ponieron',
      'ponía',
      'ponían',
      'ponerá',
      'ponerán',
      'ponería',
      'ponerían',
      'pona',
      'ponan',
      'poniendo',
      'ponido',
      'ponida',
      'ponidos',
      'ponidas',
      'poner',
      'poniera',
      'ponieran',
    ];
    const patron = todas('poner');
    for (const forma of formasDeEr) expect(encontradas(patron, `Lo ${forma} bien.`)).toEqual([forma]);
  });

  it('da las formas de un verbo en -ir, con sus terminaciones propias', () => {
    const patron = todas('erigir');
    for (const forma of [
      'erige',
      'erigió',
      'erigirá',
      'erigiría',
      'erigiendo',
      'erigido',
      'erigir',
      'erigiera',
    ]) {
      expect(encontradas(patron, `se ${forma} como`)).toEqual([forma]);
    }
    expect(encontradas(patron, 'erigerá erigería')).toEqual([]);
  });

  it('añade las formas irregulares que se le den', () => {
    const patron = todas('jugar', 'juega', 'juegan');
    expect(encontradas(patron, 'juega, juegan, jugó y jugaba')).toEqual([
      'juega',
      'juegan',
      'jugó',
      'jugaba',
    ]);
  });
});

describe('flexiones de un adjetivo o un nombre', () => {
  it('da el género y el número según cómo termina', () => {
    expect(flexiones('rápido')).toEqual(['rápido', 'rápida', 'rápidos', 'rápidas']);
    expect(flexiones('innovador')).toEqual(['innovador', 'innovadora', 'innovadores', 'innovadoras']);
    expect(flexiones('eficaz')).toEqual(['eficaz', 'eficaces']);
    expect(flexiones('potente')).toEqual(['potente', 'potentes']);
    expect(flexiones('versátil')).toEqual(['versátil', 'versátiles']);
  });
});

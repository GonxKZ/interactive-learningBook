import { describe, expect, it } from 'vitest';
import { CLASES_DE_ELEMENTO } from '#dominio/conexiones/conexiones.ts';
import { hallazgo } from './_pruebas/hallazgos.ts';
import { CAJONES, cajonDe, clasesDe, fundir, repartir } from './cajones.ts';
import type { Monton } from './cajones.ts';

const resumir = (montones: readonly Monton[]): readonly (readonly [string, readonly string[], boolean])[] =>
  montones.map(({ cajon, hallazgos, hayMas }) => [cajon, hallazgos.map(({ elemento }) => elemento), hayMas]);

describe('en qué cajón va cada clase', () => {
  it('todas tienen uno, y el cajón sabe cuáles son las suyas', () => {
    for (const clase of CLASES_DE_ELEMENTO) expect(clasesDe(cajonDe(clase))).toContain(clase);
    expect(CAJONES.flatMap((cajon) => clasesDe(cajon)).toSorted()).toEqual(CLASES_DE_ELEMENTO.toSorted());
  });

  it('los apartados van con su capítulo, y las piezas con su lámina', () => {
    expect(cajonDe('seccion')).toBe(cajonDe('capitulo'));
    expect(cajonDe('pieza')).toBe(cajonDe('lamina'));
    expect(cajonDe('termino')).not.toBe(cajonDe('capitulo'));
  });
});

describe('repartir los resultados', () => {
  it('abre con el cajón del mejor resultado y deja los demás en su orden de siempre', () => {
    const montones = repartir(
      [
        hallazgo('lamina:lam-tlb'),
        hallazgo('recurso:07-hennessy'),
        hallazgo('capitulo:tlb'),
        hallazgo('termino:tlb'),
        hallazgo('pieza:lam-tlb#entrada'),
        hallazgo('seccion:tlb#dentro'),
      ],
      5,
    );
    expect(resumir(montones)).toEqual([
      ['laminas', ['lamina:lam-tlb', 'pieza:lam-tlb#entrada'], false],
      ['terminos', ['termino:tlb'], false],
      ['capitulos', ['capitulo:tlb', 'seccion:tlb#dentro'], false],
      ['biblioteca', ['recurso:07-hennessy'], false],
    ]);
  });

  it('de cada cajón enseña unos pocos y dice si hay más', () => {
    const muchos = ['a', 'b', 'c'].map((nombre) => hallazgo(`termino:${nombre}`));
    expect(resumir(repartir(muchos, 2))).toEqual([['terminos', ['termino:a', 'termino:b'], true]]);
    expect(resumir(repartir(muchos, 3))).toEqual([
      ['terminos', ['termino:a', 'termino:b', 'termino:c'], false],
    ]);
  });

  it('sin resultados no hay cajones', () => {
    expect(repartir([], 5)).toEqual([]);
  });
});

describe('cuando llegan más nombres para lo mismo', () => {
  const antes = repartir([hallazgo('capitulo:tlb'), hallazgo('termino:tlb'), hallazgo('termino:tlb-l2')], 3);

  it('lo que se veía sigue en su orden y lo nuevo va detrás', () => {
    const ahora = [
      hallazgo('termino:tlb-l2'),
      hallazgo('pieza:lam-tlb#entrada'),
      hallazgo('seccion:tlb#dentro'),
      hallazgo('termino:tlb'),
      hallazgo('capitulo:tlb'),
    ];
    expect(resumir(fundir(antes, ahora, 3))).toEqual([
      ['capitulos', ['capitulo:tlb', 'seccion:tlb#dentro'], false],
      ['terminos', ['termino:tlb', 'termino:tlb-l2'], false],
      ['laminas', ['pieza:lam-tlb#entrada'], false],
    ]);
  });

  it('un cajón lleno no echa a nadie: dice que hay más', () => {
    const ahora = ['x', 'y', 'tlb', 'tlb-l2'].map((nombre) => hallazgo(`termino:${nombre}`));
    expect(resumir(fundir(antes, ahora, 3))[1]).toEqual([
      'terminos',
      ['termino:tlb', 'termino:tlb-l2', 'termino:x'],
      true,
    ]);
  });

  it('un cajón que ya tenía más lo sigue diciendo', () => {
    const lleno = repartir([hallazgo('termino:a'), hallazgo('termino:b')], 1);
    expect(resumir(fundir(lleno, [hallazgo('termino:a')], 1))).toEqual([['terminos', ['termino:a'], true]]);
  });
});

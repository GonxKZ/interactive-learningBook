import { fc, test } from '@fast-check/vitest';
import { describe, expect, it } from 'vitest';
import { apartadosLeidos, retomar, seguirLeyendo, vistaDe } from './leido.ts';
import type { Extension, Titulo, Tramo } from './leido.ts';

/** Ocho bloques en cinco páginas. El 3 empieza en la segunda y acaba en la cuarta. */
const BLOQUES: readonly Extension[] = [
  { desde: 1, hasta: 1 },
  { desde: 1, hasta: 1 },
  { desde: 2, hasta: 2 },
  { desde: 2, hasta: 4 },
  { desde: 4, hasta: 4 },
  { desde: 4, hasta: 4 },
  { desde: 5, hasta: 5 },
  { desde: 5, hasta: 5 },
];
const TITULOS: readonly Titulo[] = [
  { id: 'uno', bloque: 1 },
  { id: 'dos', bloque: 4 },
  { id: 'tres', bloque: 6 },
];
const leer = (paginas: readonly number[], bloques = BLOQUES): Tramo | null =>
  paginas.reduce<Tramo | null>((tramo, pagina) => seguirLeyendo(tramo, vistaDe(bloques, [pagina])), null);
const leidos = (paginas: readonly number[]): readonly string[] => {
  const tramo = leer(paginas);
  return tramo === null ? [] : apartadosLeidos(tramo, TITULOS, BLOQUES.length);
};

/** Un capítulo cualquiera: cada bloque empieza donde acaba el anterior o en la página siguiente. */
const capitulo = fc
  .array(fc.record({ salto: fc.nat({ max: 1 }), largo: fc.nat({ max: 3 }), titulo: fc.boolean() }), {
    minLength: 1,
    maxLength: 30,
  })
  .map((trozos) => {
    let pagina = 1;
    const bloques = trozos.map(({ salto, largo }) => {
      const desde = pagina + salto;
      pagina = desde + largo;
      return { desde, hasta: pagina };
    });
    const titulos = trozos.flatMap(({ titulo }, bloque) => (titulo ? [{ id: `t${bloque}`, bloque }] : []));
    return { bloques, titulos, paginas: Array.from({ length: pagina }, (_, i) => i + 1) };
  });

describe('apartados leídos', () => {
  it('un apartado está leído cuando se han visto todas sus páginas', () => {
    expect(leidos([1])).toEqual([]);
    expect(leidos([1, 2, 3])).toEqual([]);
    expect(leidos([1, 2, 3, 4])).toEqual(['uno', 'dos']);
    expect(leidos([1, 2, 3, 4, 5])).toEqual(['uno', 'dos', 'tres']);
  });

  it('saltarse una página corta el tramo', () => {
    expect(leidos([1, 2, 4])).toEqual(['uno', 'dos']);
    expect(leidos([1, 4, 5])).toEqual(['dos', 'tres']);
    expect(leidos([1, 5])).toEqual(['tres']);
  });

  it('volver una página atrás no borra lo que se llevaba', () => {
    expect(leidos([1, 2, 1, 2, 3, 4])).toEqual(['uno', 'dos']);
  });

  it('a dos páginas, cuentan las dos', () => {
    const vista = vistaDe(BLOQUES, [3, 4]);
    expect(vista).toEqual({ asoma: 3, empieza: 4, acaba: 5 });
    expect(vistaDe(BLOQUES, [9])).toEqual({ asoma: 8, empieza: 8, acaba: 7 });
  });

  it('quien retoma un apartado por la mitad lo termina', () => {
    const vista = vistaDe(BLOQUES, [3]);
    expect(retomar(TITULOS, vista)).toEqual({ desde: 1, hasta: 2 });
    const tramo = seguirLeyendo(seguirLeyendo(retomar(TITULOS, vista), vista), vistaDe(BLOQUES, [4]));
    expect(apartadosLeidos(tramo, TITULOS, BLOQUES.length)).toEqual(['uno', 'dos']);
    expect(retomar([], vista)).toBeNull();
  });

  test.prop([capitulo])('pasando todas las páginas se leen todos', ({ bloques, titulos, paginas }) => {
    const tramo = leer(paginas, bloques) ?? { desde: 0, hasta: -1 };
    expect(apartadosLeidos(tramo, titulos, bloques.length)).toEqual(titulos.map(({ id }) => id));
  });

  test.prop([capitulo, fc.nat()])(
    'el apartado que tiene un bloque entero en la página que no se ha visto no está leído',
    ({ bloques, titulos, paginas }, cual) => {
      const saltada = paginas[cual % paginas.length] ?? 1;
      const tramo = leer(
        paginas.filter((pagina) => pagina !== saltada),
        bloques,
      ) ?? { desde: 0, hasta: -1 };
      const ocultos = bloques.flatMap(({ desde, hasta }, i) =>
        desde === saltada && hasta === saltada ? [i] : [],
      );
      const suyos = titulos.filter(({ bloque }, i) =>
        ocultos.some((oculto) => bloque <= oculto && oculto < (titulos[i + 1]?.bloque ?? bloques.length)),
      );
      const leidosAhora = apartadosLeidos(tramo, titulos, bloques.length);
      expect(suyos.filter(({ id }) => leidosAhora.includes(id))).toEqual([]);
    },
  );
});

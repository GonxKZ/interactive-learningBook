import { fc, test } from '@fast-check/vitest';
import { describe, expect, it } from 'vitest';
import { cajaEn, juntar, trozoCon } from './trozos.ts';

/** Una lámina en un teléfono: la cabeza en una página, el dibujo en la siguiente y el pie en otra. */
const partida = [
  { x: 22, y: 400, ancho: 340, alto: 331 },
  { x: 406, y: 56, ancho: 340, alto: 675 },
  { x: 790, y: 56, ancho: 340, alto: 180 },
];

describe('una lámina repartida entre páginas', () => {
  it('encuentra el trozo de una pieza y cuánto miden los de antes', () => {
    expect(trozoCon(partida, { x: 450, y: 100, ancho: 40, alto: 20 })).toEqual({
      trozo: partida[1],
      antes: 331,
    });
    expect(trozoCon(partida, { x: 800, y: 60, ancho: 40, alto: 20 })).toEqual({
      trozo: partida[2],
      antes: 1006,
    });
  });

  it('una pieza que asoma por un lado sigue en su página', () => {
    expect(trozoCon(partida, { x: 380, y: 100, ancho: 60, alto: 20 })?.antes).toBe(331);
  });

  it('lo que no está en ningún trozo cuenta desde el más cercano', () => {
    expect(trozoCon(partida, { x: -500, y: 100, ancho: 40, alto: 20 })?.antes).toBe(0);
    expect(trozoCon(partida, { x: 1200, y: 100, ancho: 40, alto: 20 })?.antes).toBe(1006);
    expect(trozoCon([], { x: 0, y: 0, ancho: 1, alto: 1 })).toBeNull();
    expect(juntar([], { x: 3, y: 4, ancho: 1, alto: 1 })).toEqual({ x: 3, y: 4, ancho: 1, alto: 1 });
  });

  it('lo que está en la página siguiente queda debajo de lo que está en la de antes', () => {
    const [ultima, primera] = [
      juntar(partida, { x: 30, y: 700, ancho: 40, alto: 20 }),
      juntar(partida, { x: 414, y: 60, ancho: 40, alto: 20 }),
    ];
    expect(ultima).toEqual({ x: 8, y: 300, ancho: 40, alto: 20 });
    expect(primera).toEqual({ x: 8, y: 335, ancho: 40, alto: 20 });
  });

  it('una pieza de dos renglones ocupa los dos, y de una partida entre dos páginas cuenta la primera', () => {
    const renglones = [
      { x: 500, y: 100, ancho: 200, alto: 20 },
      { x: 410, y: 120, ancho: 60, alto: 20 },
    ];
    expect(cajaEn(partida, renglones)).toEqual({ x: 410, y: 100, ancho: 290, alto: 40 });
    expect(cajaEn(partida, [...renglones, { x: 800, y: 56, ancho: 90, alto: 20 }])).toEqual({
      x: 410,
      y: 100,
      ancho: 290,
      alto: 40,
    });
    expect(cajaEn(partida, [])).toBeNull();
    expect(cajaEn([], renglones)).toEqual({ x: 410, y: 100, ancho: 290, alto: 40 });
  });

  const lados = fc.record({
    x: fc.integer({ min: 0, max: 300 }),
    y: fc.integer({ min: 0, max: 600 }),
    ancho: fc.integer({ min: 1, max: 40 }),
    alto: fc.integer({ min: 1, max: 40 }),
  });

  test.prop([lados, fc.array(fc.integer({ min: 40, max: 700 }), { minLength: 1, maxLength: 5 })])(
    'juntar deshace el reparto entre páginas',
    (pieza, altos) => {
      const trozos = altos.map((alto, pagina) => ({ x: 22 + 384 * pagina, y: 56, ancho: 340, alto }));
      let antes = 0;
      for (const [pagina, trozo] of trozos.entries()) {
        const enSuPagina = { ...pieza, x: trozo.x + pieza.x, y: trozo.y + pieza.y };
        expect(juntar(trozos, enSuPagina)).toEqual({ ...pieza, y: antes + pieza.y });
        expect(trozoCon(trozos, enSuPagina)?.trozo).toBe(trozos[pagina]);
        antes += trozo.alto;
      }
    },
  );
});

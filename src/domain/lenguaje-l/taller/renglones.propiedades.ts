import { fc, test } from '@fast-check/vitest';
import { describe, expect, it } from 'vitest';
import { partirEnFichas } from '../lexico.ts';
import { enRenglones, type Marca } from './renglones.ts';

const texto = fc
  .array(
    fc.constantFrom('sea', ' ', '\n', '"a b"', '# nota', '12', '3.5', 'x', '+', '{', '}', 'cierto', 'ñ', '$'),
    {
      maxLength: 30,
    },
  )
  .map((trozos) => trozos.join(''));
const marcas = fc.array(
  fc.record({ clase: fc.constantFrom('a', 'b'), desde: fc.nat({ max: 60 }), largo: fc.nat({ max: 12 }) }),
  { maxLength: 4 },
);

describe('el programa en renglones', () => {
  test.prop([texto, marcas])(
    'dice lo mismo que el programa, y cada letra lleva las marcas que la cubren',
    (fuente, puestas) => {
      const suyas: Marca<'a' | 'b'>[] = puestas.map(({ clase, desde, largo }) => {
        const principio = Math.min(desde, fuente.length);
        return { clase, desde: principio, hasta: Math.min(principio + largo, fuente.length) };
      });
      const renglones = enRenglones(fuente, partirEnFichas(fuente).fichas, suyas);
      expect(renglones.map((retales) => retales.map((retal) => retal.texto).join('')).join('\n')).toBe(
        fuente,
      );
      for (const { texto: suyo, desde, marcas: encima } of renglones.flat()) {
        expect(fuente.slice(desde, desde + suyo.length)).toBe(suyo);
        const debe = suyas.filter((marca) =>
          suyo === ''
            ? marca.desde === marca.hasta && marca.desde === desde
            : marca.desde <= desde && desde + suyo.length <= marca.hasta && marca.desde < marca.hasta,
        );
        expect(encima).toEqual(debe.map(({ clase }) => clase));
      }
      // Ninguna marca vacía se pierde.
      const vacias = suyas.filter(({ desde, hasta }) => desde === hasta);
      const puestasVacias = renglones.flat().filter((retal) => retal.texto === '');
      expect(new Set(puestasVacias.map(({ desde }) => desde))).toEqual(
        new Set(vacias.map(({ desde }) => desde)),
      );
    },
  );

  it('cada clase de ficha tiene su color', () => {
    const fuente = 'sea a = 1.5; # nota\nsi cierto y "z" == b { }';
    const colores = enRenglones(fuente, partirEnFichas(fuente).fichas, [])
      .flat()
      .filter(({ texto: suyo }) => suyo.trim() !== '')
      .map(({ texto: suyo, tinte }) => `${suyo.trim()}: ${tinte}`);
    expect(colores).toMatchInlineSnapshot(`
      [
        "sea: palabra",
        "a: nada",
        "=: nada",
        "1.5: valor",
        ";: nada",
        "# nota: comentario",
        "si: palabra",
        "cierto: valor",
        "y: nada",
        ""z": texto",
        "==: nada",
        "b: nada",
        "{: nada",
        "}: nada",
      ]
    `);
  });
});

import { fc, test } from '@fast-check/vitest';
import { describe, expect, it } from 'vitest';
import type { TrozoColoreado } from './colorear.ts';
import { marcar } from './marcar.ts';

const linea: readonly TrozoColoreado[] = [
  { texto: '    ', clase: null },
  { texto: 'static int', clase: 'clave' },
  { texto: ' contador = ', clase: null },
  { texto: '0', clase: 'constante' },
  { texto: ';', clase: 'puntuacion' },
];

describe('marcar un tramo dentro de una línea coloreada', () => {
  it('parte los trozos por los bordes del tramo y conserva su clase', () => {
    expect(marcar(linea, [{ desde: 4, hasta: 11 }])).toEqual([
      { texto: '    ', clase: null, marcado: false },
      { texto: 'static ', clase: 'clave', marcado: true },
      { texto: 'int', clase: 'clave', marcado: false },
      { texto: ' contador = ', clase: null, marcado: false },
      { texto: '0', clase: 'constante', marcado: false },
      { texto: ';', clase: 'puntuacion', marcado: false },
    ]);
  });

  it('sin tramos no marca nada, y un tramo que abarca varios trozos los marca todos', () => {
    expect(marcar(linea, []).every((trozo) => !trozo.marcado)).toBe(true);
    expect(
      marcar(linea, [{ desde: 15, hasta: 28 }])
        .filter((t) => t.marcado)
        .map((t) => t.texto),
    ).toEqual(['contador = ', '0', ';']);
  });
});

const trozos = fc.array(
  fc.record({
    texto: fc.string({ minLength: 1, maxLength: 6 }),
    clase: fc.constantFrom(null, 'clave' as const, 'cadena' as const),
  }),
  { maxLength: 8 },
);

describe('leyes del marcado', () => {
  test.prop([trozos, fc.array(fc.tuple(fc.nat(50), fc.nat(50)), { maxLength: 4 })])(
    'no pierde texto, conserva la clase de cada carácter y marca justo los que caen en algún tramo',
    (original, pares) => {
      const largo = original.reduce((suma, t) => suma + t.texto.length, 0);
      const tramos = pares
        .map(([a, b]) => ({ desde: Math.min(a, b, largo), hasta: Math.min(Math.max(a, b), largo) }))
        .filter(({ desde, hasta }) => hasta > desde);
      const resultado = marcar(original, tramos);
      const porCaracter = (lista: readonly TrozoColoreado[]) =>
        lista.flatMap((t) => Array.from({ length: t.texto.length }, () => t.clase));
      expect(resultado.map((t) => t.texto).join('')).toBe(original.map((t) => t.texto).join(''));
      expect(porCaracter(resultado)).toEqual(porCaracter(original));
      let posicion = 0;
      for (const trozo of resultado) {
        expect(trozo.texto).not.toBe('');
        for (let i = 0; i < trozo.texto.length; i++, posicion++) {
          expect(trozo.marcado).toBe(
            tramos.some(({ desde, hasta }) => posicion >= desde && posicion < hasta),
          );
        }
      }
    },
  );
});

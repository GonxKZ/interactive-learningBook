import { fc, test } from '@fast-check/vitest';
import { describe, expect } from 'vitest';
import { dato, instante, marco } from './_pruebas/fabrica.ts';
import { evaluarExpresion, trocear } from './expresiones.ts';
import { indexar } from './memoria.ts';

interface Arbol {
  readonly texto: string;
  /** Lo que vale, o `null` si por el camino se sale de un `int`: en C eso no tiene resultado. */
  readonly valor: number | null;
}

const enUnInt = (valor: number): number | null =>
  valor === Math.trunc(valor) && Math.abs(valor) < 2 ** 31 ? valor : null;

const VARIABLES = { a: 3, b: -5, c: 12 } as const;
const memoria = indexar(
  instante({
    pila: [
      marco(
        'm',
        'main',
        Object.entries(VARIABLES).map(([nombre, valor]) =>
          dato(`m:${nombre}`, { nombre, valor: String(valor) }),
        ),
      ),
    ],
  }),
);

/** Una expresión al azar con su valor, calculado al construirla y no al leerla. */
const { arbol } = fc.letrec<{ arbol: Arbol; hoja: Arbol }>((atar) => ({
  hoja: fc.oneof(
    fc.nat(50).map((n) => ({ texto: String(n), valor: n })),
    fc.constantFrom('a' as const, 'b' as const, 'c' as const).map((n) => ({ texto: n, valor: VARIABLES[n] })),
  ),
  arbol: fc.oneof(
    { maxDepth: 4, depthSize: 'medium' },
    atar('hoja'),
    fc.tuple(atar('arbol'), fc.constantFrom('+', '-', '*'), atar('arbol')).map(([x, signo, y]) => ({
      texto: `(${x.texto} ${signo} ${y.texto})`,
      // Los enteros de C no tienen cero negativo, y `0 * -5` da uno en JavaScript: `+ 0` lo quita.
      valor:
        x.valor === null || y.valor === null
          ? null
          : enUnInt(
              signo === '+' ? x.valor + y.valor : signo === '-' ? x.valor - y.valor : x.valor * y.valor + 0,
            ),
    })),
  ),
}));

describe('leyes de las expresiones', () => {
  test.prop([arbol])('calcular lo escrito da lo que valía al escribirlo', ({ texto, valor }) => {
    const resultado = evaluarExpresion(trocear(texto), { memoria, marco: 'm' });
    if (valor === null) expect(resultado).toBeNull();
    else expect(resultado?.valor).toEqual({ clase: 'numero', numero: valor });
  });

  const producto = fc.array(fc.nat(9), { minLength: 1, maxLength: 4 });
  const suma = fc.array(fc.tuple(fc.constantFrom('+', '-'), producto), { minLength: 1, maxLength: 5 });
  test.prop([suma])(
    'sin paréntesis, los productos van antes y lo demás, de izquierda a derecha',
    (sumandos) => {
      const texto = `0 ${sumandos.map(([signo, factores]) => `${signo} ${factores.join(' * ')}`).join(' ')}`;
      const valor = sumandos.reduce(
        (total, [signo, factores]) => total + (signo === '+' ? 1 : -1) * factores.reduce((a, b) => a * b, 1),
        0,
      );
      const resultado = evaluarExpresion(trocear(texto), { memoria, marco: 'm' })?.valor;
      // `+ 0` quita el cero negativo que sale de restar un producto nulo.
      expect(resultado?.clase === 'numero' ? resultado.numero + 0 : null).toBe(valor + 0);
    },
  );

  test.prop([fc.string()])('cualquier línea se trocea sin perder el sitio de cada símbolo', (linea) => {
    let final = 0;
    for (const { texto, desde, hasta } of trocear(linea)) {
      expect(linea.slice(desde, hasta)).toBe(texto);
      expect(desde).toBeGreaterThanOrEqual(final);
      final = hasta;
    }
  });
});

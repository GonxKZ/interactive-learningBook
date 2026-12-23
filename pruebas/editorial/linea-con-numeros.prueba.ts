/** La línea con números de cada fórmula del libro: con lo que hay escrito en ella tiene que salir el resultado escrito. */
import { describe, expect, it } from 'vitest';
import type { Ecuacion } from '#dominio/explicaciones/ecuacion.ts';
import { inicialesDe } from '#dominio/explicaciones/formula/perfil.ts';
import { pasoDe, pasosDe, valorDe } from '#dominio/explicaciones/formula/recorrido.ts';
import { conUnidad } from '#ui/editorial/ecuacion/dibujo.ts';
import { hacerLaCuenta, leerNumero } from './evaluar-tex.ts';

const ecuaciones = Object.values(
  import.meta.glob<Ecuacion>('/contenido/ecuaciones/*.ts', { eager: true, import: 'default' }),
);

/** Los resultados se escriben con cuatro cifras. */
const CIFRAS = 5e-4;
const seParecen = (uno: number, otro: number): boolean =>
  Math.abs(uno - otro) <= CIFRAS * Math.max(Math.abs(uno), Math.abs(otro));

describe('lo que se lee en una fórmula cuadra', () => {
  it('sabe leer lo que se escribe', () => {
    expect(leerNumero('5\u202F242\u202F880')).toBe(5_242_880);
    expect(leerNumero('(−2)')).toBe(-2);
    expect(leerNumero('(28\u00a0×\u00a010⁹)')).toBe(28e9);
    expect(leerNumero('1,5\u00a0ms')).toBe(0.0015);
    expect(() => leerNumero('1\u00a0arroba')).toThrow('arroba');
  });

  it.each(ecuaciones.map((una) => [una.id, una] as const))('%s', (_, ecuacion) => {
    const { simbolos, resultado, calcular, ejemplo, unidadesDentro = false } = ecuacion;
    const iniciales = inicialesDe(ecuacion);
    const casos = [
      iniciales,
      ejemplo.valores,
      ...simbolos.flatMap((simbolo) =>
        [0, 1, 0.31, 0.77].map((parte) => ({
          ...iniciales,
          [simbolo.id]: valorDe(simbolo, Math.round(parte * pasosDe(simbolo))),
        })),
      ),
    ];
    for (const valores of casos) {
      const suyo = calcular(valores);
      if (!Number.isFinite(suyo) || suyo === 0) continue;
      const escrito = leerNumero(conUnidad(suyo, unidadesDentro ? resultado.unidad : null));
      expect(seParecen(hacerLaCuenta(ecuacion, valores), escrito), JSON.stringify(valores)).toBe(true);
    }
  });

  it.each(ecuaciones.map((una) => [una.id, una] as const))(
    'los valores de partida y los del ejemplo de %s se pueden poner con el teclado',
    (_, { simbolos, ejemplo }) => {
      for (const simbolo of simbolos)
        for (const valor of [simbolo.inicial, ejemplo.valores[simbolo.id] ?? simbolo.inicial])
          expect(valorDe(simbolo, pasoDe(simbolo, valor))).toBe(valor);
    },
  );
});

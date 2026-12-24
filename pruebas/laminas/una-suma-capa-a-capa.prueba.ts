/**
 * El sumador de puertas de la lámina es el mismo que el del ejemplo del capítulo: da los bits del procesador, tiene las
 * mismas puertas y le cambian las mismas. Lo que la lámina dice de los transistores sale de ahí.
 */
import { describe, expect, it } from 'vitest';
import fc from 'fast-check';
import lamina from '#contenido/laminas/lam-una-suma-capa-a-capa/lamina.ts';
import { CAMBIAN, SUMA } from '#contenido/laminas/lam-una-suma-capa-a-capa/montaje.ts';
import {
  bitsDe,
  ETAPAS,
  sumarConPuertas,
  transistoresQueCambian,
} from '#contenido/laminas/lam-una-suma-capa-a-capa/puertas.ts';
import resultados from '../../ejemplos/viaje-de-una-suma/nand/resultados.json' with { type: 'json' };

/** Lo que imprime el ejemplo: el total de cada fila y lo que toca a cada parte. */
const grabado = (fila: string): readonly number[] => {
  const linea = resultados.pasos
    .flatMap(({ salida }) => salida.split('\n'))
    .find((una) => una.startsWith(fila));
  if (linea === undefined) throw new Error(`El ejemplo no imprime «${fila}»`);
  return (linea.slice(fila.length).match(/\d+/gu) ?? []).map(Number);
};
const suma = (numeros: readonly number[]): number => numeros.reduce((a, b) => a + b, 0);
/** Los de cada parte del circuito, por orden, con el total delante. */
const porPartes = (deCadaPuerta: readonly number[]): readonly number[] => {
  const trozos = ETAPAS.map((cual, i) => {
    const siguiente = ETAPAS[i + 1];
    return suma(
      deCadaPuerta.slice(SUMA.empieza[cual], siguiente === undefined ? undefined : SUMA.empieza[siguiente]),
    );
  });
  return [suma(deCadaPuerta), ...trozos];
};
const salidas = ({ entradas }: typeof SUMA): readonly number[] =>
  Array.from(
    { length: entradas.length / 2 },
    (_, i) => 1 - (entradas[2 * i] ?? 0) * (entradas[2 * i + 1] ?? 0),
  );

describe('el sumador de puertas de la lámina', () => {
  it('da los mismos bits que el procesador con cualquier par de números positivos', () => {
    const positivo = fc
      .float({ min: 0, max: 2 ** 100, noNaN: true })
      .filter((x) => x === 0 || x >= 2 ** -126);
    fc.assert(
      fc.property(positivo, positivo, (a, b) => {
        expect(sumarConPuertas(bitsDe(a), bitsDe(b)).total).toBe(bitsDe(Math.fround(a + b)));
      }),
    );
  });

  it('sube el total de 5 001 632 a 5 001 633', () => {
    expect(SUMA.total).toBe(bitsDe(5_001_633));
  });

  it('tiene las puertas del ejemplo y cambian las mismas', () => {
    const antes = salidas(sumarConPuertas(bitsDe(5_001_632), bitsDe(0.19046366214752197)));
    const ahora = salidas(SUMA);
    expect(porPartes(ahora.map(() => 1))).toEqual(grabado('puertas NAND'));
    expect(porPartes(ahora.map((sale, i) => (sale === antes[i] ? 0 : 1)))).toEqual(
      grabado('cambian con x[10000000]'),
    );
  });

  it('dice de los transistores lo que sale de la cuenta', () => {
    const [cambian, , , alSumar] = porPartes(CAMBIAN);
    const dicho = JSON.stringify(lamina.piezas.find(({ id }) => id === 'sumador/transistor'));
    expect(dicho).toContain(`"valor":"${String(cambian)}"`);
    expect(CAMBIAN.length * 4).toBe(8464);
    expect(alSumar).toBe(12);
  });

  it('si no cambia nada de lo que entra, no cambia ningún transistor', () => {
    expect(suma(transistoresQueCambian(SUMA, SUMA))).toBe(0);
  });
});

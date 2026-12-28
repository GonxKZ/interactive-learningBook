/** Las cifras de la lámina de los sesenta tiempos salen de lo que se guardó al ejecutar el ejemplo. */
import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import lamina from '../contenido/laminas/lam-distribucion-de-tiempos/lamina.ts';

const guardado = readFileSync('ejemplos/medir/contra-si-mismo/resultados.json', 'utf8');
const parejas = [...guardado.matchAll(/ +(\d+) +(\d+\.\d) +(\d+\.\d)(?=\\n)/gu)]
  .map(([, numero, a, b]) => ({ numero: Number(numero), a: Number(a), b: Number(b) }))
  .filter(({ numero }, i) => numero === i + 1);

const texto = (id: string): string => {
  const pieza = lamina.piezas.find((una) => una.id === id);
  return [pieza?.queEs, pieza?.porQue, ...(pieza?.detalle ?? [])].join(' ');
};
const cifra = (valor: number): string => valor.toFixed(1).replace('.', ',');
const enOrden = (valores: readonly number[]) => valores.toSorted((una, otra) => una - otra);
const media = (valores: readonly number[]) => valores.reduce((suma, uno) => suma + uno, 0) / valores.length;

describe('sesenta tiempos', () => {
  const lados = { a: enOrden(parejas.map(({ a }) => a)), b: enOrden(parejas.map(({ b }) => b)) };

  it('están las treinta parejas', () => {
    expect(parejas).toHaveLength(30);
  });

  it.each(['a', 'b'] as const)('la mediana y el intervalo de %s', (lado) => {
    const resumen = new RegExp(
      String.raw`${lado.toUpperCase()} +[\d.]+ +([\d.]+) .*?([\d.]+) a +([\d.]+)\\n`,
      'u',
    );
    const [, mediana, desde, hasta] = resumen.exec(guardado) ?? [];
    expect(texto(`${lado}/mediana`)).toContain(cifra(Number(mediana)));
    expect([desde, hasta].map(Number)).toEqual([lados[lado][9], lados[lado][20]]);
    for (const extremo of [desde, hasta])
      expect(texto(`${lado}/intervalo`)).toContain(cifra(Number(extremo)));
  });

  it('la media de B la hace una sola', () => {
    expect(texto('b/media')).toContain(cifra(media(lados.b)));
    expect(texto('b/media')).toContain(cifra(media(lados.b.slice(0, -1))));
    expect(lados.b.filter((una) => una >= media(lados.b))).toHaveLength(2);
    for (const lejana of lados.b.slice(-3)) expect(texto('b')).toContain(cifra(lejana));
  });

  it('las parejas que se citan', () => {
    for (const cual of [2, 5])
      for (const lado of ['a', 'b'] as const)
        expect(texto('pareja')).toContain(cifra(parejas[cual - 1]?.[lado] ?? 0));
    expect(Math.round((parejas[1]?.b ?? 0) / (parejas[1]?.a ?? 1))).toBe(23);
    expect(texto('a')).toContain(`Van de ${cifra(lados.a[0] ?? 0)} a ${cifra(lados.a[29] ?? 0)}`);
    expect(lados.a.filter((una) => una >= 207 && una <= 216).length).toBeGreaterThan(15);
  });
});

/**
 * Contraste de la mesa de fallos con Linux.
 *
 * `resultados.json` lo escribe `generar.ts`. Aquí se vuelve a pasar por el motor una muestra de lo que
 * contestó Linux, y se comprueba que el contraste entero acabó sin diferencias.
 */
import { describe, expect, it } from 'vitest';
import { comparar } from './comparar.ts';
import { leerTandas, type Tanda } from './resultados.ts';

const tandas = leerTandas();
const total = (que: keyof Tanda['resumen']): number =>
  tandas.reduce((suma, { resumen }) => suma + resumen[que], 0);
const secuencias = tandas.flatMap(({ muestra }) => muestra.map((una) => una.split('|')));

describe('Linux', () => {
  it('no se separó del motor en ninguna operación del contraste entero', () => {
    expect(total('diferencias')).toBe(0);
    expect(total('operaciones')).toBeGreaterThan(150_000);
  });
  it('hubo de todo: fallos menores, mayores, copias y señales, y pocas secuencias se cortaron', () => {
    for (const que of ['menores', 'mayores', 'copias', 'senales'] as const) {
      expect(total(que) / total('operaciones')).toBeGreaterThan(0.02);
    }
    expect(total('cortadas') / total('secuencias')).toBeLessThan(0.1);
  });
  it('contestó lo mismo que el motor en la muestra', () => {
    const comparadas = secuencias.map(comparar);
    expect(comparadas.flatMap(({ diferencias }) => diferencias)).toEqual([]);
    expect(comparadas.reduce((suma, { operaciones }) => suma + operaciones, 0)).toBeGreaterThan(1500);
  });
});

describe('la comparación', () => {
  it('se entera si Linux hubiera contestado otra cosa en cualquiera de los campos', () => {
    const [secuencia = []] = secuencias;
    const ultima = secuencia.at(-1)?.split(' ') ?? [];
    for (let campo = 1; campo < ultima.length; campo += 1) {
      const otra = ultima.map((valor, indice) => (indice === campo ? `${valor}1` : valor)).join(' ');
      expect(comparar([...secuencia.slice(0, -1), otra]).diferencias).toHaveLength(1);
    }
  });
});

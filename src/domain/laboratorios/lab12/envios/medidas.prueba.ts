/** `medidas.ts` lo escribe un programa. Aquí se mira que lo escrito sirva para interpolar. */
import { describe, expect, it } from 'vitest';
import type { Serie } from '../comun/serie.ts';
import { MEDIDAS } from './medidas.ts';

const { ida, vuelta, escondida, calculo, usar } = MEDIDAS;

const SERIES: readonly (readonly [string, Serie])[] = [
  ['la ida', ida],
  ['la vuelta', vuelta],
  ['llenar un búfer', escondida.llenar],
  ['vaciar un búfer', escondida.vaciar],
  ['el kernel ligero', calculo.ligero],
  ['el kernel pesado', calculo.pesado],
  ['usar el resultado', usar],
];

describe('las medidas de los envíos', () => {
  it('son de la tarjeta de la máquina del libro', () => {
    expect(MEDIDAS.gpu).toBe('NVIDIA GeForce RTX 4070 Laptop GPU');
  });

  it.each(SERIES)('%s tiene un tiempo por tamaño, con los tamaños de menor a mayor', (_, { bytes, ns }) => {
    expect(bytes.length).toBeGreaterThan(5);
    expect(ns).toHaveLength(bytes.length);
    expect(bytes).toEqual([...new Set(bytes)].sort((a, b) => a - b));
  });

  it.each(SERIES)('%s nunca tarda menos por mover más', (_, { ns }) => {
    expect(ns).toEqual([...ns].sort((a, b) => a - b));
  });

  it('los dos kernels hacen un número distinto de cuentas, y el pesado tarda más en todos los tamaños', () => {
    expect(MEDIDAS.vueltasDelCalculo.pesado).toBeGreaterThan(MEDIDAS.vueltasDelCalculo.ligero);
    expect(calculo.pesado.bytes).toEqual(calculo.ligero.bytes);
    calculo.pesado.ns.forEach((ns, i) => {
      expect(ns).toBeGreaterThan(calculo.ligero.ns[i] ?? Number.POSITIVE_INFINITY);
    });
  });
});

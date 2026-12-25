import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { describe, expect, it } from 'vitest';
import { abrirLetra, CARAS } from './letra.ts';

const letra = await abrirLetra(join(fileURLToPath(new URL('../../', import.meta.url)), 'public/fuentes'));

describe('la letra de los diagramas', () => {
  it('todos los trozos de una letra dicen el mismo peso: si no, el navegador se queda con uno solo', async () => {
    const reglas = await letra.incrustar(
      new Map([
        ['texto', 'C++ y Rust'],
        ['firme', 'C++'],
      ]),
    );
    const pesos = Array.from(reglas.matchAll(/font-weight:([^;]+);/gu), ([, peso]) => peso);
    // La «C» sale de la letra del texto y el «+» de la de los rótulos.
    expect(pesos).toEqual(['400', '400', '600', '600']);
  });

  it('mide con los anchos de verdad', () => {
    expect(letra.ancho('ii', 'texto', 10)).toBeLessThan(letra.ancho('mm', 'texto', 10) / 2);
    expect(letra.ancho('hola', 'texto', 20)).toBeCloseTo(2 * letra.ancho('hola', 'texto', 10));
    expect(letra.ancho('ii', 'codigo', 10)).toBeCloseTo(letra.ancho('mm', 'codigo', 10));
  });

  it('una letra que el libro no tiene se dice, en vez de salir con otra', () => {
    expect(() => letra.ancho('漢', 'texto', 10)).toThrow('La letra «texto» del libro no tiene «漢»');
    expect(Object.keys(CARAS)).toEqual(['texto', 'cursiva', 'firme', 'codigo']);
  });
});

import { describe, expect, it } from 'vitest';
import { preparar } from './preparar.ts';

const programa = (numero: number): string => `sea recordado = ${numero};`;

describe('preparar un programa', () => {
  it('con errores solo da el análisis', () => {
    const { analisis, preparado } = preparar('sea a = b;');
    expect(analisis.errores).toHaveLength(1);
    expect(preparado).toBeNull();
  });

  it('recuerda los ocho últimos y olvida el más antiguo', () => {
    const primeros = Array.from({ length: 8 }, (_, numero) => preparar(programa(numero)));
    const otraVez = primeros.map((_, numero) => preparar(programa(numero)));
    expect(otraVez.map((preparacion, numero) => preparacion === primeros[numero])).toEqual(
      Array(8).fill(true),
    );

    const noveno = preparar(programa(8));
    expect(preparar(programa(8))).toBe(noveno);
    expect(preparar(programa(1))).toBe(primeros[1]);
    expect(preparar(programa(0))).not.toBe(primeros[0]);
    expect(preparar(programa(0)).analisis).toEqual(primeros[0]?.analisis);
  });
});

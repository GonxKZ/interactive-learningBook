import { describe, expect, it } from 'vitest';
import { alturaTotal, arribaDe, crearAlturas, filaEn, medir, ventana } from './ventana.ts';

describe('alturas de una lista virtual', () => {
  it('mientras no se mide nada, todas las filas tienen la altura estimada', () => {
    const alturas = crearAlturas(10, 50);
    expect(alturaTotal(alturas)).toBe(500);
    expect(arribaDe(alturas, 0)).toBe(0);
    expect(arribaDe(alturas, 3)).toBe(150);
    expect(arribaDe(alturas, 10)).toBe(500);
  });

  it('al medir una fila se corrige todo lo que va detrás, y nada de lo que va delante', () => {
    const alturas = crearAlturas(10, 50);
    medir(alturas, 2, 80);
    expect(arribaDe(alturas, 2)).toBe(100);
    expect(arribaDe(alturas, 3)).toBe(180);
    expect(alturaTotal(alturas)).toBe(530);
    medir(alturas, 2, 40);
    expect(alturaTotal(alturas)).toBe(490);
  });

  it('dice qué fila hay a cada altura, incluidos los bordes', () => {
    const alturas = crearAlturas(4, 50);
    medir(alturas, 1, 100);
    expect(filaEn(alturas, 0)).toBe(0);
    expect(filaEn(alturas, 49.9)).toBe(0);
    expect(filaEn(alturas, 50)).toBe(1);
    expect(filaEn(alturas, 149)).toBe(1);
    expect(filaEn(alturas, 150)).toBe(2);
    expect(filaEn(alturas, -20)).toBe(0);
    expect(filaEn(alturas, 10_000)).toBe(3);
  });

  it('la ventana cubre lo visible, bordes incluidos, más un margen por cada lado, sin salirse', () => {
    const alturas = crearAlturas(100, 50);
    expect(ventana(alturas, 1_000, 1_400, 2)).toEqual({ inicio: 18, fin: 31 });
    expect(ventana(alturas, 0, 300, 5)).toEqual({ inicio: 0, fin: 12 });
    expect(ventana(alturas, 4_800, 5_200, 3)).toEqual({ inicio: 93, fin: 100 });
  });

  it('una lista vacía no tiene ventana', () => {
    const alturas = crearAlturas(0, 50);
    expect(alturaTotal(alturas)).toBe(0);
    expect(ventana(alturas, 0, 800, 3)).toEqual({ inicio: 0, fin: 0 });
  });
});

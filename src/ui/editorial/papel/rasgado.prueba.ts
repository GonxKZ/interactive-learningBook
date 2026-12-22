import { describe, expect, it } from 'vitest';
import { contorno, rasgar } from './rasgado.ts';
import type { Caja } from './rasgado.ts';

/** Palabras de 40 px separadas por 10, en líneas de 20 px cada 30. */
const linea = (y: number, cuantas: number): readonly Caja[] =>
  Array.from({ length: cuantas }, (_, i) => ({ x: 10 + i * 50, y, ancho: 40, alto: 20 }));

describe('rasgar una tira de papel con una frase escrita', () => {
  const tira = { ancho: 270, alto: 80 };
  const palabras = [...linea(10, 5), ...linea(40, 5)];

  it('parte cada línea entre dos palabras, más abajo cada vez más a la izquierda', () => {
    const { lados } = rasgar(palabras, tira, 6);
    expect(lados).toEqual([
      'izquierda',
      'izquierda',
      'izquierda',
      'derecha',
      'derecha',
      'izquierda',
      'izquierda',
      'derecha',
      'derecha',
      'derecha',
    ]);
  });

  it('la misma tira se rasga siempre igual, y otra semilla da otro borde', () => {
    expect(rasgar(palabras, tira, 6)).toEqual(rasgar(palabras, tira, 6));
    expect(rasgar(palabras, tira, 7).borde).not.toEqual(rasgar(palabras, tira, 6).borde);
    expect(rasgar(palabras, tira, 7).lados).toEqual(rasgar(palabras, tira, 6).lados);
  });

  it('una línea de una sola palabra se queda entera en un lado', () => {
    const { lados } = rasgar([{ x: 10, y: 10, ancho: 40, alto: 20 }], { ancho: 200, alto: 40 }, 1);
    expect(lados).toEqual(['izquierda']);
    const alFinal = [{ x: 120, y: 10, ancho: 70, alto: 20 }];
    expect(rasgar(alFinal, { ancho: 200, alto: 40 }, 1).lados).toEqual(['derecha']);
  });

  it('el contorno de cada pedazo va de un borde de la tira a lo largo del rasgón', () => {
    const { borde } = rasgar(palabras, tira, 6);
    const izquierda = contorno('izquierda', borde, tira);
    expect(izquierda.startsWith(`M0 0L${String(borde[0]?.x)} 0`)).toBe(true);
    expect(izquierda.endsWith('L0 80Z')).toBe(true);
    const derecha = contorno('derecha', borde, tira);
    expect(derecha.startsWith('M270 0')).toBe(true);
    expect(derecha.endsWith('L270 80Z')).toBe(true);
  });
});

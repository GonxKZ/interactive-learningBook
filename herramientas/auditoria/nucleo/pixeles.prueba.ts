import { describe, expect, it } from 'vitest';
import { bloque, letra, lienzo } from './_pruebas/lienzos.ts';
import { medirContraste } from './pixeles.ts';

const blanco = { r: 255, g: 255, b: 255 };
const negro = { r: 0, g: 0, b: 0 };
const gris = { r: 0x77, g: 0x77, b: 0x77 };

describe('contraste medido en los píxeles', () => {
  it('texto negro sobre blanco: 21:1 con el color declarado', () => {
    const b = lienzo(20, 10, () => blanco);
    const a = letra(b, negro, [...bloque(2, 2, 4, 6), ...bloque(6, 2, 1, 6, 0.4)]);
    const [medida] = medirContraste(a, b, { x: 100, y: 50 }, [
      { indice: 7, tinta: { x: 101, y: 51, ancho: 8, alto: 8 }, color: { ...negro, a: 1 } },
    ]);
    expect(medida).toMatchObject({ indice: 7, pixeles: 30, medido: false, texto: negro, fondo: blanco });
    expect(medida?.contraste).toBeCloseTo(21, 5);
  });

  it('el fondo es el que hay debajo de cada píxel: una trama oscura baja el contraste', () => {
    // Rayas horizontales: filas pares blancas, impares de #555.
    const b = lienzo(20, 10, (_, y) => (y % 2 === 0 ? blanco : { r: 0x55, g: 0x55, b: 0x55 }));
    const a = letra(b, gris, bloque(2, 2, 10, 6));
    const [medida] = medirContraste(a, b, { x: 0, y: 0 }, [
      { indice: 0, tinta: { x: 0, y: 0, ancho: 20, alto: 10 }, color: { ...gris, a: 1 } },
    ]);
    expect(medida?.pixeles).toBe(60);
    expect(medida?.fondo).toEqual({ r: 0x55, g: 0x55, b: 0x55 });
    expect(medida?.contraste).toBeCloseTo(1.6648, 3);
    expect(medida?.mediana).toBeCloseTo(4.4776, 3);
  });

  it('un color translúcido se mezcla con el fondo antes de compararlo', () => {
    const b = lienzo(10, 10, () => blanco);
    const a = letra(b, { r: 128, g: 128, b: 128 }, bloque(2, 2, 5, 5));
    const [medida] = medirContraste(a, b, { x: 0, y: 0 }, [
      { indice: 0, tinta: { x: 0, y: 0, ancho: 10, alto: 10 }, color: { ...negro, a: 0.5 } },
    ]);
    expect(medida?.medido).toBe(false);
    expect(medida?.texto).toEqual({ r: 128, g: 128, b: 128 });
    expect(medida?.contraste).toBeCloseTo(3.9494, 3);
  });

  it('si los píxeles no son del color declarado, se mide el color que se ve', () => {
    // Texto con degradado: declarado transparente, pintado en rojo.
    const b = lienzo(10, 10, () => blanco);
    const rojo = { r: 200, g: 0, b: 0 };
    const a = letra(b, rojo, [...bloque(2, 2, 4, 4), ...bloque(6, 2, 1, 4, 0.3)]);
    const [medida] = medirContraste(a, b, { x: 0, y: 0 }, [
      { indice: 0, tinta: { x: 0, y: 0, ancho: 10, alto: 10 }, color: { ...negro, a: 0 } },
    ]);
    expect(medida?.medido).toBe(true);
    expect(medida?.texto).toEqual(rojo);
    expect(medida?.pixeles).toBe(20);
    expect(medida?.contraste).toBeCloseTo(6.0766, 3);
  });

  it('sin color declarado también se mide el que se ve', () => {
    const b = lienzo(10, 10, () => blanco);
    const a = letra(b, negro, bloque(2, 2, 4, 4));
    const [medida] = medirContraste(a, b, { x: 0, y: 0 }, [
      { indice: 0, tinta: { x: 0, y: 0, ancho: 10, alto: 10 }, color: null },
    ]);
    expect(medida?.medido).toBe(true);
    expect(medida?.contraste).toBeCloseTo(21, 5);
  });

  it('un texto que no deja ningún píxel', () => {
    const b = lienzo(10, 10, () => blanco);
    const [medida] = medirContraste(b, b, { x: 0, y: 0 }, [
      { indice: 0, tinta: { x: 1, y: 1, ancho: 6, alto: 6 }, color: { ...blanco, a: 1 } },
    ]);
    expect(medida).toMatchObject({ pixeles: 0, contraste: Number.NaN });
  });

  it('solo mira dentro de la tinta del texto y de la imagen', () => {
    const b = lienzo(10, 10, () => blanco);
    const a = letra(b, negro, [...bloque(0, 0, 2, 2), ...bloque(8, 8, 2, 2)]);
    const [medida] = medirContraste(a, b, { x: 0, y: 0 }, [
      { indice: 0, tinta: { x: 7.5, y: 7.5, ancho: 10, alto: 10 }, color: { ...negro, a: 1 } },
    ]);
    expect(medida?.pixeles).toBe(4);
  });

  it('lo que cae fuera de la franja no se mide', () => {
    const b = lienzo(10, 10, () => blanco);
    expect(
      medirContraste(b, b, { x: 0, y: 100 }, [
        { indice: 0, tinta: { x: 0, y: 0, ancho: 5, alto: 5 }, color: null },
      ]),
    ).toEqual([]);
  });
});

import { describe, expect, it } from 'vitest';
import { marcar, pixel, recortar } from './imagen.ts';
import type { Imagen } from './png.ts';

/** Imagen en la que el canal rojo de cada píxel dice su posición: 10·y + x. */
function numerada(ancho: number, alto: number): Imagen {
  const datos = new Uint8Array(ancho * alto * 4);
  for (let y = 0; y < alto; y += 1) {
    for (let x = 0; x < ancho; x += 1) datos.set([10 * y + x, 0, 0, 255], (y * ancho + x) * 4);
  }
  return { ancho, alto, datos };
}

const rojos = (imagen: Imagen): number[] => {
  const lista: number[] = [];
  for (let i = 0; i < imagen.datos.length; i += 4) lista.push(imagen.datos[i] ?? -1);
  return lista;
};

describe('imágenes', () => {
  it('lee un píxel por sus coordenadas', () => {
    expect(pixel(numerada(4, 3), 2, 1)).toEqual({ r: 12, g: 0, b: 0, a: 255 });
  });

  it('recorta la zona pedida', () => {
    const recorte = recortar(numerada(4, 3), { x: 1, y: 1, ancho: 2, alto: 2 });
    expect([recorte.ancho, recorte.alto]).toEqual([2, 2]);
    expect(rojos(recorte)).toEqual([11, 12, 21, 22]);
  });

  it('recorta solo lo que existe cuando la zona se sale de la imagen', () => {
    const recorte = recortar(numerada(4, 3), { x: 2.6, y: -5, ancho: 10, alto: 6.2 });
    expect([recorte.ancho, recorte.alto]).toEqual([2, 2]);
    expect(rojos(recorte)).toEqual([2, 3, 12, 13]);
  });

  it('marca el contorno de una caja sin tocar su interior', () => {
    const marcada = marcar(numerada(5, 5), [{ x: 1, y: 1, ancho: 3, alto: 3 }], { r: 255, g: 0, b: 255 }, 1);
    expect(rojos(marcada)).toEqual([
      0, 1, 2, 3, 4, 10, 255, 255, 255, 14, 20, 255, 22, 255, 24, 30, 255, 255, 255, 34, 40, 41, 42, 43, 44,
    ]);
    expect(pixel(marcada, 1, 1)).toEqual({ r: 255, g: 0, b: 255, a: 255 });
  });
});

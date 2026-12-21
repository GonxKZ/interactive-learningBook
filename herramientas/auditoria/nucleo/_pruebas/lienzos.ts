/** Imágenes sintéticas para probar la medida del contraste sin navegador. */
import type { Rgb } from '../color.ts';
import type { Imagen } from '../png.ts';

export function lienzo(ancho: number, alto: number, fondo: (x: number, y: number) => Rgb): Imagen {
  const datos = new Uint8Array(ancho * alto * 4);
  for (let y = 0; y < alto; y += 1) {
    for (let x = 0; x < ancho; x += 1) {
      const { r, g, b } = fondo(x, y);
      datos.set([r, g, b, 255], (y * ancho + x) * 4);
    }
  }
  return { ancho, alto, datos };
}

/** Pinta una «letra»: un bloque de píxeles mezclados con el fondo según su cobertura. */
export function letra(fondo: Imagen, color: Rgb, pixeles: readonly [number, number, number][]): Imagen {
  const datos = new Uint8Array(fondo.datos);
  for (const [x, y, cobertura] of pixeles) {
    const i = (y * fondo.ancho + x) * 4;
    const mezcla = (c: number, k: number) =>
      Math.round(c * cobertura + (datos[i + k] ?? 0) * (1 - cobertura));
    datos.set([mezcla(color.r, 0), mezcla(color.g, 1), mezcla(color.b, 2), 255], i);
  }
  return { ancho: fondo.ancho, alto: fondo.alto, datos };
}

export const bloque = (x0: number, y0: number, ancho: number, alto: number, cobertura = 1) =>
  Array.from({ length: ancho * alto }, (_, i): [number, number, number] => [
    x0 + (i % ancho),
    y0 + Math.floor(i / ancho),
    cobertura,
  ]);

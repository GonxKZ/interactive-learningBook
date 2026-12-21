/** Operaciones sobre capturas: leer un píxel, recortar una zona y marcar dónde está un defecto. */
import type { Caja } from './caja.ts';
import type { Rgb, Rgba } from './color.ts';
import type { Imagen } from './png.ts';

export function pixel(imagen: Imagen, x: number, y: number): Rgba {
  const i = (y * imagen.ancho + x) * 4;
  const { datos } = imagen;
  return { r: datos[i] ?? 0, g: datos[i + 1] ?? 0, b: datos[i + 2] ?? 0, a: datos[i + 3] ?? 0 };
}

/** Píxeles enteros que caen dentro de la caja y de la imagen a la vez. */
function limites(imagen: Imagen, caja: Caja): { x0: number; y0: number; x1: number; y1: number } {
  return {
    x0: Math.max(0, Math.floor(caja.x)),
    y0: Math.max(0, Math.floor(caja.y)),
    x1: Math.min(imagen.ancho, Math.ceil(caja.x + caja.ancho)),
    y1: Math.min(imagen.alto, Math.ceil(caja.y + caja.alto)),
  };
}

export function recortar(imagen: Imagen, caja: Caja): Imagen {
  const { x0, y0, x1, y1 } = limites(imagen, caja);
  const ancho = Math.max(0, x1 - x0);
  const alto = Math.max(0, y1 - y0);
  const datos = new Uint8Array(ancho * alto * 4);
  for (let y = 0; y < alto; y += 1) {
    const desde = ((y0 + y) * imagen.ancho + x0) * 4;
    datos.set(imagen.datos.subarray(desde, desde + ancho * 4), y * ancho * 4);
  }
  return { ancho, alto, datos };
}

/** Dibuja el contorno de cada caja, por dentro, con el grosor pedido. No modifica la imagen recibida. */
export function marcar(imagen: Imagen, cajas: readonly Caja[], { r, g, b }: Rgb, grosor: number): Imagen {
  const datos = new Uint8Array(imagen.datos);
  for (const caja of cajas) {
    const { x0, y0, x1, y1 } = limites(imagen, caja);
    for (let y = y0; y < y1; y += 1) {
      for (let x = x0; x < x1; x += 1) {
        const enElBorde = x < x0 + grosor || x >= x1 - grosor || y < y0 + grosor || y >= y1 - grosor;
        if (enElBorde) datos.set([r, g, b, 255], (y * imagen.ancho + x) * 4);
      }
    }
  }
  return { ancho: imagen.ancho, alto: imagen.alto, datos };
}

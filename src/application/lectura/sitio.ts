/**
 * Un sitio del capítulo, tal como va en la dirección: `#p28` es donde empieza el bloque 28 del texto, y
 * `#p28-412`, por su letra 412. No nombra una página, porque al cambiar la letra o la ventana cada línea
 * cae en otra.
 */
export interface Sitio {
  /** Contando desde 1. */
  readonly bloque: number;
  /** Cuántas letras del bloque quedan antes. */
  readonly letra: number;
}

export function escribirSitio({ bloque, letra }: Sitio): string {
  return letra === 0 ? `p${bloque}` : `p${bloque}-${letra}`;
}

export function leerSitio(escrito: string): Sitio | null {
  const [, bloque, letra = '0'] = /^p([1-9]\d{0,5})(?:-(\d{1,7}))?$/u.exec(escrito) ?? [];
  return bloque === undefined ? null : { bloque: Number(bloque), letra: Number(letra) };
}

/**
 * En desarrollo, cualquier cambio en los archivos de los que sale el contenido hace que se vuelva a leer.
 * No importa nada pesado: lo carga la configuración de Astro al arrancar.
 */
import { join, sep } from 'node:path';

/** Las carpetas de las que sale el contenido, desde la raíz del proyecto. */
const CARPETAS = ['contenido', 'ejemplos', 'rayosx', 'src/domain/laboratorios', 'src/domain/instrumentos'];

/** Lo que se usa del vigilante de archivos de Vite. */
export interface Vigilante {
  add(rutas: readonly string[]): unknown;
  on(evento: 'add' | 'change' | 'unlink', oyente: (ruta: string) => void): unknown;
}

export interface AlCambiar {
  /** Olvida el contenido leído. */
  readonly olvidar: () => void;
  /** Pide al navegador que recargue la página. */
  readonly recargar: () => void;
}

export function vigilarContenido(raiz: string, vigilante: Vigilante, { olvidar, recargar }: AlCambiar): void {
  const carpetas = CARPETAS.map((carpeta) => join(raiz, carpeta));
  vigilante.add(carpetas);
  const alCambiar = (ruta: string): void => {
    if (!carpetas.some((carpeta) => ruta.startsWith(carpeta + sep))) return;
    olvidar();
    // Un capítulo lo recarga Astro, porque la página lo importa. Los datos se importan al leer el
    // contenido y Vite no sabe que la página depende de ellos.
    if (!ruta.endsWith('.mdx')) recargar();
  };
  for (const evento of ['add', 'change', 'unlink'] as const) vigilante.on(evento, alCambiar);
}

/**
 * Cuántas veces se ha pedido olvidar el contenido. En desarrollo hay dos copias de los módulos: la que
 * carga la configuración de Astro, que vigila los archivos, y la que ejecuta las páginas. Por eso la
 * cuenta vive en `globalThis` y no en una variable del módulo.
 */
const GENERACION = Symbol.for('estratos.contenido.generacion');

export function generacion(): number {
  const valor: unknown = Reflect.get(globalThis, GENERACION);
  return typeof valor === 'number' ? valor : 0;
}

/** Al cambiar un archivo del libro: la próxima vez que alguien abra el contenido, se vuelve a leer. */
export function olvidarContenido(): void {
  Reflect.set(globalThis, GENERACION, generacion() + 1);
}

/**
 * Abre lo que las páginas enseñan: la biblioteca, el contenido y la evidencia. Solo lo importan las
 * páginas, que se lo pasan a la interfaz.
 */
import type { Evidencia, Libro } from '#aplicacion/libro/libro.ts';
import { abrirBiblioteca } from '#infra/biblioteca/biblioteca.ts';
import { abrirContenido } from '#infra/contenido/contenido.ts';
import { abrirEvidencia } from '#infra/evidencia/evidencia.ts';
import { entregarEvidencia } from '#ui/evidencia/almacen.ts';

/** Lee el disco en cada petición: al regenerar un resultado, el servidor de desarrollo ya ve el nuevo. */
export const evidencia: Evidencia = abrirEvidencia();
// Los capítulos de un libro de prueba nombran ejemplos que no existen: se dibujan con su hueco.
if (process.env['ESTRATOS_CAPITULOS'] === undefined) entregarEvidencia(evidencia);

/** Se lee una vez por construcción. En desarrollo, además, cada vez que cambia un archivo del libro. */
export async function abrirLibro(): Promise<Libro> {
  const biblioteca = await abrirBiblioteca();
  return { biblioteca, contenido: await abrirContenido(biblioteca) };
}

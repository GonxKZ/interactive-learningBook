/**
 * Abre lo que las páginas enseñan: la biblioteca, el contenido y la evidencia. Solo lo importan las
 * páginas, que se lo pasan a la interfaz.
 */
import { historiaPublica } from '#aplicacion/historia/publica.ts';
import type { Biblioteca, Evidencia, Libro } from '#aplicacion/libro/libro.ts';
import comparaciones from '#datos/textos/comparaciones.json' with { type: 'json' };
import recorridos from '#datos/textos/recorridos.json' with { type: 'json' };
import respuestas from '#datos/textos/respuestas.json' with { type: 'json' };
import titulos from '#datos/textos/titulos.json' with { type: 'json' };
import { abrirBiblioteca } from '#infra/biblioteca/biblioteca.ts';
import { abrirContenido } from '#infra/contenido/contenido.ts';
import { abrirEvidencia } from '#infra/evidencia/evidencia.ts';
import { entregarEvidencia } from '#ui/evidencia/almacen.ts';

/** Lee el disco en cada petición: al regenerar un resultado, el servidor de desarrollo ya ve el nuevo. */
export const evidencia: Evidencia = abrirEvidencia();
// Los capítulos de un libro de prueba nombran ejemplos que no existen: se dibujan con su hueco.
if (process.env['ESTRATOS_CAPITULOS'] === undefined) entregarEvidencia(evidencia);

const conSuHistoria = new WeakMap<Biblioteca, Biblioteca>();

/** Se lee una vez por construcción. En desarrollo, además, cada vez que cambia un archivo del libro. */
export async function abrirLibro(): Promise<Libro> {
  const biblioteca = await abrirBiblioteca();
  const contenido = await abrirContenido(biblioteca);
  const conocida = conSuHistoria.get(biblioteca);
  if (conocida !== undefined) return { biblioteca: conocida, contenido };
  const textos = { ...titulos, ...respuestas, ...comparaciones, ...recorridos };
  const nueva = { ...biblioteca, hipergrafo: historiaPublica(biblioteca, textos) };
  conSuHistoria.set(biblioteca, nueva);
  return { biblioteca: nueva, contenido };
}

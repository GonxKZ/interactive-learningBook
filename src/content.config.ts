/**
 * Colecciones de contenido. El texto de un capítulo está en `contenido/v<volumen>/<identificador>.mdx`;
 * todo lo demás que se sabe de él, como el título o los temas, está en el plan y no se repite aquí.
 */
import { defineCollection } from 'astro:content';
import { glob } from 'astro/loaders';
import { z } from 'astro/zod';

/** Las pruebas de construcción ponen aquí sus propios capítulos. */
const CARPETA = process.env['ESTRATOS_CAPITULOS'] ?? './contenido';

/**
 * «v2/memoria-virtual.mdx» → «memoria-virtual». El volumen es solo la carpeta en la que está guardado. Un
 * capítulo fuera de su sitio es un error: si se dejara pasar, faltaría en el libro y nadie lo notaría.
 */
function identificadorDe(ruta: string): string {
  const nombre = /^v[1-8]\/([a-z][a-z0-9]*(?:-[a-z0-9]+)*)\.mdx$/u.exec(ruta)?.[1];
  if (nombre === undefined) {
    throw new Error(`${ruta} no es un capítulo: su sitio es v1…v8/<nombre-en-minúsculas>.mdx`);
  }
  return nombre;
}

export const collections = {
  capitulos: defineCollection({
    // Lo que empieza por «_» son notas de quien escribe.
    loader: glob({
      pattern: ['**/*.mdx', '!**/_*'],
      base: CARPETA,
      generateId: ({ entry }) => identificadorDe(entry),
    }),
    schema: z.object({}).strict(),
  }),
};

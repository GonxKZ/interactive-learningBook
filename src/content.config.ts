/**
 * Colecciones de contenido. El texto de un capítulo está en `contenido/v<volumen>/<identificador>.mdx`;
 * todo lo demás que se sabe de él, como el título o los temas, está en el plan y no se repite aquí.
 */
import { defineCollection } from 'astro:content';
import { glob } from 'astro/loaders';
import { z } from 'astro/zod';

/** «v2/memoria-virtual.mdx» → «memoria-virtual». El volumen es solo la carpeta en la que está guardado. */
const identificadorDe = (ruta: string): string => ruta.replace(/^v[1-8]\//u, '').replace(/\.mdx$/u, '');

export const collections = {
  capitulos: defineCollection({
    loader: glob({
      pattern: 'v[1-8]/*.mdx',
      base: './contenido',
      generateId: ({ entry }) => identificadorDe(entry),
    }),
    schema: z.object({}).strict(),
  }),
};

/**
 * Colecciones de contenido. El texto de cada capítulo está en `contenido/vN/vN-cNN.mdx`; todo lo demás
 * que se sabe de él —título, temas, prerrequisitos— está en el plan y no se repite aquí.
 */
import { defineCollection } from 'astro:content';
import { glob } from 'astro/loaders';
import { z } from 'astro/zod';

export const collections = {
  capitulos: defineCollection({
    loader: glob({
      pattern: 'v[1-8]/v[1-8]-c[0-9][0-9].mdx',
      base: './contenido',
      generateId: ({ entry }) => entry.slice(3, -4),
    }),
    schema: z.object({}).strict(),
  }),
};

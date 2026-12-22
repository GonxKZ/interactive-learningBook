/**
 * Colecciones de contenido. El texto de un capítulo está en `contenido/v<volumen>/<identificador>.mdx`;
 * todo lo demás que se sabe de él, como el título o los temas, está en el plan y no se repite aquí.
 */
import { readdirSync } from 'node:fs';
import { join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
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
  if (nombre === undefined) throw new Error(noEsUnCapitulo(ruta));
  return nombre;
}

const noEsUnCapitulo = (ruta: string): string =>
  `${ruta} no es un capítulo: su sitio es v1…v8/<nombre-en-minúsculas>.mdx. Si es una nota, empieza su nombre por «_»`;

/**
 * Los textos que la colección no vería: `.md`, `.markdown` o `.mdx` con mayúsculas. Sin esto, un capítulo
 * guardado así faltaría en el libro sin un aviso. Lo que empieza por «_» o por «.» no cuenta.
 */
function textosQueNoSeLeerian(carpeta: string, dentro = ''): readonly string[] {
  let entradas;
  try {
    entradas = readdirSync(join(carpeta, dentro), { withFileTypes: true });
  } catch {
    return [];
  }
  return entradas.flatMap((entrada) => {
    const nombre = entrada.name;
    if (nombre.startsWith('_') || nombre.startsWith('.')) return [];
    const ruta = dentro === '' ? nombre : `${dentro}/${nombre}`;
    if (entrada.isDirectory()) return textosQueNoSeLeerian(carpeta, ruta);
    return /\.(?:mdx?|markdown)$/iu.test(nombre) && !nombre.endsWith('.mdx') ? [ruta] : [];
  });
}

const leerCapitulos = glob({
  pattern: ['**/*.mdx', '!**/_*'],
  base: CARPETA,
  generateId: ({ entry }) => identificadorDe(entry),
});

export const collections = {
  capitulos: defineCollection({
    // Lo que empieza por «_» son notas de quien escribe.
    loader: {
      ...leerCapitulos,
      load: async (contexto) => {
        const [perdido] = [
          ...textosQueNoSeLeerian(resolve(fileURLToPath(contexto.config.root), CARPETA)),
        ].sort();
        if (perdido !== undefined) throw new Error(noEsUnCapitulo(perdido));
        await leerCapitulos.load(contexto);
      },
    },
    schema: z.object({}).strict(),
  }),
};

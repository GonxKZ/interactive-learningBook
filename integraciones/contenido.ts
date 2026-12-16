/**
 * Aquí se buscarán los huecos del contenido al construir. Todavía no busca nada: se está escribiendo en la
 * rama `feat/comprobacion-de-contenido`. Ver docs/adr/0013-lectura-sin-huecos.md
 */
import type { AstroIntegration } from 'astro';

export function contenido(): AstroIntegration {
  return { name: 'estratos:contenido', hooks: {} };
}

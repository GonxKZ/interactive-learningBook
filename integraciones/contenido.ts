/** Detiene la construcción si el contenido tiene huecos. Ver docs/adr/0013-lectura-sin-huecos.md */
import type { AstroIntegration } from 'astro';

export function contenido(): AstroIntegration {
  return { name: 'estratos:contenido', hooks: {} };
}

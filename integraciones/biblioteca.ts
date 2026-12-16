/** Valida los datos de la biblioteca al construir. Ver docs/adr/0003-biblioteca-externa-e-instantanea.md */
import type { AstroIntegration } from 'astro';

export function biblioteca(): AstroIntegration {
  return { name: 'estratos:biblioteca', hooks: {} };
}

/**
 * Pone en todas las páginas el guion que conecta el almacén de progreso. Si lo importara cada una, a la que se
 * le olvidara perdería sin avisar lo que hace el lector: ya pasó.
 */
import { fileURLToPath } from 'node:url';
import type { AstroIntegration } from 'astro';

const CONEXION = fileURLToPath(new URL('../src/ui/composicion/progreso.ts', import.meta.url));

export const progreso = (): AstroIntegration => ({
  name: 'estratos:progreso',
  hooks: {
    'astro:config:setup': ({ injectScript }) => {
      injectScript('page', `import ${JSON.stringify(CONEXION)};`);
    },
  },
});

/**
 * Vigila el contenido del libro en desarrollo: si cambia un archivo del que sale, se vuelve a leer.
 * La comprobación que detiene la construcción se describe en docs/adr/0013-lectura-sin-huecos.md.
 */
import type { AstroIntegration } from 'astro';
import { olvidarContenido } from '#infra/contenido/generacion.ts';
import { vigilarContenido } from '#infra/contenido/vigilancia.ts';

export function contenido(): AstroIntegration {
  return {
    name: 'estratos:contenido',
    hooks: {
      'astro:server:setup': ({ server }) => {
        vigilarContenido(server.config.root, server.watcher, {
          olvidar: olvidarContenido,
          recargar: () => {
            server.ws.send({ type: 'full-reload' });
          },
        });
      },
    },
  };
}

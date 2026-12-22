/**
 * En desarrollo, vuelve a leer el contenido cuando cambia un archivo del que sale. Todavía no busca
 * huecos al construir: eso llega con la rama `feat/comprobadores-de-lectura`. Ver
 * docs/adr/0013-lectura-sin-huecos.md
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

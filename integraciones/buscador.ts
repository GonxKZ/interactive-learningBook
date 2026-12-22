/**
 * Pone en todas las páginas el guion que abre el índice alfabético con Ctrl+K o desde un enlace con
 * `data-buscar`. Ninguna tiene que acordarse de hacerlo.
 *
 * Ese guion lo descarga quien nunca va a buscar nada, así que tiene que ser mínimo. A cada `import()` Vite le
 * añade un ayudante que adelanta la descarga de lo que importa el archivo, y el ayudante pesa más que el guion
 * entero. Por eso, al construir, el código del índice se emite aparte y se carga por su dirección.
 */
import { fileURLToPath } from 'node:url';
import type { AstroIntegration } from 'astro';

const GUION = /\/src\/ui\/composicion\/buscar\.ts$/u;
const CARGA = /import\((?<comilla>["'])\.\/buscador\.ts\k<comilla>\)/u;
const INDICE = fileURLToPath(new URL('../src/ui/composicion/buscador.ts', import.meta.url));

export function buscador(): AstroIntegration {
  return {
    name: 'estratos:buscador',
    hooks: {
      'astro:config:setup': ({ injectScript, updateConfig }) => {
        injectScript('page', `import '/src/ui/composicion/buscar.ts';`);
        updateConfig({
          vite: {
            plugins: [
              {
                name: 'estratos:indice-aparte',
                apply: 'build',
                applyToEnvironment: ({ config }) => config.consumer === 'client',
                transform: {
                  filter: { id: GUION },
                  handler(codigo) {
                    if (!CARGA.test(codigo))
                      throw new Error('buscar.ts ya no carga ./buscador.ts con import()');
                    const indice = this.emitFile({ type: 'chunk', id: INDICE, name: 'buscador' });
                    return codigo.replace(
                      CARGA,
                      `import(/* @vite-ignore */ import.meta.ROLLUP_FILE_URL_${indice})`,
                    );
                  },
                },
              },
            ],
          },
        });
      },
    },
  };
}

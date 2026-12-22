import mdx from '@astrojs/mdx';
import { rehypeHeadingIds, unified } from '@astrojs/markdown-remark';
import react from '@astrojs/react';
import { defineConfig } from 'astro/config';
import remarkMath from 'remark-math';
import { biblioteca } from './integraciones/biblioteca.ts';
import { buscador } from './integraciones/buscador.ts';
import { cifrasSinPartir } from './integraciones/cifras-sin-partir.ts';
import { contenido } from './integraciones/contenido.ts';
import { formulas } from './integraciones/formulas.ts';
import { renglones } from './integraciones/renglones.ts';
import { tablasEstrechas } from './integraciones/tablas.ts';
import { salidasDeTerminal } from './integraciones/salidas-de-terminal.ts';

export default defineConfig({
  output: 'static',
  trailingSlash: 'always',
  compressHTML: true,
  // Dos capítulos con el mismo nombre, o dos páginas con la misma dirección, detienen la construcción.
  prerenderConflictBehavior: 'error',
  integrations: [biblioteca(), contenido(), buscador(), react(), mdx()],
  markdown: {
    processor: unified({
      remarkPlugins: [remarkMath],
      rehypePlugins: [rehypeHeadingIds, tablasEstrechas, cifrasSinPartir, renglones, formulas],
      // Convertiría el `--` de `--frozen-lockfile` en una raya. Las comillas ya se escriben bien a mano.
      smartypants: false,
    }),
    // Los colores del código son variables (--astro-code-*) que define src/ui/estilo/tokens.css: un solo
    // HTML para los dos temas y los ocho volúmenes.
    shikiConfig: { theme: 'css-variables', transformers: [salidasDeTerminal] },
  },
  devToolbar: { enabled: false },
  server: { host: '127.0.0.1', port: 4321 },
});

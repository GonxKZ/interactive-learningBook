import mdx from '@astrojs/mdx';
import { unified } from '@astrojs/markdown-remark';
import react from '@astrojs/react';
import { defineConfig } from 'astro/config';
import remarkMath from 'remark-math';
import { biblioteca } from './integraciones/biblioteca.ts';
import { contenido } from './integraciones/contenido.ts';
import { formulas } from './integraciones/formulas.ts';

export default defineConfig({
  output: 'static',
  trailingSlash: 'always',
  compressHTML: true,
  // Dos capítulos con el mismo nombre, o dos páginas con la misma dirección, detienen la construcción.
  prerenderConflictBehavior: 'error',
  integrations: [biblioteca(), contenido(), react(), mdx()],
  markdown: {
    processor: unified({
      remarkPlugins: [remarkMath],
      rehypePlugins: [formulas],
      // Convertiría el `--` de `--frozen-lockfile` en una raya. Las comillas ya se escriben bien a mano.
      smartypants: false,
    }),
    // Los colores del código son variables de nuestros tokens: un solo HTML para los dos temas.
    shikiConfig: { theme: 'css-variables' },
  },
  devToolbar: { enabled: false },
  server: { host: '127.0.0.1', port: 4321 },
});

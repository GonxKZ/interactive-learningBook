import mdx from '@astrojs/mdx';
import { unified } from '@astrojs/markdown-remark';
import react from '@astrojs/react';
import { defineConfig } from 'astro/config';
import { biblioteca } from './integraciones/biblioteca.ts';
import { buscador } from './integraciones/buscador.ts';
import { contenido } from './integraciones/contenido.ts';
import { MARKDOWN } from './integraciones/markdown.ts';
import { modulos } from './integraciones/modulos.ts';
import { salidasDeTerminal } from './integraciones/salidas-de-terminal.ts';
import { progreso } from './integraciones/progreso.ts';

export default defineConfig({
  output: 'static',
  trailingSlash: 'always',
  compressHTML: true,
  // Dos capítulos con el mismo nombre, o dos páginas con la misma dirección, detienen la construcción.
  prerenderConflictBehavior: 'error',
  integrations: [biblioteca(), contenido(), buscador(), progreso(), modulos(), react(), mdx()],
  markdown: {
    processor: unified(MARKDOWN),
    // Los colores del código son variables (--astro-code-*) que define src/ui/estilo/tokens.css: un solo
    // HTML para los dos temas y los ocho volúmenes.
    shikiConfig: { theme: 'css-variables', transformers: [salidasDeTerminal] },
  },
  devToolbar: { enabled: false },
  server: { host: '127.0.0.1', port: 4321 },
});

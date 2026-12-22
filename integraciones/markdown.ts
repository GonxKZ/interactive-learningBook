/**
 * Con qué se lee el Markdown del libro. Lo usan el sitio y `pnpm contenido:comprobar`, para que la orden
 * vea cada capítulo igual que su página. Un complemento nuevo se añade aquí, y no en `astro.config.ts`.
 */
import { rehypeHeadingIds } from '@astrojs/markdown-remark';
import type { UnifiedProcessorOptions } from '@astrojs/markdown-remark';
import remarkMath from 'remark-math';
import { cifrasSinPartir } from './cifras-sin-partir.ts';
import { formulas } from './formulas.ts';
import { renglones } from './renglones.ts';
import { tablasEstrechas } from './tablas.ts';

export const MARKDOWN = {
  remarkPlugins: [remarkMath],
  // Las direcciones de los apartados, antes que las cifras: salen del título tal como está escrito.
  rehypePlugins: [rehypeHeadingIds, tablasEstrechas, cifrasSinPartir, renglones, formulas],
  // Convertiría el `--` de `--frozen-lockfile` en una raya. Las comillas ya se escriben bien a mano.
  smartypants: false,
} satisfies UnifiedProcessorOptions;

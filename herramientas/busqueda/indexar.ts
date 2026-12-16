/** Crea el índice de búsqueda a texto completo sobre el sitio ya construido. */
import { createIndex } from 'pagefind';

const { index, errors } = await createIndex({ forceLanguage: 'es' });
if (index === undefined) throw new Error(`No se pudo crear el índice de búsqueda: ${errors.join('; ')}`);
const { page_count: paginas } = await index.addDirectory({ path: 'dist' });
await index.writeFiles({ outputPath: 'dist/busqueda' });
console.log(`✓ ${paginas} páginas indexadas`);

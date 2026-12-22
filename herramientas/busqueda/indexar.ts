/** Crea el índice de búsqueda a texto completo sobre el sitio ya construido. */
import { close, createIndex } from 'pagefind';

const SITIO = 'dist';

function exigir(errores: readonly string[]): void {
  if (errores.length > 0) throw new Error(`No se pudo crear el índice de búsqueda: ${errores.join('; ')}`);
}

const { index, errors } = await createIndex({ forceLanguage: 'es' });
exigir(errors);
if (index === undefined) throw new Error('Pagefind no ha devuelto ningún índice');
const { page_count: paginas, errors: alLeer } = await index.addDirectory({ path: SITIO });
exigir(alLeer);
if (paginas === 0) throw new Error(`No hay páginas en ${SITIO}/: hay que construir el sitio antes`);
const { errors: alEscribir } = await index.writeFiles({ outputPath: `${SITIO}/busqueda` });
exigir(alEscribir);
await close();
console.log(`✓ ${paginas} páginas indexadas`);

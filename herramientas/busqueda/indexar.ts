/** Crea el índice de búsqueda a texto completo sobre el sitio ya construido. */
import { readdir, readFile } from 'node:fs/promises';
import { join } from 'node:path';
import { close, createIndex } from 'pagefind';
import { sinGuionesBlandos } from '#dominio/texto/silabas.ts';

const SITIO = 'dist';

function exigir(errores: readonly string[]): void {
  if (errores.length > 0) throw new Error(`No se pudo crear el índice de búsqueda: ${errores.join('; ')}`);
}

const { index, errors } = await createIndex({ forceLanguage: 'es' });
exigir(errors);
if (index === undefined) throw new Error('Pagefind no ha devuelto ningún índice');
const archivos = (await readdir(SITIO, { recursive: true })).filter((archivo) => archivo.endsWith('.html'));
let paginas = 0;
for (const archivo of archivos) {
  // Con las marcas de partir palabras dentro, «memoria» no se encontraría.
  const content = sinGuionesBlandos(await readFile(join(SITIO, archivo), 'utf8'));
  const { errors: alLeer } = await index.addHTMLFile({ sourcePath: archivo, content });
  exigir(alLeer);
  paginas += 1;
}
if (paginas === 0) throw new Error(`No hay páginas en ${SITIO}/: hay que construir el sitio antes`);
const { errors: alEscribir } = await index.writeFiles({ outputPath: `${SITIO}/busqueda` });
exigir(alEscribir);
await close();
console.log(`✓ ${paginas} páginas indexadas`);

/**
 * Descuidos que paran la construcción del libro o se ven en la página, y que ni los tipos ni el comprobador del
 * contenido encuentran. Cada uno se miró aquí después de haber estropeado una construcción.
 *
 *   node herramientas/entrega/sueltos.ts contenido/v5/prestamos.mdx src/ui/…/vista.css
 *
 * Dice el archivo, la línea si la sabe y qué pasa. Termina con código 1 si hay alguno.
 */
import { existsSync, readFileSync } from 'node:fs';
import { createRequire } from 'node:module';
import { pathToFileURL } from 'node:url';
import { z } from 'zod';
import { analizarMarcado } from '#dominio/texto/marcado.ts';
import type { Marcado } from '#dominio/texto/marcado.ts';

/** Los campos que se escriben tal cual, sin marcas. */
const LLANOS =
  /^(?:codigo|formula|tex|texto|orden|salida|contiene|entrada|en|id|lugar|archivo|region|gramatica|preparar|programa|comando|instruccion|regex|patron)$/u;

/** Un `[[atributo]]` de C++ escrito sin acentos graves se toma por una palabra del glosario, y esa no está. */
const sinDefinir = ({ fragmentos }: Marcado): readonly string[] =>
  fragmentos.flatMap((uno) =>
    uno.clase === 'termino' && !existsSync(`contenido/ontologia/${uno.id}.ts`)
      ? [`«${uno.id}» no está en el glosario. Si es código, va entre acentos graves`]
      : [],
  );

/** Los textos con una marca sin cerrar (un `*`, un `[` o un acento grave) o que lleva a un término que no hay. */
function marcasSinCerrar(valor: unknown, donde: string, clave: string, archivo: string): readonly string[] {
  if (typeof valor === 'string') {
    // De un ejemplo solo llevan marcas los títulos: lo demás son órdenes y lo que se espera de ellas.
    if (archivo.endsWith('.json') && clave !== 'titulo') return [];
    const conMarcas =
      (clave === 'lugar' && !donde.includes('fuentes')) ||
      (clave === 'texto' && archivo.startsWith('contenido/laminas/'));
    if (LLANOS.test(clave) && !conMarcas) return [];
    const marcado = analizarMarcado(valor);
    return [...marcado.errores, ...sinDefinir(marcado)].map(
      (error) => `${archivo}: ${donde}, «${valor.slice(0, 80)}»: ${error}`,
    );
  }
  if (Array.isArray(valor))
    return valor.flatMap((uno, i) => marcasSinCerrar(uno, `${donde}.${String(i)}`, clave, archivo));
  if (typeof valor !== 'object' || valor === null) return [];
  return Object.entries(valor).flatMap(([suya, uno]) =>
    marcasSinCerrar(uno, donde === '' ? suya : `${donde}.${suya}`, suya, archivo),
  );
}

/** En una pregunta solo van sus opciones, su pista y su respuesta. */
function preguntasConAlgoMas(archivo: string, texto: string): readonly string[] {
  return [...texto.matchAll(/<Predice\b(?:"[^"]*"|[^">])*>([\s\S]*?)<\/Predice>/gu)].flatMap(
    ({ index, 1: dentro = '' }) => {
      const sobra = dentro
        .replace(/\{\/\*[\s\S]*?\*\/\}/gu, '')
        .replace(/<(Opcion|Respuesta|Pista)\b(?:"[^"]*"|[^">])*>[\s\S]*?<\/\1>/gu, '')
        .trim();
      const linea = texto.slice(0, index).split('\n').length;
      return sobra === ''
        ? []
        : [`${archivo}:${String(linea)}: la pregunta lleva dentro «${sobra.slice(0, 80)}»`];
    },
  );
}

/** Shiki y el compresor son los que trae Astro: con otra versión, lo que aquí pasa podría no pasar al construir. */
const deAstro = createRequire(import.meta.resolve('astro/package.json'));
const deVite = createRequire(deAstro.resolve('vite/package.json'));

const shiki: unknown = await import(pathToFileURL(deAstro.resolve('shiki')).href);
const { bundledLanguagesInfo } = z
  .object({
    bundledLanguagesInfo: z.array(z.object({ id: z.string(), aliases: z.array(z.string()).default([]) })),
  })
  .parse(shiki);
const CONOCIDOS = new Set([
  ...['txt', 'text', 'plaintext', 'plain', 'ansi'],
  ...bundledLanguagesInfo.flatMap(({ id, aliases }) => [id, ...aliases]),
]);

/** Los bloques de código en un lenguaje que Shiki no conoce: saldrían sin colores. */
function lenguajesQueNoHay(archivo: string, texto: string): readonly string[] {
  let dentro = false;
  return texto.split('\n').flatMap((linea, i) => {
    const valla = /^\s*`{3,}\s*(?<lenguaje>[^\s`{]*)/u.exec(linea);
    if (valla === null) return [];
    dentro = !dentro;
    const lenguaje = valla.groups?.['lenguaje'] ?? '';
    return !dentro || lenguaje === '' || CONOCIDOS.has(lenguaje.toLowerCase())
      ? []
      : [`${archivo}:${String(i + 1)}: «${lenguaje}» no es un lenguaje de Shiki`];
  });
}

/** Lo que no entiende el compresor de estilos de la construcción, aunque Chrome lo pinte bien. */
function estiloQueNoSeComprime(archivo: string): readonly string[] {
  const compresor: unknown = deVite('lightningcss');
  if (typeof compresor !== 'object' || compresor === null || !('transform' in compresor))
    throw new Error('Vite ya no trae lightningcss: mira con qué comprime ahora los estilos');
  const { transform } = compresor;
  if (typeof transform !== 'function') throw new Error('lightningcss ya no tiene `transform`');
  try {
    Reflect.apply(transform, undefined, [{ filename: archivo, code: readFileSync(archivo), minify: true }]);
    return [];
  } catch (error) {
    return [`${archivo}: ${error instanceof Error ? error.message : String(error)}`];
  }
}

async function mirar(archivo: string): Promise<readonly string[]> {
  if (archivo.endsWith('.css')) return estiloQueNoSeComprime(archivo);
  if (archivo.endsWith('.mdx')) {
    const texto = readFileSync(archivo, 'utf8');
    return [...preguntasConAlgoMas(archivo, texto), ...lenguajesQueNoHay(archivo, texto)];
  }
  if (/^(?:ejemplos|rayosx)\/.*manifiesto\.json$/u.test(archivo)) {
    const datos: unknown = JSON.parse(readFileSync(archivo, 'utf8'));
    return marcasSinCerrar(datos, '', '', archivo);
  }
  if (/^contenido\/(?:laminas\/.*lamina|disecciones\/[^/]+)\.ts$/u.test(archivo)) {
    const modulo: unknown = await import(pathToFileURL(archivo).href);
    return marcasSinCerrar(modulo, '', '', archivo);
  }
  return [];
}

const hallados = (await Promise.all(process.argv.slice(2).map(mirar))).flat();
for (const uno of hallados) console.log(uno);
process.exitCode = hallados.length > 0 ? 1 : 0;

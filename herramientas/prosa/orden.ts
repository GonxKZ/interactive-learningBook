/**
 * La orden `pnpm prosa`: busca los archivos, lee su texto visible, lo revisa y cuenta lo que encuentra.
 * Devuelve la salida y el código de salida en vez de escribirlos, para poder probarla sin procesos.
 */
import { DESCRIPCIONES, revisarConTodas } from '#dominio/prosa/catalogo.ts';
import type { Documento, Hallazgo } from '#dominio/prosa/documento.ts';
import { existsSync, readdirSync, readFileSync, statSync } from 'node:fs';
import { basename, join, relative, resolve, sep } from 'node:path';
import { parseArgs } from 'node:util';
import { extraerMdx } from './extraer-mdx.ts';
import { extraerJson, extraerJsonl, extraerTextos, extraerTs, terminosDe } from './extraer-ts.ts';
import { aJson, aTexto, type Revisado } from './informe.ts';

const EXTENSIONES = ['.mdx', '.md', '.ts', '.jsonl'];
/** Lo que se revisa cuando no se pide nada en concreto: todo lo que escribe el equipo y ve el lector. */
const CARPETAS = [
  'contenido',
  'datos/textos',
  'ejemplos',
  'src/domain/instrumentos',
  'src/domain/laboratorios',
  'src/ui/laboratorio',
];
/** De un ejemplo se lee el manifiesto. Lo demás son programas y lo que imprimieron. */
const MANIFIESTO = 'manifiesto.json';
/** De un laboratorio, los archivos donde están sus frases. Los demás son el motor y sus estados. */
const TEXTOS_DE_LABORATORIO =
  /(?:^|\/)src\/(?:domain|ui)\/(?:instrumentos|laboratorios?)\/(?:.+\/)?(?:textos|piezas|escenas)\.ts$/u;
const NO_SON_TEXTO = ['.prueba.ts', '.propiedades.ts', '.d.ts'];
const ARCHIVO_ILEGIBLE = 'archivo-ilegible';

const ARREGLOS: ReadonlyMap<string, string> = new Map([
  ...DESCRIPCIONES.map(({ id, arreglo }): [string, string] => [id, arreglo]),
  [ARCHIVO_ILEGIBLE, 'Corrige la sintaxis del archivo: el mensaje dice qué falla y dónde.'],
]);

/** Si un archivo encontrado dentro de una carpeta tiene texto para el lector. La ruta es la del libro. */
function seRevisa(ruta: string): boolean {
  const carpetas = ruta.split('/');
  if (basename(ruta) === MANIFIESTO) return true;
  if (carpetas.includes('ejemplos')) return false;
  if (carpetas.includes('src') && ruta.endsWith('.ts')) return TEXTOS_DE_LABORATORIO.test(ruta);
  return (
    EXTENSIONES.some((extension) => ruta.endsWith(extension)) &&
    !NO_SON_TEXTO.some((extension) => ruta.endsWith(extension))
  );
}

/** Los archivos que hay dentro de una ruta, en orden, sin carpetas ocultas ni dependencias. */
function archivosDe(ruta: string, raiz: string): string[] {
  const relativa = relative(raiz, ruta).split(sep).join('/');
  if (!statSync(ruta).isDirectory()) return [relativa];
  return readdirSync(ruta)
    .filter((nombre) => !nombre.startsWith('.') && nombre !== 'node_modules')
    .sort()
    .flatMap((nombre) => archivosDe(join(ruta, nombre), raiz))
    .filter(seRevisa);
}

/** Las palabras de la ontología del libro, si existe. */
function terminosDelLibro(raiz: string): Set<string> {
  const carpeta = join(raiz, 'contenido', 'ontologia');
  if (!existsSync(carpeta)) return new Set();
  return new Set(
    archivosDe(carpeta, raiz)
      .filter((ruta) => ruta.endsWith('.ts'))
      .flatMap((ruta) => terminosDe(readFileSync(resolve(raiz, ruta), 'utf8'), ruta)),
  );
}

function leerDocumento(ruta: string, fuente: string): Documento {
  if (TEXTOS_DE_LABORATORIO.test(ruta)) return extraerTextos(fuente, ruta);
  if (ruta.endsWith('.ts')) return extraerTs(fuente, ruta);
  if (ruta.endsWith('.json')) return extraerJson(fuente, ruta);
  if (ruta.endsWith('.jsonl')) return extraerJsonl(fuente, ruta);
  const enElLibro = ruta.split('/').includes('contenido');
  return ruta.endsWith('.mdx')
    ? extraerMdx(fuente, { formato: 'mdx', nivelDePartida: enElLibro ? 1 : 0 })
    : extraerMdx(fuente, { formato: 'md', nivelDePartida: 0 });
}

/** Dónde dice el analizador que está el fallo, si lo dice. */
function lugarDelFallo(fallo: unknown): number {
  if (typeof fallo !== 'object' || fallo === null || !('place' in fallo)) return 0;
  const { place } = fallo;
  if (typeof place !== 'object' || place === null || !('offset' in place)) return 0;
  return typeof place.offset === 'number' ? place.offset : 0;
}

function revisarArchivo(ruta: string, raiz: string, terminos: ReadonlySet<string>): Revisado {
  const fuente = readFileSync(resolve(raiz, ruta), 'utf8');
  try {
    return { ruta, fuente, hallazgos: revisarConTodas(leerDocumento(ruta, fuente), terminos) };
  } catch (fallo) {
    const inicio = lugarDelFallo(fallo);
    const hallazgo: Hallazgo = {
      regla: ARCHIVO_ILEGIBLE,
      gravedad: 'error',
      inicio,
      fin: inicio,
      fragmento: '',
      mensaje: `No se puede leer: ${fallo instanceof Error ? fallo.message : String(fallo)}`,
    };
    return { ruta, fuente, hallazgos: [hallazgo] };
  }
}

export interface Resultado {
  readonly salida: string;
  readonly codigo: number;
}

const USO = [
  'Uso: pnpm prosa [--json] [archivo o carpeta…]',
  'Sin rutas revisa contenido/, las fichas de datos/textos/, los manifiestos de ejemplos/ y los textos de',
  'laboratorios e instrumentos. Con --json da el resultado en JSON.',
].join('\n');

type Argumentos =
  { readonly json: boolean; readonly rutas: readonly string[] } | { readonly problema: string };

/**
 * Las opciones se leen sin el modo estricto de `parseArgs`, que ante una opción desconocida lanza una
 * excepción en inglés y la orden acabaría en una traza de Node. Aquí cada problema tiene su frase.
 */
function leerArgumentos(argumentos: readonly string[]): Argumentos {
  const { positionals, tokens } = parseArgs({
    args: [...argumentos],
    allowPositionals: true,
    strict: false,
    tokens: true,
    options: { json: { type: 'boolean', default: false } },
  });
  let json = false;
  for (const token of tokens) {
    if (token.kind !== 'option') continue;
    if (token.name !== 'json') return { problema: `pnpm prosa no tiene la opción ${token.rawName}.` };
    if (token.value !== undefined) return { problema: `${token.rawName} va sola, sin «=» ni valor detrás.` };
    json = true;
  }
  return { json, rutas: positionals };
}

export function ejecutar(argumentos: readonly string[], raiz: string): Resultado {
  const leidos = leerArgumentos(argumentos);
  if ('problema' in leidos) return { salida: `${leidos.problema}\n${USO}\n`, codigo: 1 };
  const pedidas =
    leidos.rutas.length > 0 ? leidos.rutas : CARPETAS.filter((ruta) => existsSync(resolve(raiz, ruta)));
  const ausentes = pedidas.filter((ruta) => !existsSync(resolve(raiz, ruta)));
  if (ausentes.length > 0) {
    return { salida: ausentes.map((ruta) => `No existe: ${ruta}\n`).join(''), codigo: 1 };
  }
  const rutas = pedidas.flatMap((ruta) => archivosDe(resolve(raiz, ruta), raiz));
  const terminos = terminosDelLibro(raiz);
  const revisados = rutas.map((ruta) => revisarArchivo(ruta, raiz, terminos));
  const hayErrores = revisados.some(({ hallazgos }) =>
    hallazgos.some(({ gravedad }) => gravedad === 'error'),
  );
  return {
    salida: leidos.json ? `${aJson(revisados, ARREGLOS)}\n` : aTexto(revisados, ARREGLOS),
    codigo: hayErrores ? 1 : 0,
  };
}

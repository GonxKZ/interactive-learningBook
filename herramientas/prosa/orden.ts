/**
 * La orden `pnpm prosa`: busca los archivos, lee su texto visible, lo revisa y cuenta lo que encuentra.
 * Devuelve la salida y el código de salida en vez de escribirlos, para poder probarla sin procesos.
 */
import { DESCRIPCIONES, revisarConTodas } from '#dominio/prosa/catalogo.ts';
import type { Documento, Hallazgo } from '#dominio/prosa/documento.ts';
import { existsSync, readdirSync, readFileSync, statSync } from 'node:fs';
import { basename, join, relative, resolve, sep } from 'node:path';
import { parseArgs } from 'node:util';
import { cambiosDeLaRama } from './cambios.ts';
import { extraerMdx } from './extraer-mdx.ts';
import { extraerJson, extraerJsonl, extraerTextos, extraerTs, terminosDe } from './extraer-ts.ts';
import { aJson, aTexto, type Revisado } from './informe.ts';

const EXTENSIONES = ['.mdx', '.md', '.ts', '.jsonl'];
/** Dónde está todo lo que escribe el equipo y ve el lector. */
const CARPETAS = [
  'contenido',
  'datos/textos',
  'datos/anadidas',
  'ejemplos',
  'src/domain/instrumentos',
  'src/domain/laboratorios',
  'src/ui/apertura',
  'src/ui/laboratorio',
];
/** Las obras que no están en la biblioteca: un archivo JSON cada una. */
const OBRA_ANADIDA = /(?:^|\/)datos\/anadidas\/[^/]+\.json$/u;
/** De un ejemplo se lee el manifiesto. Lo demás son programas y lo que imprimieron. */
const MANIFIESTO = 'manifiesto.json';
/** De un laboratorio, los archivos donde están sus frases. Los demás son el motor y sus estados. */
const TEXTOS_DE_LABORATORIO =
  /(?:^|\/)src\/(?:domain|ui)\/(?:instrumentos|laboratorios?)\/(?:.+\/)?(?:textos|piezas|escenas)\.ts$/u;
const NO_SON_TEXTO = ['.prueba.ts', '.propiedades.ts', '.d.ts'];
const ARCHIVO_ILEGIBLE = 'archivo-ilegible';
/** Si cambia algo de aquí, puede cambiar lo que se dice de un texto que nadie ha tocado. */
const CAMBIA_LA_REVISION =
  /^(?:src\/domain\/prosa|herramientas\/prosa|contenido\/ontologia)\/(?!.*\.(?:prueba|propiedades)\.ts$)/u;

const ARREGLOS: ReadonlyMap<string, string> = new Map([
  ...DESCRIPCIONES.map(({ id, arreglo }): [string, string] => [id, arreglo]),
  [ARCHIVO_ILEGIBLE, 'Corrige la sintaxis del archivo: el mensaje dice qué falla y dónde.'],
]);

/** Si un archivo encontrado dentro de una carpeta tiene texto para el lector. La ruta es la del libro. */
function seRevisa(ruta: string): boolean {
  const carpetas = ruta.split('/');
  if (basename(ruta) === MANIFIESTO || OBRA_ANADIDA.test(ruta)) return true;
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
  // El título de un `.mdx` lo pone su página.
  return ruta.endsWith('.mdx')
    ? extraerMdx(fuente, { formato: 'mdx', nivelDePartida: 1 })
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
  /** Lo que hay que saber además del resultado. Va aparte para no estropear el JSON. */
  readonly nota?: string;
}

const USO = [
  'Uso: pnpm prosa [--json] [--todo | archivo o carpeta…]',
  'Sin rutas revisa los textos que cambia esta rama. Con --todo, el libro entero: contenido/, las fichas de',
  'datos/textos/ y de datos/anadidas/, los manifiestos de ejemplos/ y los textos de la portada, de los laboratorios y',
  'de los instrumentos.',
  'Con --json da el resultado en JSON.',
].join('\n');

const OPCIONES = ['json', 'todo'];

type Argumentos =
  | { readonly json: boolean; readonly todo: boolean; readonly rutas: readonly string[] }
  | { readonly problema: string };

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
    options: { json: { type: 'boolean' }, todo: { type: 'boolean' } },
  });
  const puestas = new Set<string>();
  for (const token of tokens) {
    if (token.kind !== 'option') continue;
    if (!OPCIONES.includes(token.name))
      return { problema: `pnpm prosa no tiene la opción ${token.rawName}.` };
    if (token.value !== undefined) return { problema: `${token.rawName} va sola, sin «=» ni valor detrás.` };
    puestas.add(token.name);
  }
  const todo = puestas.has('todo');
  if (todo && positionals.length > 0)
    return { problema: 'Con --todo se revisa el libro entero: quita las rutas.' };
  return { json: puestas.has('json'), todo, rutas: positionals };
}

type Encargo = { readonly rutas: readonly string[]; readonly nota?: string } | { readonly problema: string };

const existe = (raiz: string, ruta: string): boolean => existsSync(resolve(raiz, ruta));
const dentroDe = (rutas: readonly string[], raiz: string): string[] =>
  rutas.flatMap((ruta) => archivosDe(resolve(raiz, ruta), raiz));

/** Los textos del libro que cambia la rama. */
function loQueCambia(raiz: string): Encargo {
  const cambios = cambiosDeLaRama(raiz);
  if ('problema' in cambios) {
    return {
      problema: `No se sabe qué textos cambia esta rama (${cambios.problema}). Di qué archivos quieres revisar, o usa --todo.\n`,
    };
  }
  const rutas = cambios.rutas.filter(
    (ruta) =>
      CARPETAS.some((carpeta) => ruta.startsWith(`${carpeta}/`)) && seRevisa(ruta) && existe(raiz, ruta),
  );
  const nota = cambios.rutas.some((ruta) => CAMBIA_LA_REVISION.test(ruta))
    ? 'Esta rama cambia las reglas o los términos de la ontología, así que puede cambiar lo que se dice de textos que no ha tocado. Pasa también pnpm prosa --todo.\n'
    : rutas.length === 0
      ? 'Esta rama no cambia ningún texto del libro. Para revisarlo entero, pnpm prosa --todo.\n'
      : undefined;
  return { rutas, ...(nota === undefined ? {} : { nota }) };
}

function queRevisar(todo: boolean, pedidas: readonly string[], raiz: string): Encargo {
  if (todo) {
    return {
      rutas: dentroDe(
        CARPETAS.filter((ruta) => existe(raiz, ruta)),
        raiz,
      ),
    };
  }
  if (pedidas.length === 0) return loQueCambia(raiz);
  const ausentes = pedidas.filter((ruta) => !existe(raiz, ruta));
  if (ausentes.length > 0) return { problema: ausentes.map((ruta) => `No existe: ${ruta}\n`).join('') };
  return { rutas: dentroDe(pedidas, raiz) };
}

export function ejecutar(argumentos: readonly string[], raiz: string): Resultado {
  const leidos = leerArgumentos(argumentos);
  if ('problema' in leidos) return { salida: `${leidos.problema}\n${USO}\n`, codigo: 1 };
  const encargo = queRevisar(leidos.todo, leidos.rutas, raiz);
  if ('problema' in encargo) return { salida: encargo.problema, codigo: 1 };
  const terminos = terminosDelLibro(raiz);
  const revisados = encargo.rutas.map((ruta) => revisarArchivo(ruta, raiz, terminos));
  const hayErrores = revisados.some(({ hallazgos }) =>
    hallazgos.some(({ gravedad }) => gravedad === 'error'),
  );
  return {
    salida: leidos.json ? `${aJson(revisados, ARREGLOS)}\n` : aTexto(revisados, ARREGLOS),
    codigo: hayErrores ? 1 : 0,
    ...(encargo.nota === undefined ? {} : { nota: encargo.nota }),
  };
}

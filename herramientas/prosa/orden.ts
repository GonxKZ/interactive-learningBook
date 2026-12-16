/**
 * La orden `pnpm prosa`: busca los archivos, lee su texto visible, lo revisa y cuenta lo que encuentra.
 * Devuelve la salida y el código de salida en vez de escribirlos, para poder probarla sin procesos.
 */
import { DESCRIPCIONES } from '#dominio/prosa/catalogo.ts';
import type { Documento, Hallazgo } from '#dominio/prosa/documento.ts';
import { revisar } from '#dominio/prosa/revisar.ts';
import { existsSync, readdirSync, readFileSync, statSync } from 'node:fs';
import { join, relative, resolve, sep } from 'node:path';
import { parseArgs } from 'node:util';
import { extraerMdx } from './extraer-mdx.ts';
import { extraerTs, terminosDe } from './extraer-ts.ts';
import { aJson, aTexto, type Revisado } from './informe.ts';

const EXTENSIONES = ['.mdx', '.md', '.ts'];
const NO_SON_TEXTO = ['.prueba.ts', '.propiedades.ts', '.d.ts'];
const ARCHIVO_ILEGIBLE = 'archivo-ilegible';

const ARREGLOS: ReadonlyMap<string, string> = new Map([
  ...DESCRIPCIONES.map(({ id, arreglo }): [string, string] => [id, arreglo]),
  [ARCHIVO_ILEGIBLE, 'Corrige la sintaxis del archivo: el mensaje dice qué falla y dónde.'],
]);

const seRevisa = (ruta: string): boolean =>
  EXTENSIONES.some((extension) => ruta.endsWith(extension)) &&
  !NO_SON_TEXTO.some((extension) => ruta.endsWith(extension));

/** Los archivos que hay dentro de una ruta, en orden, sin carpetas ocultas ni dependencias. */
function archivosDe(ruta: string): string[] {
  if (!statSync(ruta).isDirectory()) return [ruta];
  return readdirSync(ruta)
    .filter((nombre) => !nombre.startsWith('.') && nombre !== 'node_modules')
    .sort()
    .flatMap((nombre) => archivosDe(join(ruta, nombre)))
    .filter(seRevisa);
}

/** Las palabras de la ontología del libro, si existe. */
function terminosDelLibro(raiz: string): Set<string> {
  const carpeta = join(raiz, 'contenido', 'ontologia');
  if (!existsSync(carpeta)) return new Set();
  return new Set(
    archivosDe(carpeta)
      .filter((ruta) => ruta.endsWith('.ts'))
      .flatMap((ruta) => terminosDe(readFileSync(ruta, 'utf8'), ruta)),
  );
}

function leerDocumento(ruta: string, fuente: string): Documento {
  if (ruta.endsWith('.ts')) return extraerTs(fuente, ruta);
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
    return { ruta, fuente, hallazgos: revisar(leerDocumento(ruta, fuente), { terminos }) };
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

export function ejecutar(argumentos: readonly string[], raiz: string): Resultado {
  const { values, positionals } = parseArgs({
    args: [...argumentos],
    allowPositionals: true,
    options: { json: { type: 'boolean', default: false } },
  });
  const pedidas =
    positionals.length > 0 ? positionals : ['contenido'].filter((ruta) => existsSync(resolve(raiz, ruta)));
  const ausentes = pedidas.filter((ruta) => !existsSync(resolve(raiz, ruta)));
  if (ausentes.length > 0) {
    return { salida: ausentes.map((ruta) => `No existe: ${ruta}\n`).join(''), codigo: 1 };
  }
  const relativa = (ruta: string): string => relative(raiz, ruta).split(sep).join('/');
  const rutas = pedidas.flatMap((ruta) => archivosDe(resolve(raiz, ruta))).map(relativa);
  const terminos = terminosDelLibro(raiz);
  const revisados = rutas.map((ruta) => revisarArchivo(ruta, raiz, terminos));
  const hayErrores = revisados.some(({ hallazgos }) =>
    hallazgos.some(({ gravedad }) => gravedad === 'error'),
  );
  return {
    salida: values.json ? `${aJson(revisados, ARREGLOS)}\n` : aTexto(revisados, ARREGLOS),
    codigo: hayErrores ? 1 : 0,
  };
}

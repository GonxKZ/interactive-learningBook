/**
 * Lectura de los archivos de datos: la instantánea, las tablas escritas a mano y las capas de textos.
 * Todo lo que llega del disco pasa por su esquema antes de entrar en el dominio.
 */
import { readdir, readFile } from 'node:fs/promises';
import { join } from 'node:path';
import type { z } from 'zod';
import type { DecisionDeAcceso } from '#dominio/catalogo/acceso.ts';
import type { ObraAnadida } from '#dominio/catalogo/anadidas.ts';
import type { CorreccionDeObra } from '#dominio/catalogo/correcciones.ts';
import type { Prerrequisito } from '#dominio/catalogo/recurso.ts';
import type { FichaEscrita } from '#dominio/catalogo/traducir.ts';
import type { IdRecurso } from '#dominio/compartido/identificadores.ts';
import type { CorreccionDeContenido, TextosDelGrafo } from '#dominio/hipergrafo/textos.ts';
import {
  esquemaDeAccesos,
  esquemaDeAnadida,
  esquemaDeCorrecciones,
  esquemaDeCorreccionesDelCatalogo,
  esquemaDeFicha,
  esquemaDeOrtografia,
  esquemaDePrerrequisitos,
} from './esquemas.ts';
import type { Archivos } from './instantanea.ts';
import { validar } from './problemas.ts';

export const esFaltante = (error: unknown): boolean =>
  error instanceof Error && 'code' in error && (error.code === 'ENOENT' || error.code === 'ENOTDIR');

/** El texto de un archivo, o null si no existe. */
export async function leerTexto(ruta: string): Promise<string | null> {
  try {
    return await readFile(ruta, 'utf8');
  } catch (error) {
    if (esFaltante(error)) return null;
    throw error;
  }
}

/** Los bytes de un archivo, o null si no existe. */
export async function leerBytes(ruta: string): Promise<Uint8Array | null> {
  try {
    return await readFile(ruta);
  } catch (error) {
    if (esFaltante(error)) return null;
    throw error;
  }
}

/** Los archivos de una carpeta, por nombre. Una carpeta que no existe no tiene ninguno. */
export async function leerCarpeta(carpeta: string): Promise<Archivos> {
  let nombres: readonly string[];
  try {
    nombres = (await readdir(carpeta, { withFileTypes: true })).filter((e) => e.isFile()).map((e) => e.name);
  } catch (error) {
    if (esFaltante(error)) return new Map();
    throw error;
  }
  const contenidos = await Promise.all(
    nombres.map(async (nombre) => readFile(join(carpeta, nombre), 'utf8')),
  );
  return new Map(nombres.map((nombre, i) => [nombre, contenidos[i] ?? '']));
}

export interface CorreccionesLeidas {
  readonly accesos: ReadonlyMap<IdRecurso, DecisionDeAcceso>;
  readonly prerrequisitos: ReadonlyMap<string, Prerrequisito>;
  readonly grafo: readonly CorreccionDeContenido[];
  readonly ortografia: TextosDelGrafo;
  readonly fichas: readonly FichaEscrita[];
  readonly catalogo: readonly CorreccionDeObra[];
  readonly anadidas: readonly ObraAnadida[];
}

export const ARCHIVO_DE_ACCESOS = 'datos/correcciones/accesos.json';
export const ARCHIVO_DE_PRERREQUISITOS = 'datos/correcciones/prerrequisitos.json';
export const ARCHIVO_DE_CORRECCIONES = 'datos/correcciones/grafo.json';
export const ARCHIVO_DEL_CATALOGO = 'datos/correcciones/catalogo.json';
export const ARCHIVO_DE_ORTOGRAFIA = 'datos/ortografia/grafo.es.json';
export const CARPETA_DE_FICHAS = 'datos/textos/obras';
export const CARPETA_DE_ANADIDAS = 'datos/anadidas';
const NOMBRE_DE_FICHAS = /^(\d{2})\.jsonl$/u;

function analizar(texto: string, donde: string, problemas: string[]): unknown {
  try {
    return JSON.parse(texto);
  } catch {
    problemas.push(`${donde}: no es JSON.`);
    return undefined;
  }
}

/** Lo leído de un archivo y sus problemas. Cada lectura lleva los suyos: se leen a la vez y se cuentan en orden. */
interface Leido<T> {
  readonly valor: T;
  readonly problemas: readonly string[];
}

async function leerJson<T>(
  repositorio: string,
  ruta: string,
  esquema: z.ZodType<T>,
  siFalta: T | null,
): Promise<Leido<T | null>> {
  const texto = await leerTexto(join(repositorio, ruta));
  if (texto === null) return { valor: siFalta, problemas: siFalta === null ? [`Falta ${ruta}.`] : [] };
  const problemas: string[] = [];
  const datos = analizar(texto, ruta, problemas);
  if (datos === undefined) return { valor: null, problemas };
  const resultado = validar(esquema, datos, ruta);
  return resultado.ok
    ? { valor: resultado.valor, problemas }
    : { valor: null, problemas: resultado.problemas };
}

async function leerFichas(repositorio: string): Promise<Leido<readonly FichaEscrita[]>> {
  const archivos = await leerCarpeta(join(repositorio, CARPETA_DE_FICHAS));
  const fichas: FichaEscrita[] = [];
  const problemas: string[] = [];
  for (const [nombre, contenido] of [...archivos].sort(([a], [b]) => (a < b ? -1 : 1))) {
    const carpeta = NOMBRE_DE_FICHAS.exec(nombre)?.[1];
    if (carpeta === undefined) {
      problemas.push(
        `${CARPETA_DE_FICHAS}/${nombre} no es un archivo de fichas: se llaman como su carpeta, «07.jsonl».`,
      );
      continue;
    }
    contenido.split('\n').forEach((linea, i) => {
      if (linea.trim() === '') return;
      const donde = `${CARPETA_DE_FICHAS}/${nombre}, línea ${i + 1}`;
      const datos = analizar(linea, donde, problemas);
      if (datos === undefined) return;
      const ficha = validar(esquemaDeFicha, datos, donde);
      if (ficha.ok) fichas.push({ ...ficha.valor, carpeta });
      else problemas.push(...ficha.problemas);
    });
  }
  return { valor: fichas, problemas };
}

/** Las obras añadidas, una por archivo, que se llama como ella. */
async function leerAnadidas(repositorio: string): Promise<Leido<readonly ObraAnadida[]>> {
  const archivos = await leerCarpeta(join(repositorio, CARPETA_DE_ANADIDAS));
  const anadidas: ObraAnadida[] = [];
  const problemas: string[] = [];
  for (const [nombre, contenido] of [...archivos].sort(([a], [b]) => (a < b ? -1 : 1))) {
    const donde = `${CARPETA_DE_ANADIDAS}/${nombre}`;
    const datos = analizar(contenido, donde, problemas);
    if (datos === undefined) continue;
    const leida = validar(esquemaDeAnadida, datos, donde);
    if (!leida.ok) problemas.push(...leida.problemas);
    else if (nombre !== `${leida.valor.id}.json`)
      problemas.push(`${donde}: el archivo se tiene que llamar como la obra, «${leida.valor.id}.json».`);
    else anadidas.push(leida.valor);
  }
  return { valor: anadidas, problemas };
}

/** Las tablas de `datos/correcciones/`, la ortografía, las fichas y las obras añadidas, si las hay. */
export async function leerCorrecciones(
  repositorio: string,
): Promise<{ readonly correcciones: CorreccionesLeidas; readonly problemas: readonly string[] }> {
  const [accesos, prerrequisitos, grafo, catalogo, ortografia, fichas, anadidas] = await Promise.all([
    leerJson(repositorio, ARCHIVO_DE_ACCESOS, esquemaDeAccesos, null),
    leerJson(repositorio, ARCHIVO_DE_PRERREQUISITOS, esquemaDePrerrequisitos, null),
    leerJson(repositorio, ARCHIVO_DE_CORRECCIONES, esquemaDeCorrecciones, null),
    leerJson(repositorio, ARCHIVO_DEL_CATALOGO, esquemaDeCorreccionesDelCatalogo, null),
    leerJson(repositorio, ARCHIVO_DE_ORTOGRAFIA, esquemaDeOrtografia, {}),
    leerFichas(repositorio),
    leerAnadidas(repositorio),
  ]);
  return {
    correcciones: {
      accesos: new Map(Object.entries(accesos.valor ?? {})),
      prerrequisitos: new Map(Object.entries(prerrequisitos.valor ?? {})),
      grafo: grafo.valor ?? [],
      ortografia: new Map(
        Object.entries(ortografia.valor ?? {}).map(([id, campos]) => [id, new Map(Object.entries(campos))]),
      ),
      fichas: fichas.valor,
      catalogo: catalogo.valor ?? [],
      anadidas: anadidas.valor,
    },
    problemas: [accesos, prerrequisitos, grafo, catalogo, ortografia, fichas, anadidas].flatMap(
      (leido) => leido.problemas,
    ),
  };
}

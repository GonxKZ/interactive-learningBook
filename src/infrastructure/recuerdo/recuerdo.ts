/**
 * Guarda en disco lo que cuesta calcular a partir de un texto, y lo devuelve mientras nada cambie.
 *
 * El nombre de cada archivo es la huella de todo lo que decide su contenido: de qué es, el texto y el programa que lo
 * calcula. Si algo cambia, el nombre es otro. Así nunca hay que preguntarse si lo guardado sigue valiendo, y la misma
 * carpeta sirve para varias copias del proyecto a la vez. Borrarla no pierde nada: se vuelve a calcular.
 */
import { createHash, randomUUID } from 'node:crypto';
import { mkdir, readdir, readFile, rename, rm, stat, writeFile } from 'node:fs/promises';
import { join } from 'node:path';
import { promisify } from 'node:util';
import { deserialize, serialize } from 'node:v8';
import { gunzip, gzip } from 'node:zlib';
import type { Programa } from './programa.ts';

export interface Peticion<T> {
  /** De qué es, en letras que valgan para una carpeta: «ambito-y-vida». */
  readonly de: string;
  /** El texto del que sale. */
  readonly texto: string;
  /** Si lo guardado es de verdad lo que se espera. */
  readonly vale: (valor: unknown) => valor is T;
  readonly calcular: () => T | Promise<T>;
  /** Si lo calculado depende solo del texto. Un fallo de la máquina no se guarda. Por omisión, siempre. */
  readonly delTexto?: (valor: T) => boolean;
}

export interface Recuerdo {
  readonly recordar: <T>(peticion: Peticion<T>) => Promise<T>;
}

/** Con esto caben las versiones de un capítulo en varias ramas a la vez, y la carpeta no crece sin fin. */
export const LECTURAS_POR_COSA = 12;

const ACABA_EN = '.v8.gz';
/** Lo guardado repite mucho y encoge a la décima parte. La suma de gzip descubre además un archivo dañado. */
const comprimir = promisify(gzip);
const descomprimir = promisify(gunzip);

async function leer(archivo: string): Promise<{ readonly valor: unknown } | null> {
  try {
    const guardado: unknown = deserialize(await descomprimir(await readFile(archivo)));
    return typeof guardado === 'object' && guardado !== null && 'valor' in guardado ? guardado : null;
  } catch {
    return null;
  }
}

async function quitarLasViejas(carpeta: string, reciente: string): Promise<void> {
  const otras = (await readdir(carpeta)).filter((nombre) => nombre.endsWith(ACABA_EN) && nombre !== reciente);
  if (otras.length < LECTURAS_POR_COSA) return;
  const conFecha = await Promise.all(
    otras.map(async (nombre) => ({ nombre, fecha: (await stat(join(carpeta, nombre))).mtimeMs })),
  );
  const viejas = conFecha.sort((una, otra) => otra.fecha - una.fecha).slice(LECTURAS_POR_COSA - 1);
  await Promise.all(viejas.map(({ nombre }) => rm(join(carpeta, nombre), { force: true })));
}

async function guardar(carpeta: string, nombre: string, valor: unknown): Promise<void> {
  // Se escribe aparte y se cambia de nombre: quien lea a la vez encuentra el archivo entero o no lo encuentra.
  const provisional = join(carpeta, `.${randomUUID()}`);
  try {
    await mkdir(carpeta, { recursive: true });
    await writeFile(provisional, await comprimir(serialize({ valor }), { level: 1 }));
    await rename(provisional, join(carpeta, nombre));
    await quitarLasViejas(carpeta, nombre);
  } catch {
    // Sin sitio o sin permiso no se guarda nada, y la próxima vez se vuelve a calcular.
    await rm(provisional, { force: true }).catch(() => undefined);
  }
}

export function abrirRecuerdo({
  carpeta,
  programa,
}: {
  readonly carpeta: string;
  /** Quien calcula. */
  readonly programa: Programa;
}): Recuerdo {
  return {
    recordar: async ({ de, texto, vale, calcular, delTexto = () => true }) => {
      const suya = join(carpeta, de);
      const huella = createHash('sha256')
        .update(JSON.stringify([programa.huella, de, texto]))
        .digest('hex');
      const nombre = `${huella}${ACABA_EN}`;
      const guardado = await leer(join(suya, nombre));
      if (guardado !== null && vale(guardado.valor)) return guardado.valor;
      const valor = await calcular();
      if (delTexto(valor) && (await programa.sigueIgual())) await guardar(suya, nombre, valor);
      return valor;
    },
  };
}

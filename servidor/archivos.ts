/**
 * Abrir un archivo de una carpeta sin que se pueda salir de ella. La ruta ya viene limpia (`leerPedido`);
 * aquí se comprueba lo que solo sabe el disco: que en el camino no hay enlaces simbólicos y que lo que hay
 * al final es un archivo corriente.
 */
import { constants } from 'node:fs';
import { open, realpath } from 'node:fs/promises';
import type { FileHandle } from 'node:fs/promises';
import { sep } from 'node:path';

export interface ArchivoAbierto {
  readonly manejador: FileHandle;
  readonly bytes: number;
  /** Cambia si cambian el tamaño o la fecha. Sin comillas. */
  readonly version: string;
}

/** Sin seguir un enlace en el último tramo y sin quedarse esperando si es una tubería. */
const LEER = constants.O_RDONLY | constants.O_NOFOLLOW | constants.O_NONBLOCK;

/** `raiz` es una ruta real, sin enlaces. Devuelve null si no hay ahí un archivo que se pueda dar. */
export async function abrirArchivo(raiz: string, ruta: string): Promise<ArchivoAbierto | null> {
  const archivo = raiz + sep + ruta.split('/').join(sep);
  let manejador: FileHandle;
  try {
    if ((await realpath(archivo)) !== archivo) return null;
    manejador = await open(archivo, LEER);
  } catch {
    return null;
  }
  try {
    const estado = await manejador.stat({ bigint: true });
    if (estado.isFile()) {
      const version = `${estado.size.toString(36)}-${estado.mtimeNs.toString(36)}`;
      return { manejador, bytes: Number(estado.size), version };
    }
  } catch {
    // Igual que si no estuviera.
  }
  await manejador.close();
  return null;
}

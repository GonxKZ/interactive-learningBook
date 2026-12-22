/**
 * Las páginas, comprimidas una sola vez. Se guardan en memoria: el libro entero ocupa así unos pocos
 * megas, `dist/` queda como lo deja la construcción y no hay copias viejas que borrar.
 */
import { promisify } from 'node:util';
import { brotliCompress, constants, gzip } from 'node:zlib';
import type { Codificacion } from '#aplicacion/documentos/respuesta.ts';

const enBrotli = promisify(brotliCompress);
const enGzip = promisify(gzip);

/**
 * Con las páginas del libro, la 5 deja lo mismo que la 9 (de cada 3,3 bytes, uno) y tarda la cuarta parte.
 * La 11 llega a 3,7 y tarda veinte veces más.
 */
const CALIDAD_DE_BROTLI = 5;

function comprimir(bytes: Uint8Array, codificacion: Codificacion): Promise<Uint8Array> {
  if (codificacion === 'gzip') return enGzip(bytes);
  return enBrotli(bytes, {
    params: {
      [constants.BROTLI_PARAM_QUALITY]: CALIDAD_DE_BROTLI,
      [constants.BROTLI_PARAM_SIZE_HINT]: bytes.byteLength,
    },
  });
}

export interface Comprimidos {
  /** `version` cambia cuando cambia el archivo; entonces se vuelve a comprimir. */
  readonly dar: (
    ruta: string,
    version: string,
    codificacion: Codificacion,
    leer: () => Promise<Uint8Array>,
  ) => Promise<Uint8Array>;
}

export function crearComprimidos(): Comprimidos {
  const guardados = new Map<string, { readonly version: string; readonly bytes: Promise<Uint8Array> }>();
  return {
    dar(ruta, version, codificacion, leer) {
      const clave = `${codificacion}:${ruta}`;
      const guardado = guardados.get(clave);
      if (guardado?.version === version) return guardado.bytes;
      const bytes = leer().then((leidos) => comprimir(leidos, codificacion));
      guardados.set(clave, { version, bytes });
      // Un fallo no se guarda: la próxima petición lo intenta otra vez.
      bytes.catch(() => guardados.delete(clave));
      return bytes;
    },
  };
}

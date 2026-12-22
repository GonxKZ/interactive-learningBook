/**
 * Los documentos de la biblioteca, para leerlos desde el libro. Solo salen los que figuran en el catálogo:
 * la ruta pedida se busca tal cual en su lista, y después `abrirArchivo` comprueba el disco.
 */
import { isUtf8 } from 'node:buffer';
import { realpath } from 'node:fs/promises';
import type { IncomingMessage, ServerResponse } from 'node:http';
import { presentacionDe } from '#aplicacion/documentos/documentos.ts';
import type { ArchivoLocal } from '#dominio/catalogo/recurso.ts';
import { abrirArchivo } from './archivos.ts';
import type { ArchivoAbierto } from './archivos.ts';
import { entregarArchivo } from './entregar.ts';

export interface DocumentosEnDisco {
  /** La biblioteca. */
  readonly raiz: string;
  /** Los que se pueden leer, por su ruta (`documentosLegibles`). */
  readonly archivos: ReadonlyMap<string, ArchivoLocal>;
}

/** Contesta con el documento. Si no lo hay, devuelve `false` y no ha contestado nada. */
export type EntregarDocumento = (
  peticion: IncomingMessage,
  respuesta: ServerResponse,
  ruta: string,
) => Promise<boolean>;

/**
 * El tipo, con su juego de caracteres. Si los bytes de una página son UTF-8 correcto, lo es, diga lo que
 * diga la página: un texto antiguo con tildes no lo cumple por casualidad. Si no, decide lo que declare.
 */
async function tipoCompleto(tipo: string, { manejador }: ArchivoAbierto): Promise<string> {
  return tipo === 'text/html' && isUtf8(await manejador.readFile()) ? `${tipo}; charset=utf-8` : tipo;
}

/** El nombre del archivo, codificado como pide la RFC 8187. */
function nombreCodificado(ruta: string): string {
  const nombre = ruta.slice(ruta.lastIndexOf('/') + 1);
  return encodeURIComponent(nombre).replace(
    /['()*]/gu,
    (letra) => `%${letra.charCodeAt(0).toString(16).toUpperCase()}`,
  );
}

export async function prepararDocumentos({ raiz, archivos }: DocumentosEnDisco): Promise<EntregarDocumento> {
  const real = await realpath(raiz);
  return async (peticion, respuesta, ruta) => {
    const archivo = archivos.get(ruta);
    if (archivo === undefined) return false;
    const abierto = await abrirArchivo(real, archivo.ruta);
    if (abierto === null) return false;
    try {
      const { tipo, descarga, politica } = presentacionDe(archivo.formato);
      await entregarArchivo(peticion, respuesta, 200, abierto, {
        'content-type': await tipoCompleto(tipo, abierto),
        'content-disposition': `${descarga ? 'attachment' : 'inline'}; filename*=UTF-8''${nombreCodificado(ruta)}`,
        'content-security-policy': politica,
        'cache-control': 'private, no-cache',
      });
    } finally {
      await abierto.manejador.close();
    }
    return true;
  };
}

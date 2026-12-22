/**
 * Los documentos de la biblioteca, para leerlos desde el libro. Solo salen los que figuran en el catálogo:
 * la ruta pedida se busca tal cual en su lista, y después `abrirArchivo` comprueba el disco.
 */
import { isUtf8 } from 'node:buffer';
import { realpath } from 'node:fs/promises';
import type { IncomingMessage, ServerResponse } from 'node:http';
import { sinAvisos } from '#aplicacion/documentos/avisos.ts';
import { presentacionDe } from '#aplicacion/documentos/documentos.ts';
import type { ArchivoLocal } from '#dominio/catalogo/recurso.ts';
import { abrirArchivo } from './archivos.ts';
import { entregarArchivo, entregarBytes } from './entregar.ts';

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
 * El tipo de una página, con su juego de caracteres. Si sus bytes son UTF-8 correcto, lo es, diga lo que diga
 * ella: un texto antiguo con tildes no lo cumple por casualidad. Si no, decide lo que declare.
 */
const tipoDePagina = (pagina: Buffer): string => (isUtf8(pagina) ? 'text/html; charset=utf-8' : 'text/html');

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
      const cabeceras = {
        'content-type': tipo,
        'content-disposition': `${descarga ? 'attachment' : 'inline'}; filename*=UTF-8''${nombreCodificado(ruta)}`,
        'content-security-policy': politica,
        'cache-control': 'private, no-cache',
      };
      if (tipo === 'text/html') {
        const pagina = await abierto.manejador.readFile();
        const servida = Buffer.from(sinAvisos(pagina.toString('latin1')), 'latin1');
        entregarBytes(peticion, respuesta, 200, servida, {
          ...cabeceras,
          'content-type': tipoDePagina(pagina),
          etag: `"${abierto.version}-sin-avisos"`,
        });
      } else await entregarArchivo(peticion, respuesta, 200, abierto, cabeceras);
    } finally {
      await abierto.manejador.close();
    }
    return true;
  };
}
